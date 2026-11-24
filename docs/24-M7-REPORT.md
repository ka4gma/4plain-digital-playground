# M7: Connection (relatório)

Data: 2026-11-23. Escopo: só M7. Sem deploy, sem dependências novas, Figma não tocado.
**Status: aprovado visualmente pelo usuário em 2026-11-23. Dados reais de contato ainda pendentes.**
Fonte visual: Figma desktop `217:128` (Connection, lente invertida), mobile `219:313`, transição `228:1131` (G4, "a onda inverte a página"), canais `241:383` (B4, configuração posterior).

## O que foi feito

- **Contato por variáveis de ambiente** (`src/data/contact.ts`, `.env.example`): `getContactChannels(env)` devolve só canais com dado válido (WhatsApp 10 a 15 dígitos, normalizando `+`, espaços e hífens; e-mail bem formado; Instagram sem `@`, com `@` ele é removido). Ordem: WhatsApp, e-mail, Instagram. Nenhum dado é inventado nem commitado.
- **Cena** (`#contato`): página lime com a onda do Figma no topo (os dois contornos Bezier do desenho: base lime-800 e "cena anterior" preta), frase "SEU NEGÓCIO JÁ TEM VALOR. FALTA SER VISTO." (Anton 112), texto de apoio, CTA principal, ícones dos canais, `@handle`, rodapé "4PLAIN Studio · 2026" e "Voltar ao topo".
- **Canais**: o CTA "Falar no WhatsApp" só existe com número válido; sem ele o e-mail assume ("Falar por e-mail", texto proposta); com nenhum canal a cena mostra a frase e o rodapé, **sem botão**. O `@handle` só aparece se `NEXT_PUBLIC_INSTAGRAM_HANDLE` existir (o `@kau_dsg` do Figma é da bio pessoal e não é padrão). O e-mail nunca aparece inteiro no HTML (partes em atributos; o `mailto:` é montado no clique).
- **Lente invertida** (400 px; 208 em toque): dentro dela a página é olive com texto claro (`#e8e8e8`), só a frase e o apoio. Anel olive sobre o lime.
- **Transição G4**: o fundo lime (com a onda) sobe por `translateY` em scrub de `top bottom` a `top top` (sem pin), com easing in/out; por cima, a frase em olive só ganha contraste conforme o lime cobre a página. Reduced motion: crossfade de 200 ms (como no Figma). Sem JS: o fundo já nasce no lugar.
- **Build sem contato**: em CI/Vercel (`CI` ou `VERCEL` definidos) o build **falha** se não houver nenhum canal válido; localmente o build passa (não há deploy). `npm run check:contact` valida antes de publicar (lê `process.env`, `.env.production.local`, `.env.local`, `.env`).

## Verificado

- `tsc`, `eslint`, 120 testes (5 novos de marcação da Connection), build. `npm run check:contact` falha sem canal e passa com um.
- `scripts/connection-shots.mjs`: 12 checagens PASS sem variáveis de contato (nenhum botão) e 13 com **valores fictícios de teste** passados só ao processo (CTA do WhatsApp, 3 ícones, `@handle`, e-mail fora do HTML): estados do scrub 0/50/100 %, rolagem real monótona até 0, lente olive e decorativa, mobile 390 sem rolagem horizontal, reduced motion, sem JS, console limpo.
- `CI=1 npm run build` sem contato falha com a mensagem esperada.
- Regressão: Capabilities (16), Process (25), Works (29), Manifesto/Hero (17) PASS.
- Capturas em `docs/evidence/m7-connection/{none,full}/` (as de `full` usam número, e-mail e handle de teste; **não são dados reais**).

## Pendências e limites

- **Dados de contato (decisão #4)**: falta o número e a mensagem do WhatsApp, o e-mail e o handle do Instagram do estúdio. Nada é publicado sem eles (o servidor local roda sem contato).
- O Figma tem o handle `@kau_dsg` na Connection; não foi usado.
- A onda sobe como camada inteira por translate (o Figma pede "path morph"); o desenho final da onda é idêntico, mas a forma não se deforma durante a subida.
- Comparação com o Figma por captura lado a lado, não por pixel. Não testados: Safari, Firefox, iOS, aparelho real, `mailto:` em clientes de e-mail reais, abertura do `wa.me` em aparelho.
- Pendente no site: menu (todas as âncoras agora existem), tablet, OG image/SEO, QA geral (M8 e M9).

## Incidente de processo

Ao criar `src/data/contact.ts` eu sobrescrevi um arquivo que já existia (criado no M0) sem lê-lo antes. O teste `tests/unit/contact.test.ts` e o `docs/01-ARCHITECTURE.md` §3 e §7 permitiram reconstruir o comportamento (ordem WhatsApp, e-mail, Instagram; `https://instagram.com/<handle>`; campos `id`, `label`, `href`, `handle?`), e os 6 testes originais passam. Não há git para comparar com a versão anterior; se havia algo além do contrato dos testes, deve ser revisto.
