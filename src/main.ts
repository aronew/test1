import * as Phaser from 'phaser';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/spectral/latin-400.css';
import '@fontsource/spectral/latin-400-italic.css';
import '@fontsource/spectral/latin-600.css';
import './style.css';
import { MAX_RENDER_HEIGHT, MAX_RENDER_WIDTH } from './config';
import { GameScene } from './scenes/GameScene';

/** The canvas is rendered at device resolution, capped so the post-processing stays cheap on very large screens. */
function renderSize() {
  const w = Math.max(320, window.innerWidth), h = Math.max(240, window.innerHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const k = Math.min(dpr, MAX_RENDER_HEIGHT / h, MAX_RENDER_WIDTH / w);
  return { w: Math.round(w * k), h: Math.round(h * k) };
}

const size = renderSize();
const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: size.w,
  height: size.h,
  backgroundColor: '#05060a',
  scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.NO_CENTER },
  render: { antialias: true, powerPreference: 'high-performance', roundPixels: false },
  fps: { smoothStep: false },
  input: { keyboard: false, mouse: false, touch: false, gamepad: false },
  audio: { noAudio: true },
  banner: false,
  disableContextMenu: true,
  scene: [GameScene],
});

let pending = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(pending);
  pending = requestAnimationFrame(() => {
    const s = renderSize();
    game.scale.resize(s.w, s.h);
  });
});

(window as any).__game = game;
