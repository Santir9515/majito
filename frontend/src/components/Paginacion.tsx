interface Props {
  pagina: number;
  totalPaginas: number;
  onCambiar: (pagina: number) => void;
}

// Hasta 5 números de página alrededor de la actual.
function rangoPaginas(actual: number, total: number) {
  const fin = Math.min(total, Math.max(actual + 2, 5));
  const inicio = Math.max(1, fin - 4);
  return Array.from({ length: fin - inicio + 1 }, (_, i) => inicio + i);
}

export default function Paginacion({ pagina, totalPaginas, onCambiar }: Props) {
  if (totalPaginas <= 1) return null;
  return (
    <nav className="paginacion" aria-label="Paginación">
      <button type="button" onClick={() => onCambiar(pagina - 1)} disabled={pagina === 1}>
        ‹ Anterior
      </button>
      {rangoPaginas(pagina, totalPaginas).map((n) => (
        <button
          type="button"
          key={n}
          onClick={() => onCambiar(n)}
          aria-current={n === pagina ? 'page' : undefined}
        >
          {n}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onCambiar(pagina + 1)}
        disabled={pagina === totalPaginas}
      >
        Siguiente ›
      </button>
    </nav>
  );
}