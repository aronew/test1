// Phaser builds a version of its sprite shader for each number of textures a batch draws from, the first time a
// frame needs it, and building one stalls that frame. Each is built here instead, a few frames after a level starts
// (once the render nodes exist), so none is left to build in play.

import * as Phaser from 'phaser';

/** Set `on` to false to build them in play, as before. */
export const SHADER_WARMUP = { on: true };

let warmed = false;

export function warmShaders(scene: Phaser.Scene) {
  if (!SHADER_WARMUP.on || warmed) return;
  const renderer = scene.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
  if (!renderer.gl) return;
  const nodes = (renderer.renderNodes as any)._nodes as Record<string, any>;
  const max = renderer.maxTextures;
  for (const name of Object.keys(nodes)) {
    const node = nodes[name];
    if (!node || typeof node.finalizeTextureCount !== 'function' || !node.programManager) continue;
    try {
      for (let n = 1; n <= max; n++) {
        node.finalizeTextureCount(n);
        node.programManager.getCurrentProgramSuite();
      }
    } catch (e) {
      console.warn('shader warm-up skipped for', name, e);
    }
  }
  warmed = true;
}
