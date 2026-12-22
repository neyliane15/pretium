import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { ReferenciaBusca } from '@/types/database';
import { consulta, mutacao, renderizar, stubHooks } from '@/test/utils';
import { AdicionarItemBarra } from './AdicionarItemBarra';

const ref: ReferenciaBusca = {
  tipo: 'composicao', id: 'c1', fonte: 'sinapi', codigo: '87503', descricao: 'ALVENARIA DE VEDAÇÃO DE BLOCOS CERÂMICOS', unidade: 'M2',
  insumo_tipo: null, preco: 74.55, is_demo: false, rank: 1,
} as ReferenciaBusca;

const adicionar = mutacao(async () => ({ id: 'i1', etapa_id: 'e1' }));

vi.mock('@/api/orcamento/orcamentos', async (orig) => stubHooks(await orig(), { useAdicionarItem: () => adicionar }));
vi.mock('@/api/orcamento/referencias', async (orig) => stubHooks(await orig(), { useBuscarReferencias: () => consulta([ref]) }));

describe('AdicionarItemBarra — pede a quantidade ao adicionar', () => {
  it('escolher um serviço abre "Quantidade"; o valor digitado vai para o orçamento', async () => {
    const onAdicionado = vi.fn();
    renderizar(
      <AdicionarItemBarra orcamentoId="o1" dataBaseId="db1" etapas={[{ id: 'e1', codigo: '1', nome: 'Serviços preliminares', nivel: 1 }]} etapaId="e1" onEtapa={() => undefined} onAdicionado={onAdicionado} />,
    );
    const busca = screen.getByRole('combobox', { name: /buscar serviço/i });
    fireEvent.focus(busca);
    fireEvent.change(busca, { target: { value: 'alvenaria' } });
    fireEvent.click(await screen.findByRole('option', { name: /87503/ }));

    const dialogo = await screen.findByRole('dialog', { name: 'Quantidade' });
    expect(dialogo).toHaveTextContent('Quantos M2 vai usar?');
    expect(adicionar.mutateAsync).not.toHaveBeenCalled(); // ainda não incluiu

    fireEvent.change(screen.getByLabelText(/Quantos M2/), { target: { value: '12,5' } });
    expect(dialogo).toHaveTextContent('931,88'); // 12,5 × 74,55 = 931,875 → 931,88
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar ao orçamento' }));

    await waitFor(() =>
      expect(adicionar.mutateAsync).toHaveBeenCalledWith({ etapaId: 'e1', referenciaTipo: 'composicao', referenciaId: 'c1', quantidade: 12.5 }),
    );
    await waitFor(() => expect(onAdicionado).toHaveBeenCalled());
  });
});
