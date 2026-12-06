# Deploy no GitHub Pages

Publicado em 2026-12-06 por autorização explícita do usuário ("posta no gitpages e deixa publico"). URL: https://ka4gma.github.io/4plain-digital-playground/

## Como funciona
- `.github/workflows/pages.yml`: a cada push em `main` roda typecheck, testes e `npm run build` com `STATIC_EXPORT=1` e publica `out/` (actions `upload-pages-artifact@v3` + `deploy-pages@v4`). Pages configurado com `build_type=workflow`.
- `next.config.ts`: com `STATIC_EXPORT=1` usa `output: 'export'` e imagens sem otimizador; `NEXT_PUBLIC_BASE_PATH` vira `basePath`. Sem `STATIC_EXPORT` o build segue normal (Vercel/dev, com cache de `/works`).
- `src/data/site.ts`: `basePath`, `withBase()` (caminhos escritos à mão, ex. imagens de `/works`) e `getSiteUrl()` (origem + basePath).
- Ícone e imagem OG são route handlers estáticos (`src/app/icon.png/route.tsx`, `src/app/og.png/route.tsx`) com URL declarada no `metadata` do `layout.tsx`.
- Link do rodapé para `/privacidade` usa `prefetch={false}`: no export, o Next pede o segmento RSC com um nome que o Pages não serve (404 inofensivo, mas ruído). Sem prefetch a navegação funciona e o console fica limpo.

## Variáveis do repositório (Settings → Variables → Actions)
`NEXT_PUBLIC_BASE_PATH=/4plain-digital-playground`, `NEXT_PUBLIC_SITE_URL=https://ka4gma.github.io`, e os dados de contato (`WHATSAPP_NUMBER`, `WHATSAPP_MESSAGE`, `CONTACT_EMAIL`, `INSTAGRAM_HANDLE`; `LEGAL_NAME` e `LEGAL_ID` vazios). Valores não ficam no código. Eles entram no HTML público do site.

## Domínio próprio (depois)
Configurar o domínio em Settings → Pages, trocar `NEXT_PUBLIC_SITE_URL` para o domínio e **apagar** `NEXT_PUBLIC_BASE_PATH`.

## QA
`node scripts/serve-pages.mjs 3103` (simula o Pages sob o prefixo, usa `out/`) e `node scripts/pages-qa.mjs` (ORIGIN=https://ka4gma.github.io para o site real). Verificado em 1440 e 390: título, frase do Hero, canonical/ícone/og com prefixo, imagens de Trabalhos (webp sob o prefixo), fontes, contato, `/privacidade`, manifesto/ícone/og.png (PNG), 404, nenhuma requisição falhando, console limpo. 24/24 PASS no local e no site publicado.

## Exposição pública (atenção)
Repositório agora público: `CLAUDE.md` (caminho do Vault local), chave do arquivo Figma nos docs e `@kau_dsg` ficam visíveis. A política de privacidade é rascunho (`proposta`) e precisa de revisão jurídica.
