import { RevealScope } from '@/features/lens/RevealScope';
import { LensController } from '@/features/lens/LensController';
import { HalftoneWord } from '@/features/halftone/HalftoneWord';
import { HeroLayer } from './HeroLayer';
import { HeroWave } from './HeroWave';
import { HeroWordWave } from './HeroWordWave';
import { heroClip } from './wave-shape';
import styles from './hero.module.css';

/**
 * Entrance: Hero A v2 (Figma 245:383). Conteúdo real na camada plana; cópia visual na camada revelada.
 * A página é lime (como a Connection), recortada embaixo pela onda; a faixa lime-800 fica fora do recorte (`HeroWave`).
 */
export function Entrance() {
  return (
    <div className={styles.entrance}>
      <section id="topo" aria-labelledby="entrance-title" style={{ clipPath: heroClip(0) }}>
        <RevealScope scene="entrance" render={(mode) => <HeroLayer mode={mode} />}>
          <HalftoneWord scene="entrance" />
          <LensController scene="entrance" />
        </RevealScope>
      </section>
      <HeroWave />
      <HeroWordWave />
    </div>
  );
}
