# Demonstração do campo de ondas D (isolada)

Data: 2026-11-18. **Nenhum arquivo do app aprovado foi alterado.** A demo mora em `docs/spikes/wave-shader/` (`demo.html`, `wave-field2.js`).

## Como abrir

Dois servidores locais precisam estar no ar (o primeiro é o app aprovado, sem mudanças):

```powershell
node --max-old-space-size=1024 .\node_modules\next\dist\bin\next start -p 3102 -H 127.0.0.1
node "C:\Users\shadow\AppData\Local\Temp\claude\5c8e2ea7a23b4cea\437bc2d4-c66f-441e-81d2-cb67a0ffdf32\scratchpad\serve-demo.mjs"
```

Depois: **http://127.0.0.1:3300/demo/** (parâmetros opcionais: `?w=390`, `?v=compare|nolens|field|fallback`, `?l=mouse`, `?rm=1`, `?i=0.5`).
O servidor da demo serve `/demo/*`, as fontes do projeto em leitura (`/demo-fonts/*`) e repassa o resto ao app em 3102; é isso que deixa o iframe de comparação ser de mesma origem (a lente do app roda sem alteração e recebe o mesmo percurso).

## O que a demonstração mostra

1. **Movimento contínuo e cursor:** campo animado sempre; no modo *Mouse* a lente segue o cursor e o campo reage (ondas radiais e arrasto).
2. **Percurso automático:** a lente visita 10 regiões (links do cabeçalho, frase, vazio, 4, P, A/I, rodapé), com pausa e viagem suave.
3. **D × lente DOM atual:** dois painéis lado a lado, o mesmo percurso nos dois (ou o mouse nos dois).
4. **Com e sem lente:** *D com lente*, *D sem lente*, *Só o campo*, *Fallback (sem WebGL)*, mais *reduced motion* (quadro fixo).
5. **1440 e 390:** réplica do Hero nas duas larguras.

## Como o campo foi feito para pertencer ao Hero (não ficar “por cima”)

- **Atrás do conteúdo, não sobre ele.** Canvas na base; grade, réguas, cabeçalho e texto ficam acima. As linhas passam *atrás* da grade de 6 colunas.
- **A palavra 4PLAIN oclui o campo** (opção ligada por padrão, preenchimento `#050505`): as ondas entram e saem das letras, o que dá a ordem de profundidade palavra à frente, campo atrás. Pode ser desligada.
- **Zonas quietas.** O campo se recolhe (92 %) em volta da frase, da assinatura e do indicador de scroll, com 64 px de transição (40 px no mobile): nenhum texto é cortado por linha.
- **Mesma paleta e mesmas regras** do Hero: ink, lime, lime-800, olive. Sem gradientes de cor.
- **Lente com a mesma arquitetura do app:** camada plana mascarada e camada revelada em DOM (texto em ink, letras cavalgando a onda com ±30 px e ±3°), o canvas só desenha o lime e as curvas por baixo. Borda de 7 px (a anterior, de 14, parecia desfocada ao lado do recorte DOM).
- **Intensidade** ajustável (padrão 0,70).

## Verificações automáticas (6/6)

Movimento sem input; a lente passa por 9 células distintas da tela; a lente segue o mouse (±0,03); iframe do app carregado com lente ativa; reduced motion deixa o quadro idêntico em dois instantes; console sem erros ou avisos.

Capturas em `docs/evidence/demo-d/`: `d-1440-t*.png` (6 instantes do percurso), `d-390-t*.png`, `sem-lente-*`, `so-campo-1440-t6.png`, `fallback-*`, `reduced-1440.png`, `comparar-1440-t*.png`, `comparar-390-t9.5.png`, `mouse-1440.png`.

## Limites e riscos

- **O Hero da demo é uma réplica** em HTML/CSS (medidas de `hero.module.css`), não o app. A comparação lateral usa o app de verdade.
- **Mobile na comparação:** o app recebe ponteiro de mouse (lupa por toque não simulada); a lente do D no 390 usa o diâmetro de 208 px da lupa, mas sem a haste e o deslocamento do dedo.
- **Fallback sem WebGL:** campo SVG estático (7 curvas) e lente DOM de hoje; a lente fica com borda dura e sem a distorção do interior.
- **Integração real não resolvida:** na demo o interior da lente é o lime desenhado pelo shader e a camada revelada é transparente. No app a camada revelada é opaca e clonada (`aria-hidden`, `inert`); trocar isso muda a arquitetura aprovada. Tampouco testei os links do cabeçalho invertidos dentro desta lente.
- **Desempenho:** custo medido do shader em GPU real: ≈ 1,8 ms por quadro a 1440 × 900 (DPR 1), ≈ 3,1 ms a DPR 1,5 (Experimento 02). Mascarar duas camadas DOM a cada quadro na demo usa `mask-image` com string nova por quadro; no app isso teria de virar `clip-path` com um RAF só. Não medido nesta demo.
- Não testado em Safari, Firefox, celular real.
