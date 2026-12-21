// Full-frame finishing: bloom, then a grade pass (split-tone, contrast, vignette, film grain, chromatic fringe that
// kicks on impacts, a red edge when hurt), and an optional Kuwahara pass that melts detail into brush-sized patches.

import * as Phaser from 'phaser';

/**
 * How clean the picture is. Each was softer before (the value in brackets); set them back to bring the haze back.
 * fogBehind: the drifting fog veils only the far view, behind the rooms, instead of lying over everything (false).
 * fog: its strength (1). bloomThreshold: how bright a thing must be to glow, and bloomBlend: how strong the glow is,
 * stay as they were (0.6, 0.75): the glow is what makes the blood shine. fringe: a colour fringe at the frame's edges all the time (0.0009); impacts still kick one in. grain: film
 * grain (0.045). sharpen: a light sharpening after the camera scales the art (0, none).
 */
export const CRISP = { fogBehind: true, fog: 0.55, bloomThreshold: 0.6, bloomBlend: 0.75, fringe: 0, grain: 0.016, sharpen: 0.4 };

const GRADE_FRAG = `
#pragma phaserTemplate(shaderName)
precision mediump float;
uniform sampler2D uMainSampler;
uniform vec2 uResolution;
uniform float uTime;
uniform float uAberration;
uniform float uFringe;
uniform float uSharpen;
uniform float uVignette;
uniform float uGrain;
uniform float uHurt;
uniform float uDesat;
uniform float uFade;
varying vec2 outTexCoord;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main ()
{
    vec2 uv = outTexCoord;
    vec2 c = uv - 0.5;
    float r2 = dot(c, c);
    vec2 off = c * (uFringe + uAberration * 0.009) * (0.35 + r2 * 2.6);
    vec4 mid = texture2D(uMainSampler, uv);
    vec3 col = vec3(texture2D(uMainSampler, uv + off).r, mid.g, texture2D(uMainSampler, uv - off).b);
    // sharpen: push each pixel away from the average of its four neighbours
    vec2 tx = 1.0 / uResolution;
    vec3 nb = (texture2D(uMainSampler, uv + vec2(tx.x, 0.0)).rgb + texture2D(uMainSampler, uv - vec2(tx.x, 0.0)).rgb
             + texture2D(uMainSampler, uv + vec2(0.0, tx.y)).rgb + texture2D(uMainSampler, uv - vec2(0.0, tx.y)).rgb) * 0.25;
    col = clamp(col + (mid.rgb - nb) * uSharpen, 0.0, 1.0);

    float l = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(l), uDesat);
    // split tone: cold shadows, warm lights
    col *= mix(vec3(0.9, 1.0, 1.14), vec3(1.1, 1.0, 0.88), smoothstep(0.08, 0.62, l));
    // gentle S-curve
    vec3 s = col * col * (3.0 - 2.0 * col);
    col = mix(col, s, 0.42);
    col *= 1.06;

    col *= 1.0 - uVignette * smoothstep(0.1, 0.62, r2);
    col = mix(col, vec3(0.5, 0.0, 0.03) + col * vec3(0.9, 0.25, 0.25), uHurt * smoothstep(0.16, 0.72, r2));
    col += (hash(uv * uResolution + fract(uTime) * 91.7) - 0.5) * uGrain;
    col *= 1.0 - uFade;
    gl_FragColor = vec4(col, mid.a);
}
`;

const PAINT_FRAG = `
#pragma phaserTemplate(shaderName)
precision mediump float;
uniform sampler2D uMainSampler;
uniform vec2 uResolution;
uniform float uRadius;
varying vec2 outTexCoord;

void main ()
{
    vec2 px = uRadius / uResolution;
    vec3 m0 = vec3(0.0), m1 = vec3(0.0), m2 = vec3(0.0), m3 = vec3(0.0);
    vec3 s0 = vec3(0.0), s1 = vec3(0.0), s2 = vec3(0.0), s3 = vec3(0.0);
    for (int j = 0; j <= 2; j++) {
        for (int i = 0; i <= 2; i++) {
            vec2 o = vec2(float(i), float(j)) * px * 0.5;
            vec3 c;
            c = texture2D(uMainSampler, outTexCoord + vec2(-o.x, -o.y)).rgb; m0 += c; s0 += c * c;
            c = texture2D(uMainSampler, outTexCoord + vec2(o.x, -o.y)).rgb; m1 += c; s1 += c * c;
            c = texture2D(uMainSampler, outTexCoord + vec2(-o.x, o.y)).rgb; m2 += c; s2 += c * c;
            c = texture2D(uMainSampler, outTexCoord + vec2(o.x, o.y)).rgb; m3 += c; s3 += c * c;
        }
    }
    const float n = 9.0;
    m0 /= n; m1 /= n; m2 /= n; m3 /= n;
    s0 = abs(s0 / n - m0 * m0); s1 = abs(s1 / n - m1 * m1); s2 = abs(s2 / n - m2 * m2); s3 = abs(s3 / n - m3 * m3);
    float v0 = s0.r + s0.g + s0.b, v1 = s1.r + s1.g + s1.b, v2 = s2.r + s2.g + s2.b, v3 = s3.r + s3.g + s3.b;
    vec3 col = m0;
    float v = v0;
    if (v1 < v) { v = v1; col = m1; }
    if (v2 < v) { v = v2; col = m2; }
    if (v3 < v) { v = v3; col = m3; }
    gl_FragColor = vec4(col, texture2D(uMainSampler, outTexCoord).a);
}
`;

class GradeController extends Phaser.Filters.Controller {
  time = 0;
  aberration = 0;
  vignette = 0.62;
  grain = CRISP.grain;
  hurt = 0;
  desat = 0;
  fade = 0;
  constructor(camera: Phaser.Cameras.Scene2D.Camera) {
    super(camera, 'FilterEmberGrade');
  }
}

class PaintController extends Phaser.Filters.Controller {
  radius = 3;
  constructor(camera: Phaser.Cameras.Scene2D.Camera) {
    super(camera, 'FilterEmberPaint');
  }
}

class FilterEmberGrade extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
    super('FilterEmberGrade', manager, null as any, GRADE_FRAG);
  }
  setupUniforms(controller: GradeController, drawingContext: Phaser.Renderer.WebGL.DrawingContext) {
    const pm = this.programManager;
    pm.setUniform('uResolution', [drawingContext.width, drawingContext.height]);
    pm.setUniform('uTime', controller.time);
    pm.setUniform('uAberration', controller.aberration);
    pm.setUniform('uFringe', CRISP.fringe);
    pm.setUniform('uSharpen', CRISP.sharpen);
    pm.setUniform('uVignette', controller.vignette);
    pm.setUniform('uGrain', controller.grain);
    pm.setUniform('uHurt', controller.hurt);
    pm.setUniform('uDesat', controller.desat);
    pm.setUniform('uFade', controller.fade);
  }
}

class FilterEmberPaint extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
    super('FilterEmberPaint', manager, null as any, PAINT_FRAG);
  }
  setupUniforms(controller: PaintController, drawingContext: Phaser.Renderer.WebGL.DrawingContext) {
    this.programManager.setUniform('uResolution', [drawingContext.width, drawingContext.height]);
    this.programManager.setUniform('uRadius', controller.radius);
  }
}

export class PostFx {
  grade: GradeController;
  private paint: PaintController;
  private bloom: any;

  constructor(scene: Phaser.Scene, camera: Phaser.Cameras.Scene2D.Camera) {
    const nodes = (scene.renderer as Phaser.Renderer.WebGL.WebGLRenderer).renderNodes;
    if (!nodes.hasNode('FilterEmberGrade')) nodes.addNodeConstructor('FilterEmberGrade', FilterEmberGrade as any);
    if (!nodes.hasNode('FilterEmberPaint')) nodes.addNodeConstructor('FilterEmberPaint', FilterEmberPaint as any);
    this.paint = new PaintController(camera);
    camera.filters.external.add(this.paint);
    this.paint.setActive(false);
    this.bloom = Phaser.Actions.AddEffectBloom(camera, { threshold: CRISP.bloomThreshold, blurRadius: 3, blurSteps: 5, blurQuality: 1, blendAmount: CRISP.bloomBlend })[0];
    this.grade = new GradeController(camera);
    camera.filters.external.add(this.grade);
  }

  get painterly() { return this.paint.active; }
  setPainterly(on: boolean) { this.paint.setActive(on); }
  setBloom(on: boolean) { this.bloom.parallelFilters.active = on; }
  get bloomOn(): boolean { return this.bloom.parallelFilters.active; }
}
