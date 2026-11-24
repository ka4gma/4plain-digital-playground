import { ImageResponse } from 'next/og';
import { siteDescription, siteName } from '@/data/site';
import { SYMBOL_HEIGHT, SYMBOL_PATH, SYMBOL_WIDTH } from '@/features/scenes/entrance/symbol';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = `${siteName}: estúdio criativo e tecnológico`;

/** Imagem de compartilhamento: símbolo 4P lime, nome e a frase do site sobre preto. Sem fonte da marca (o gerador não lê woff2): usa a padrão. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#050505', padding: 72 }}>
        <svg width="190" height={Math.round((190 * SYMBOL_HEIGHT) / SYMBOL_WIDTH)} viewBox={`0 0 ${SYMBOL_WIDTH} ${SYMBOL_HEIGHT}`}>
          <path d={SYMBOL_PATH} fill="#cbd32f" fillRule="evenodd" />
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 120, fontWeight: 800, color: '#f5f5f5', letterSpacing: -2, lineHeight: 1 }}>{siteName}</div>
          <div style={{ marginTop: 28, fontSize: 34, color: '#b8b8b8', maxWidth: 940, lineHeight: 1.35 }}>{siteDescription.text}</div>
        </div>
      </div>
    ),
    size,
  );
}
