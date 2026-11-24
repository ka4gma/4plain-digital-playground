'use client';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, padding: '2rem', background: '#050505', color: '#f5f5f5', fontFamily: 'system-ui, sans-serif' }}>
        <h1>Algo saiu do lugar</h1>
        <button type="button" onClick={() => reset()} style={{ background: 'none', border: 0, padding: 0, color: '#cbd32f', cursor: 'pointer', font: 'inherit' }}>
          Tentar de novo
        </button>
      </body>
    </html>
  );
}
