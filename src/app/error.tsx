'use client';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="conteudo" style={{ padding: 'var(--ps-margin-d)' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 'var(--fs-display-m)', color: 'var(--ps-text-strong)' }}>
        Algo saiu do lugar
      </h1>
      <p style={{ marginTop: '1rem' }}>
        <button type="button" onClick={() => reset()} style={{ background: 'none', border: 0, padding: 0, color: 'var(--ps-perceived)', cursor: 'pointer' }}>
          Tentar de novo
        </button>
      </p>
    </main>
  );
}
