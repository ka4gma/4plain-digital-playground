import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="conteudo" style={{ padding: 'var(--ps-margin-d)' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 'var(--fs-display-m)', color: 'var(--ps-text-strong)' }}>
        Página não encontrada
      </h1>
      <p style={{ marginTop: '1rem' }}>
        <Link href="/" style={{ color: 'var(--ps-perceived)' }}>
          Voltar ao início
        </Link>
      </p>
    </main>
  );
}
