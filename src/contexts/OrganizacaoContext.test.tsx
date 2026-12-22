import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { OrganizacaoProvider, useOrganizacao } from './OrganizacaoContext';

const auth = vi.hoisted(() => ({ atual: {} as Record<string, unknown> }));
vi.mock('./AuthContext', () => ({ useAuth: () => auth.atual }));

const consulta = vi.hoisted(() => ({ resolver: null as null | ((v: unknown) => void) }));
vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => new Promise((ok) => (consulta.resolver = ok)),
      }),
    }),
    rpc: vi.fn(),
  },
}));

function Sonda() {
  const o = useOrganizacao();
  return <p>{o.loading ? 'carregando' : o.organizacao ? `org:${o.organizacao.nome}` : 'sem-org'}</p>;
}

function montar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <OrganizacaoProvider>
        <Sonda />
      </OrganizacaoProvider>
    </QueryClientProvider>,
  );
}

describe('OrganizacaoProvider — não conclui "sem empresa" antes da hora (regressão celular)', () => {
  beforeEach(() => {
    consulta.resolver = null;
  });

  it('logado com o perfil ainda carregando ⇒ "carregando", nunca "sem organização"', () => {
    auth.atual = { user: { id: 'u1' }, profile: null, isAdmin: false, refreshProfile: vi.fn() };
    montar();
    expect(screen.getByText('carregando')).toBeInTheDocument();
  });

  it('perfil carregado e lista de empresas a caminho ⇒ "carregando" até a lista chegar', async () => {
    auth.atual = { user: { id: 'u1' }, profile: { id: 'u1', status: 'active', organizacao_ativa_id: 'o1' }, isAdmin: true, refreshProfile: vi.fn() };
    montar();
    expect(screen.getByText('carregando')).toBeInTheDocument();
    await waitFor(() => expect(consulta.resolver).not.toBeNull());
    consulta.resolver!({ data: [{ papel: 'owner', organizacao: { id: 'o1', nome: 'J1 Engenharia', status: 'ativa' } }], error: null });
    expect(await screen.findByText('org:J1 Engenharia')).toBeInTheDocument();
  });

  it('sem login ⇒ não fica carregando', () => {
    auth.atual = { user: null, profile: null, isAdmin: false, refreshProfile: vi.fn() };
    montar();
    expect(screen.getByText('sem-org')).toBeInTheDocument();
  });
});
