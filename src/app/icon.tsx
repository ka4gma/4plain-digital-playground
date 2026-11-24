import { ImageResponse } from 'next/og';
import { SYMBOL_HEIGHT, SYMBOL_PATH, SYMBOL_WIDTH } from '@/features/scenes/entrance/symbol';

export const size = { width: 64, height: 64 };
export const contentType = 'image/png';

/** Ícone da aba: o símbolo 4P em lime sobre preto (geometria medida do logotipo da marca). */
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#050505' }}>
        <svg width="46" height={Math.round((46 * SYMBOL_HEIGHT) / SYMBOL_WIDTH)} viewBox={`0 0 ${SYMBOL_WIDTH} ${SYMBOL_HEIGHT}`}>
          <path d={SYMBOL_PATH} fill="#cbd32f" fillRule="evenodd" />
        </svg>
      </div>
    ),
    size,
  );
}
