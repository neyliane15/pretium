import { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { cn } from '@/lib/cn';

const CHAVE = 'pretium.guia-orcamento.fechado';

function lerFechado(): boolean {
  try {
    return localStorage.getItem(CHAVE) === '1';
  } catch {
    return false;
  }
}

/**
 * Guia curto "como montar o orçamento" no topo da planilha. Marca os passos já feitos;
 * some quando tudo estiver ok ou quando o usuário fechar.
 */
export function GuiaOrcamento({ temEtapa, temItem, semQuantidade }: { temEtapa: boolean; temItem: boolean; semQuantidade: number }) {
  const [fechado, setFechado] = useState(lerFechado);
  const passos = [
    { titulo: 'Crie uma etapa', texto: 'Ex.: “Serviços preliminares”. Botão Etapa.', feito: temEtapa },
    { titulo: 'Busque o serviço', texto: 'Digite o código SINAPI ou o nome (ex.: “alvenaria”) e escolha na lista.', feito: temItem },
    { titulo: 'Informe a quantidade', texto: 'Na janela que abre, ou depois na coluna QUANT.', feito: temItem && semQuantidade === 0 },
    { titulo: 'Veja o total', texto: 'O total com BDI aparece no topo, em laranja.', feito: temItem && semQuantidade === 0 },
  ];
  if (fechado || passos.every((p) => p.feito)) return null;

  return (
    <div className="no-print relative mb-3 rounded-lg border border-border bg-surface px-4 py-3 shadow-xs">
      <button
        type="button"
        aria-label="Fechar guia"
        className="absolute right-2 top-2 rounded p-1 text-fg-subtle hover:bg-surface-2 hover:text-fg"
        onClick={() => {
          setFechado(true);
          try {
            localStorage.setItem(CHAVE, '1');
          } catch {
            /* sem armazenamento: fecha só nesta visita */
          }
        }}
      >
        <X className="h-4 w-4" />
      </button>
      <p className="mb-2.5 font-display text-md font-semibold text-fg">Como montar o orçamento</p>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {passos.map((p, i) => (
          <li key={p.titulo} className="flex gap-2.5">
            <span
              className={cn(
                'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                p.feito ? 'bg-success text-white' : 'bg-brand/10 text-brand',
              )}
            >
              {p.feito ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className="min-w-0">
              <span className={cn('block text-sm font-medium', p.feito ? 'text-fg-muted line-through' : 'text-fg')}>{p.titulo}</span>
              <span className="block text-xs text-fg-muted">{p.texto}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
