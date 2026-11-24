'use client';

/**
 * Abre o cliente de e-mail. O endereço nunca aparece inteiro no HTML (partes separadas em atributos); é montado no clique,
 * para reduzir a coleta por robôs. Sem JS, o canal de e-mail não funciona (WhatsApp e Instagram são links normais).
 */
export function EmailButton({ user, domain, className, label, cta, children }: { user: string; domain: string; className?: string | undefined; label: string; cta?: boolean | undefined; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      data-lens-hide=""
      {...(cta ? { 'data-cta': '' } : {})}
      data-u={user}
      data-d={domain}
      onClick={(e) => {
        const el = e.currentTarget;
        window.location.href = `mailto:${el.dataset.u}@${el.dataset.d}`;
      }}
    >
      {children}
    </button>
  );
}
