import { isTelemetryMonsterRevealed } from "../engine/pathfinding";
import { computeMonsterHudAnchor } from "../ui/worldBubbles";
import {
  clampCameraPanOffset,
  computeAnchoredZoomPan,
  isHoverPathAlignedWithHero,
  isMaskedTrapCell,
  stepPanMomentum,
} from "../ui/tacticalOverlays";
import { resolveDisplayTileId } from "../ui/textParser";
import {
  tCanvasBounceWarning,
  tCanvasCallout,
  tCanvasHeroTag,
  tCanvasMonTag,
} from "../i18n/index";
import {
  MG_FLAGS,
  TERRAIN_TYP,
  WEB_MON,
  WEB_TILE_NONE,
} from "../engine/protocol";
import {
  MAP_COLS,
  MAP_ROWS,
  type FloatingCallout,
  type MapCell,
  type NetHackBrowserSession,
  type ZapEffectEvent,
} from "../engine/session";

export type RenderMode = "crt" | "clean" | "ascii";

export interface LightEmitterMeta {
  color: string;
  radius: number;
  flicker: boolean;
}

export interface AtlasTileMeta {
  id: number;
  x: number;
  y: number;
  sheet: string;
  name: string;
  light: LightEmitterMeta | null;
}

export interface AtlasRect {
  x: number;
  y: number;
}

export interface AtlasVariantsMeta {
  floors?: AtlasRect[];
  walls?: AtlasRect[];
  wallTorch?: AtlasRect;
}

export interface AtlasMeta {
  version: string;
  atlasWidth: number;
  atlasHeight: number;
  tileSize: number;
  pad: number;
  stride: number;
  cols: number;
  tileCount: number;
  decalOffset: number;
  variants?: AtlasVariantsMeta;
  tiles: AtlasTileMeta[];
}

const MAX_INSTANCES = MAP_COLS * MAP_ROWS * 4;
const FLOATS_PER_INST = 10; // wx, wy, u0, v0, u1, v1, flags, alpha, anim, layer
const MAX_LIGHTS = 24;

// NetHack 16-color terminal palette mapped to Style 4A/4B jewel hues
const NH_COLORS: string[] = [
  "#4c566a", // 0 CLR_BLACK (dark gray readable)
  "#e83b52", // 1 CLR_RED
  "#4cd964", // 2 CLR_GREEN
  "#c68642", // 3 CLR_BROWN
  "#4b83f2", // 4 CLR_BLUE
  "#c864e8", // 5 CLR_MAGENTA
  "#2ce8f5", // 6 CLR_CYAN
  "#b8c2ce", // 7 CLR_GRAY
  "#637085", // 8 NO_COLOR
  "#ff8c38", // 9 CLR_ORANGE
  "#8df26b", // 10 CLR_BRIGHT_GREEN
  "#ffe270", // 11 CLR_YELLOW
  "#78b4ff", // 12 CLR_BRIGHT_BLUE
  "#f28cff", // 13 CLR_BRIGHT_MAGENTA
  "#94f4ff", // 14 CLR_BRIGHT_CYAN
  "#f4efe6", // 15 CLR_WHITE
];

const TILE_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aPosUv0;   // wx, wy, u0, v0
layout(location = 2) in vec4 aUv1Meta;  // u1, v1, mgFlags, alpha
layout(location = 3) in vec2 aAnimLayer;// animKind, layer

uniform vec2 uCamOrigin;   // world tile offset (top-left)
uniform vec2 uViewTiles;   // viewport width/height in tiles
uniform float uTime;

out vec2 vUv;
out vec2 vLocalUv;
out vec2 vWorldPos;
out float vFlags;
out float vAlpha;
out float vAnim;
out float vLayer;

void main() {
  vec2 world = aPosUv0.xy + aCorner;
  if (aAnimLayer.x > 0.5 && aAnimLayer.x < 1.5) {
    // Subtle idle breathing on hero/pets
    world.y += sin(uTime * 4.2 + aPosUv0.x) * 0.03 * (1.0 - aCorner.y);
  }
  vec2 ndc = ((world - uCamOrigin) / uViewTiles) * 2.0 - 1.0;
  ndc.y = -ndc.y;
  gl_Position = vec4(ndc, 0.0, 1.0);
  vUv = mix(aPosUv0.zw, aUv1Meta.xy, aCorner);
  vLocalUv = aCorner;
  vWorldPos = world;
  vFlags = aUv1Meta.z;
  vAlpha = aUv1Meta.w;
  vAnim = aAnimLayer.x;
  vLayer = aAnimLayer.y;
}
`;

const TILE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vLocalUv;
in vec2 vWorldPos;
in float vFlags;
in float vAlpha;
in float vAnim;
in float vLayer;

uniform sampler2D uDiffuse;
uniform sampler2D uEmissive;
uniform float uTime;
uniform vec2 uHeroPos;
uniform int uLightCount;
uniform vec4 uLightPosRad[${MAX_LIGHTS}]; // x, y, radius, flicker
uniform vec4 uLightCol[${MAX_LIGHTS}];    // r, g, b, intensity

layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outEmissive;

void main() {
  vec2 uv = vUv;
  if (vAnim > 1.5) {
    // Subtle liquid/lava ripple
    uv.x += sin(uTime * 3.5 + vWorldPos.y * 12.0) * 0.0005;
  }

  vec4 tex = texture(uDiffuse, uv);
  if (tex.a < 0.05) discard;
  vec4 emis = texture(uEmissive, uv);

  uint flags = uint(vFlags + 0.5);
  bool isStatue = (flags & 64u) != 0u;
  bool isInvis  = (flags & 4u) != 0u;
  bool isDetect = (flags & 8u) != 0u;
  bool isCorpse = (flags & 2u) != 0u;
  // Wall-cast ambient occlusion bits encoded on floor/corridor tiles (layer 0)
  bool aoNorth  = (vLayer < 0.5) && ((flags & 1024u) != 0u);
  bool aoWest   = (vLayer < 0.5) && ((flags & 2048u) != 0u);
  bool aoEast   = (vLayer < 0.5) && ((flags & 4096u) != 0u);

  vec3 col = tex.rgb;
  float alpha = tex.a * vAlpha;

  if (isStatue) {
    float g = dot(col, vec3(0.30, 0.59, 0.11));
    col = vec3(g * 0.92, g * 0.94, g * 1.02) + vec3(0.06);
    emis.rgb = vec3(0.0);
  }
  if (isCorpse) {
    float g = dot(col, vec3(0.3, 0.59, 0.11));
    col = mix(col, vec3(g), 0.55) * 0.78;
  }
  if (isInvis) {
    col = mix(col, vec3(0.55, 0.85, 1.0), 0.65);
    alpha *= 0.42 + 0.14 * sin(uTime * 6.0 + vWorldPos.x * 4.0);
  }
  if (isDetect) {
    col = mix(col, vec3(0.65, 0.45, 1.0), 0.55);
    emis.rgb = max(emis.rgb, vec3(0.55, 0.35, 0.95));
  }

  // Soft 2.5D wall-cast ambient occlusion shadow on floor tiles bordering walls
  float ao = 1.0;
  if (aoNorth) {
    ao *= mix(0.42, 1.0, smoothstep(0.0, 0.34, vLocalUv.y));
  }
  if (aoWest) {
    ao *= mix(0.66, 1.0, smoothstep(0.0, 0.22, vLocalUv.x));
  }
  if (aoEast) {
    ao *= mix(0.72, 1.0, smoothstep(0.0, 0.18, 1.0 - vLocalUv.x));
  }

  // Dynamic 8-step quantized pixel lighting: warm amber torchlight vs. weathered slate stone & cool teal contrast
  float distHero = distance(vWorldPos, uHeroPos);
  float heroFlick = 0.97 + 0.03 * sin(uTime * 6.4) * cos(uTime * 4.1);
  float heroTorch = clamp(1.0 - distHero / (9.4 * heroFlick), 0.0, 1.0);
  float qTorch = floor(heroTorch * 8.0 + 0.4) / 8.0;

  vec3 ambientFog = vec3(0.32, 0.35, 0.44); // cool weathered slate explored shadow (not harsh dark navy)
  vec3 warmLit = vec3(1.18, 1.02, 0.80);    // rich warm amber torchlight
  vec3 lightAccum = mix(ambientFog, warmLit, qTorch);

  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    if (i >= uLightCount) break;
    vec4 lr = uLightPosRad[i];
    vec4 lc = uLightCol[i];
    float d = distance(vWorldPos, lr.xy);
    if (d < lr.z) {
      float f = 1.0 - (d / lr.z);
      float flick = lr.w > 0.5 ? (0.91 + 0.09 * sin(uTime * 8.5 + float(i) * 2.7)) : 1.0;
      float att = floor(f * f * 5.0 + 0.35) / 5.0 * flick * lc.a;
      lightAccum += lc.rgb * att;
    }
  }

  vec3 finalRgb = col * lightAccum * ao + emis.rgb * 0.72;
  outColor = vec4(finalRgb, alpha);
  outEmissive = vec4(emis.rgb * alpha, alpha);
}
`;

const POST_VERT = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0);
  vUv = POS[gl_VertexID] * 0.5 + 0.5;
}
`;

const POST_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uEmissive;
uniform vec2 uResolution;
uniform int uCrtEnabled;
uniform float uTime;
out vec4 outFrag;

void main() {
  vec2 uv = vUv;
  if (uCrtEnabled == 1) {
    // Subtle gentle CRT barrel curvature
    vec2 cc = uv - 0.5;
    float r2 = dot(cc, cc);
    uv = 0.5 + cc * (1.0 + r2 * 0.045);
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      outFrag = vec4(0.02, 0.025, 0.04, 1.0);
      return;
    }
  }

  vec3 base = texture(uScene, uv).rgb;

  // Dual-radius 13-tap phosphor bloom from isolated emissive pass (tight jewel core + soft halo)
  vec2 texelTight = 1.6 / uResolution;
  vec2 texelWide = 4.5 / uResolution;
  vec3 bloom = vec3(0.0);
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      bloom += texture(uEmissive, uv + vec2(float(x), float(y)) * texelTight).rgb * 0.085;
    }
  }
  bloom += texture(uEmissive, uv + vec2(texelWide.x, 0.0)).rgb * 0.06;
  bloom += texture(uEmissive, uv - vec2(texelWide.x, 0.0)).rgb * 0.06;
  bloom += texture(uEmissive, uv + vec2(0.0, texelWide.y)).rgb * 0.06;
  bloom += texture(uEmissive, uv - vec2(0.0, texelWide.y)).rgb * 0.06;

  vec3 col = base + bloom * (uCrtEnabled == 1 ? 0.95 : 0.62);

  if (uCrtEnabled == 1) {
    float scan = sin(uv.y * uResolution.y * 1.15) * 0.035;
    col *= (1.0 - scan);
    // Warm phosphor vignette
    vec2 vig = uv * (1.0 - uv);
    float v = pow(clamp(vig.x * vig.y * 16.0, 0.0, 1.0), 0.16);
    col *= mix(0.76, 1.04, v);
  }

  outFrag = vec4(col, 1.0);
}
`;

function hexToRgb01(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(`Shader compile error: ${log}`);
  }
  return s;
}

function linkProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  let fs: WebGLShader | null = null;
  try {
    fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(prog);
      gl.deleteProgram(prog);
      throw new Error(`Program link error: ${log}`);
    }
    return prog;
  } finally {
    gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
  }
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export class WebGL2DungeonRenderer {
  public mode: RenderMode = "crt";
  public zoom = 2; // crisp exact integer pixel scale (1..4) for native 24x24 pixel art
  public camX = 40;
  public camY = 10;
  public panX = 0;
  public panY = 0;
  private panVelX = 0;
  private panVelY = 0;
  private lastMomentumAt = 0;
  public onCameraPanChanged?: () => void;
  public hoverTile: { x: number; y: number } | null = null;
  public activePath: ReadonlyArray<{ x: number; y: number }> = [];
  public hoverPath: ReadonlyArray<{ x: number; y: number; hazard?: "trap" | "door" | null }> = [];
  public aimRay: {
    originX: number;
    originY: number;
    points: ReadonlyArray<{ x: number; y: number; bounced: boolean; hitMonster: boolean; hitHero: boolean }>;
    selfHitWarning: boolean;
  } | null = null;
  public readonly callouts: FloatingCallout[] = [];

  private readonly glCanvas: HTMLCanvasElement;
  private readonly hudCanvas: HTMLCanvasElement;
  private readonly hudCtx: CanvasRenderingContext2D;
  private gl: WebGL2RenderingContext | null = null;
  private atlasMeta: AtlasMeta | null = null;
  private diffuseBitmap: ImageBitmap | null = null;
  private emissiveBitmap: ImageBitmap | null = null;

  private tileProg: WebGLProgram | null = null;
  private postProg: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private postVao: WebGLVertexArrayObject | null = null;
  private quadVbo: WebGLBuffer | null = null;
  private instVbo: WebGLBuffer | null = null;
  private diffTex: WebGLTexture | null = null;
  private emisTex: WebGLTexture | null = null;

  private fbo: WebGLFramebuffer | null = null;
  private fboSceneTex: WebGLTexture | null = null;
  private fboEmisTex: WebGLTexture | null = null;
  private fboW = 0;
  private fboH = 0;

  private readonly instData = new Float32Array(MAX_INSTANCES * FLOATS_PER_INST);
  private readonly lightPosRad = new Float32Array(MAX_LIGHTS * 4);
  private readonly lightCol = new Float32Array(MAX_LIGHTS * 4);
  private readonly particles: EmberParticle[] = [];
  private readonly zapEffects: Array<{
    x: number;
    y: number;
    color: string;
    kind: "beam" | "explosion" | "shield" | "projectile";
    startAt: number;
    durationMs: number;
  }> = [];
  private readonly hitFlashes: Array<{ x: number; y: number; bornAt: number; durationMs: number }> = [];
  private readonly searchPulses: Array<{ x: number; y: number; bornAt: number; durationMs: number }> = [];
  private lungeDx = 0;
  private lungeDy = 0;
  private lungeStartAt = 0;
  private shakeIntensity = 0;
  private shakeEndAt = 0;
  private lastRenderSig = "";
  private lastRenderAt = 0;
  private dirty = true;

  constructor(glCanvas: HTMLCanvasElement, hudCanvas: HTMLCanvasElement) {
    this.glCanvas = glCanvas;
    this.hudCanvas = hudCanvas;
    this.hudCtx = hudCanvas.getContext("2d")!;

    glCanvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.resetGLHandles();
      this.gl = null;
      this.dirty = true;
    });
    glCanvas.addEventListener("webglcontextrestored", () => {
      try {
        this.initGL();
      } catch {
        this.gl = null;
        this.dirty = true;
      }
    });
  }

  private resetGLHandles(): void {
    this.tileProg = null;
    this.postProg = null;
    this.vao = null;
    this.postVao = null;
    this.quadVbo = null;
    this.instVbo = null;
    this.diffTex = null;
    this.emisTex = null;
    this.fbo = null;
    this.fboSceneTex = null;
    this.fboEmisTex = null;
    this.fboW = 0;
    this.fboH = 0;
  }

  public async loadAssets(): Promise<AtlasMeta> {
    const [metaRes, diffBlob, emisBlob] = await Promise.all([
      fetch("/assets/atlas.json").then((r) => {
        if (!r.ok) throw new Error(`Failed to load atlas.json (${r.status})`);
        return r.json() as Promise<AtlasMeta>;
      }),
      fetch("/assets/atlas-diffuse.png").then((r) => {
        if (!r.ok) throw new Error(`Failed to load atlas-diffuse.png (${r.status})`);
        return r.blob();
      }),
      fetch("/assets/atlas-emissive.png").then((r) => {
        if (!r.ok) throw new Error(`Failed to load atlas-emissive.png (${r.status})`);
        return r.blob();
      }),
    ]);
    const nextDiff = await createImageBitmap(diffBlob);
    const nextEmis = await createImageBitmap(emisBlob);
    this.diffuseBitmap?.close();
    this.emissiveBitmap?.close();
    this.atlasMeta = metaRes;
    this.diffuseBitmap = nextDiff;
    this.emissiveBitmap = nextEmis;
    this.initGL();
    return metaRes;
  }

  public getAtlasMeta(): AtlasMeta | null {
    return this.atlasMeta;
  }

  private initGL(): void {
    this.resetGLHandles();
    const gl = this.glCanvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    });
    if (!gl) {
      throw new Error("WebGL2 is required for nethack-web.");
    }
    if (gl.isContextLost()) {
      this.gl = null;
      return;
    }
    this.gl = gl;

    this.tileProg = linkProgram(gl, TILE_VERT, TILE_FRAG);
    this.postProg = linkProgram(gl, POST_VERT, POST_FRAG);

    // Quad geometry + instanced attribute VAO
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);

    this.quadVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]),
      gl.STATIC_DRAW
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    this.instVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instVbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.instData.byteLength, gl.DYNAMIC_DRAW);

    const stride = FLOATS_PER_INST * 4;
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, stride, 0);
    gl.vertexAttribDivisor(1, 1);

    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 16);
    gl.vertexAttribDivisor(2, 1);

    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 2, gl.FLOAT, false, stride, 32);
    gl.vertexAttribDivisor(3, 1);

    gl.bindVertexArray(null);
    this.postVao = gl.createVertexArray();

    if (this.diffuseBitmap && this.emissiveBitmap) {
      this.diffTex = this.uploadTexture(gl, this.diffuseBitmap);
      this.emisTex = this.uploadTexture(gl, this.emissiveBitmap);
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.dirty = true;
  }

  private uploadTexture(gl: WebGL2RenderingContext, bmp: ImageBitmap): WebGLTexture {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
    return tex;
  }

  private ensureFbo(gl: WebGL2RenderingContext, w: number, h: number): void {
    if (this.fbo && this.fboW === w && this.fboH === h) return;
    if (this.fbo) gl.deleteFramebuffer(this.fbo);
    if (this.fboSceneTex) gl.deleteTexture(this.fboSceneTex);
    if (this.fboEmisTex) gl.deleteTexture(this.fboEmisTex);

    const makeTarget = () => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };

    this.fboSceneTex = makeTarget();
    this.fboEmisTex = makeTarget();
    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fboSceneTex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.fboEmisTex, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.fboW = w;
    this.fboH = h;
  }

  public screenToTile(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.glCanvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const tilePx = (this.atlasMeta?.tileSize || 24) * this.zoom;
    const viewW = rect.width / tilePx;
    const viewH = rect.height / tilePx;
    const camLeft = this.camX - viewW / 2 + 0.5;
    const camTop = this.camY - viewH / 2 + 0.5;
    return {
      x: Math.floor(camLeft + px / tilePx),
      y: Math.floor(camTop + py / tilePx),
    };
  }

  public tileToScreen(wx: number, wy: number): { x: number; y: number; tilePx: number } {
    const rect = this.glCanvas.getBoundingClientRect();
    const tilePx = (this.atlasMeta?.tileSize || 24) * this.zoom;
    const viewW = rect.width / tilePx;
    const viewH = rect.height / tilePx;
    const camLeft = this.camX - viewW / 2 + 0.5;
    const camTop = this.camY - viewH / 2 + 0.5;
    return {
      x: rect.left + (wx - camLeft + 0.5) * tilePx,
      y: rect.top + (wy - camTop + 0.5) * tilePx,
      tilePx,
    };
  }

  public markDirty(): void {
    this.dirty = true;
  }

  public isCameraPanned(): boolean {
    return Math.hypot(this.panX, this.panY) > 0.35;
  }

  public getPanOffset(): { panX: number; panY: number } {
    return { panX: this.panX, panY: this.panY };
  }

  public stopPanMomentum(): void {
    this.panVelX = 0;
    this.panVelY = 0;
    this.lastMomentumAt = 0;
  }

  public setPanVelocity(vxTilesPerSec: number, vyTilesPerSec: number, nowMs = performance.now()): void {
    if (!Number.isFinite(vxTilesPerSec) || !Number.isFinite(vyTilesPerSec)) {
      this.stopPanMomentum();
      return;
    }
    const maxSpeed = 38;
    const mag = Math.hypot(vxTilesPerSec, vyTilesPerSec);
    if (mag > maxSpeed) {
      const s = maxSpeed / mag;
      this.panVelX = vxTilesPerSec * s;
      this.panVelY = vyTilesPerSec * s;
    } else {
      this.panVelX = vxTilesPerSec;
      this.panVelY = vyTilesPerSec;
    }
    this.lastMomentumAt = nowMs;
    this.dirty = true;
  }

  public recenterCamera(): void {
    this.panX = 0;
    this.panY = 0;
    this.stopPanMomentum();
    this.dirty = true;
  }

  public panByPixels(
    dxPx: number,
    dyPx: number,
    cells: ReadonlyArray<MapCell>,
    heroX: number,
    heroY: number
  ): void {
    if (!Number.isFinite(dxPx) || !Number.isFinite(dyPx)) return;
    const tilePx = (this.atlasMeta?.tileSize || 24) * this.zoom;
    if (tilePx <= 0) return;
    this.stopPanMomentum();
    const clamped = clampCameraPanOffset(
      cells,
      heroX,
      heroY,
      this.panX - dxPx / tilePx,
      this.panY - dyPx / tilePx
    );
    this.panX = clamped.panX;
    this.panY = clamped.panY;
    this.camX = heroX + this.panX;
    this.camY = heroY + this.panY;
    this.dirty = true;
  }

  public setZoomAtPoint(
    nextZoom: number,
    clientX: number,
    clientY: number,
    cells: ReadonlyArray<MapCell>,
    heroX: number,
    heroY: number
  ): boolean {
    if (!Number.isFinite(nextZoom) || !Number.isFinite(clientX) || !Number.isFinite(clientY)) {
      return false;
    }
    const clampedZoom = Math.max(1, Math.min(4, Math.round(nextZoom)));
    if (clampedZoom === this.zoom) return false;
    const prevZoom = this.zoom;
    const rect = this.glCanvas.getBoundingClientRect();
    const anchorOffsetX = clientX - (rect.left + rect.width / 2);
    const anchorOffsetY = clientY - (rect.top + rect.height / 2);
    const tileSize = this.atlasMeta?.tileSize || 24;
    const anchored = computeAnchoredZoomPan(
      this.panX,
      this.panY,
      prevZoom,
      clampedZoom,
      anchorOffsetX,
      anchorOffsetY,
      tileSize
    );
    const clamped = clampCameraPanOffset(cells, heroX, heroY, anchored.panX, anchored.panY);
    this.zoom = clampedZoom;
    this.panX = clamped.panX;
    this.panY = clamped.panY;
    this.camX = heroX + this.panX;
    this.camY = heroY + this.panY;
    this.stopPanMomentum();
    this.dirty = true;
    return true;
  }

  public addCallout(c: FloatingCallout): void {
    if (c.text === "MISS!") {
      const rx = Math.round(c.x);
      const ry = Math.round(c.y);
      const existing = this.callouts.find(
        (prev) =>
          prev.text === "MISS!" &&
          Math.round(prev.x) === rx &&
          Math.round(prev.y) === ry &&
          c.bornAt - prev.bornAt < 450
      );
      if (existing) {
        existing.bornAt = c.bornAt;
        return;
      }
    }
    this.callouts.push(c);
    if (this.callouts.length > 16) this.callouts.shift();
  }

  public addZapEffect(fx: ZapEffectEvent, nowMs = performance.now()): void {
    const delayMs = Math.min(220, fx.seq * 20);
    this.zapEffects.push({
      x: fx.x,
      y: fx.y,
      color: fx.color,
      kind: fx.kind,
      startAt: nowMs + delayMs,
      durationMs: fx.kind === "explosion" ? 460 : fx.kind === "projectile" ? 260 : 380,
    });
    if (this.zapEffects.length > 96) this.zapEffects.shift();
    this.dirty = true;
  }

  public triggerHeroLunge(dx: number, dy: number): void {
    this.lungeDx = Math.max(-1, Math.min(1, dx));
    this.lungeDy = Math.max(-1, Math.min(1, dy));
    this.lungeStartAt = performance.now();
    this.dirty = true;
  }

  public triggerHitFlash(x: number, y: number): void {
    this.hitFlashes.push({ x, y, bornAt: performance.now(), durationMs: 140 });
    if (this.hitFlashes.length > 16) this.hitFlashes.shift();
    this.dirty = true;
  }

  public triggerShake(intensityTiles = 0.16, durationMs = 170, nowMs = performance.now()): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensityTiles);
    this.shakeEndAt = Math.max(this.shakeEndAt, nowMs + durationMs);
    this.dirty = true;
  }

  public triggerSearchPulse(x: number, y: number): void {
    this.searchPulses.push({ x, y, bornAt: performance.now(), durationMs: 420 });
    if (this.searchPulses.length > 6) this.searchPulses.shift();
    this.dirty = true;
  }

  public saveAndClearForExport(): () => void {
    const snap = {
      camX: this.camX,
      camY: this.camY,
      panX: this.panX,
      panY: this.panY,
      panVelX: this.panVelX,
      panVelY: this.panVelY,
      lastMomentumAt: this.lastMomentumAt,
      hoverTile: this.hoverTile,
      activePath: this.activePath,
      hoverPath: this.hoverPath,
      aimRay: this.aimRay,
      callouts: this.callouts.slice(),
      particles: this.particles.slice(),
      zapEffects: this.zapEffects.slice(),
      hitFlashes: this.hitFlashes.slice(),
      searchPulses: this.searchPulses.slice(),
      lungeDx: this.lungeDx,
      lungeDy: this.lungeDy,
      lungeStartAt: this.lungeStartAt,
      shakeIntensity: this.shakeIntensity,
      shakeEndAt: this.shakeEndAt,
      lastRenderSig: this.lastRenderSig,
      lastRenderAt: this.lastRenderAt,
    };
    this.panX = 0;
    this.panY = 0;
    this.stopPanMomentum();
    this.hoverTile = null;
    this.activePath = [];
    this.hoverPath = [];
    this.aimRay = null;
    this.callouts.length = 0;
    this.particles.length = 0;
    this.zapEffects.length = 0;
    this.hitFlashes.length = 0;
    this.searchPulses.length = 0;
    this.lungeDx = 0;
    this.lungeDy = 0;
    this.lungeStartAt = 0;
    this.shakeIntensity = 0;
    this.shakeEndAt = 0;
    this.lastRenderSig = "";
    this.dirty = true;

    return () => {
      this.camX = snap.camX;
      this.camY = snap.camY;
      this.panX = snap.panX;
      this.panY = snap.panY;
      this.panVelX = snap.panVelX;
      this.panVelY = snap.panVelY;
      this.lastMomentumAt = snap.lastMomentumAt;
      this.hoverTile = snap.hoverTile;
      this.activePath = snap.activePath;
      this.hoverPath = snap.hoverPath;
      this.aimRay = snap.aimRay;
      this.callouts.splice(0, this.callouts.length, ...snap.callouts);
      this.particles.splice(0, this.particles.length, ...snap.particles);
      this.zapEffects.splice(0, this.zapEffects.length, ...snap.zapEffects);
      this.hitFlashes.splice(0, this.hitFlashes.length, ...snap.hitFlashes);
      this.searchPulses.splice(0, this.searchPulses.length, ...snap.searchPulses);
      this.lungeDx = snap.lungeDx;
      this.lungeDy = snap.lungeDy;
      this.lungeStartAt = snap.lungeStartAt;
      this.shakeIntensity = snap.shakeIntensity;
      this.shakeEndAt = snap.shakeEndAt;
      this.lastRenderSig = "";
      this.lastRenderAt = 0;
      this.dirty = true;
    };
  }

  public spawnBurst(wx: number, wy: number, color: string, count = 8): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 0.8 + Math.random() * 1.8;
      this.particles.push({
        x: wx + 0.5,
        y: wy + 0.5,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.5,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
        color,
      });
    }
  }

  public render(session: NetHackBrowserSession, nowMs: number, force = false): boolean {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.glCanvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    const resized = this.glCanvas.width !== w || this.glCanvas.height !== h;
    if (resized) {
      this.glCanvas.width = w;
      this.glCanvas.height = h;
      this.hudCanvas.width = w;
      this.hudCanvas.height = h;
    }

    // Advance drag-to-pan momentum deceleration when coasting
    let momentumMoving = false;
    if (Math.hypot(this.panVelX, this.panVelY) > 0.08) {
      const dtSec = this.lastMomentumAt > 0 ? Math.max(0.001, (nowMs - this.lastMomentumAt) / 1000) : 0.016;
      this.lastMomentumAt = nowMs;
      const step = stepPanMomentum(this.panVelX, this.panVelY, dtSec);
      const prevPanX = this.panX;
      const prevPanY = this.panY;
      const clamped = clampCameraPanOffset(
        session.cells,
        session.heroX,
        session.heroY,
        this.panX + step.dxTiles,
        this.panY + step.dyTiles
      );
      this.panX = clamped.panX;
      this.panY = clamped.panY;
      this.camX = session.heroX + this.panX;
      this.camY = session.heroY + this.panY;
      this.panVelX = Math.abs(clamped.panX - (prevPanX + step.dxTiles)) > 1e-4 ? 0 : step.nextVelX;
      this.panVelY = Math.abs(clamped.panY - (prevPanY + step.dyTiles)) > 1e-4 ? 0 : step.nextVelY;
      momentumMoving = step.moving && Math.hypot(this.panVelX, this.panVelY) > 0.08;
      if (!momentumMoving) {
        this.stopPanMomentum();
      }
      this.onCameraPanChanged?.();
    }

    // Smooth camera follow toward hero + free-look pan offset, snapping on level transitions or teleports
    const targetCamX = session.heroX + this.panX;
    const targetCamY = session.heroY + this.panY;
    const camDist = Math.hypot(targetCamX - this.camX, targetCamY - this.camY);
    const cameraMoving = momentumMoving || camDist > 0.004;
    if (camDist > 6) {
      this.camX = targetCamX;
      this.camY = targetCamY;
    } else if (cameraMoving) {
      this.camX += (targetCamX - this.camX) * 0.18;
      this.camY += (targetCamY - this.camY) * 0.18;
    } else {
      this.camX = targetCamX;
      this.camY = targetCamY;
    }

    const hasActiveAnim =
      cameraMoving ||
      this.particles.length > 0 ||
      this.callouts.length > 0 ||
      this.zapEffects.length > 0 ||
      this.hitFlashes.length > 0 ||
      this.searchPulses.length > 0 ||
      this.shakeIntensity > 0 ||
      nowMs < this.shakeEndAt ||
      (nowMs >= session.heroStepAt && nowMs - session.heroStepAt < 100) ||
      nowMs - this.lungeStartAt < 180;

    const hoverSig = this.hoverTile ? `${this.hoverTile.x},${this.hoverTile.y}` : "";
    const hpLast = this.hoverPath.length > 0 ? this.hoverPath[this.hoverPath.length - 1] : null;
    const apLast = this.activePath.length > 0 ? this.activePath[this.activePath.length - 1] : null;
    const raySig = this.aimRay
      ? `${this.aimRay.originX},${this.aimRay.originY}:${this.aimRay.points.length}:${this.aimRay.selfHitWarning ? 1 : 0}:${this.aimRay.points[this.aimRay.points.length - 1]?.x ?? ""},${this.aimRay.points[this.aimRay.points.length - 1]?.y ?? ""}`
      : "";
    const sig = `${session.renderRev}|${session.levelEpoch}|${session.heroX},${session.heroY}|${this.mode}|${this.zoom}|${this.panX.toFixed(2)},${this.panY.toFixed(2)}|${w}x${h}|${hoverSig}|${this.hoverPath.length}:${hpLast?.x ?? ""},${hpLast?.y ?? ""}|${this.activePath.length}:${apLast?.x ?? ""},${apLast?.y ?? ""}|${raySig}`;
    const stateChanged = force || resized || this.dirty || sig !== this.lastRenderSig;

    if (!stateChanged && !hasActiveAnim) {
      // Idle-aware rendering: save mobile battery when static (throttle CRT ambient torch flicker to ~12 FPS)
      if (this.mode !== "crt" || nowMs - this.lastRenderAt < 83) {
        return false;
      }
    }
    this.dirty = false;
    this.lastRenderSig = sig;
    this.lastRenderAt = nowMs;

    const tileSize = this.atlasMeta?.tileSize || 24;
    const tilePx = tileSize * this.zoom * dpr;
    const viewTilesX = w / tilePx;
    const viewTilesY = h / tilePx;
    let shakeOffX = 0;
    let shakeOffY = 0;
    if (nowMs < this.shakeEndAt) {
      const rem = Math.min(1, (this.shakeEndAt - nowMs) / 180);
      const amp = this.shakeIntensity * rem;
      shakeOffX = (Math.sin(nowMs * 0.085) * 0.7 + Math.cos(nowMs * 0.13) * 0.3) * amp;
      shakeOffY = (Math.cos(nowMs * 0.095) * 0.7 - Math.sin(nowMs * 0.12) * 0.3) * amp;
    } else {
      this.shakeIntensity = 0;
    }
    const camLeft = this.camX - viewTilesX / 2 + 0.5 + shakeOffX;
    const camTop = this.camY - viewTilesY / 2 + 0.5 + shakeOffY;

    if (this.mode === "ascii" || !this.gl || !this.atlasMeta) {
      this.renderAscii(session, w, h, tilePx, camLeft, camTop, nowMs);
      return true;
    }

    const gl = this.gl;
    const meta = this.atlasMeta;
    this.ensureFbo(gl, w, h);

    // Smooth 85 ms hero movement interpolation + 125 ms directional melee lunge!
    const stepT = Math.max(0, Math.min(1, (nowMs - session.heroStepAt) / 85));
    const ease = 1 - Math.pow(1 - stepT, 3);
    const lungeElapsed = nowMs - this.lungeStartAt;
    const lungeAmt = lungeElapsed >= 0 && lungeElapsed < 125 ? Math.sin((lungeElapsed / 125) * Math.PI) * 0.28 : 0;
    const interpHeroX = session.prevHeroX + (session.heroX - session.prevHeroX) * ease + this.lungeDx * lungeAmt;
    const interpHeroY = session.prevHeroY + (session.heroY - session.prevHeroY) * ease + this.lungeDy * lungeAmt;

    let count = 0;
    const pushRawRect = (
      wx: number,
      wy: number,
      ax: number,
      ay: number,
      mgFlags: number,
      alpha: number,
      anim: number,
      layer: number
    ) => {
      if (count >= MAX_INSTANCES) return;
      const base = count * FLOATS_PER_INST;
      this.instData[base + 0] = wx;
      this.instData[base + 1] = wy;
      this.instData[base + 2] = ax / meta.atlasWidth;
      this.instData[base + 3] = ay / meta.atlasHeight;
      this.instData[base + 4] = (ax + meta.tileSize) / meta.atlasWidth;
      this.instData[base + 5] = (ay + meta.tileSize) / meta.atlasHeight;
      this.instData[base + 6] = mgFlags;
      this.instData[base + 7] = alpha;
      this.instData[base + 8] = anim;
      this.instData[base + 9] = layer;
      count++;
    };

    const pushTile = (
      wx: number,
      wy: number,
      tileId: number,
      mgFlags: number,
      alpha: number,
      anim: number,
      layer: number
    ) => {
      if (count >= MAX_INSTANCES || tileId >= meta.tileCount) return;
      const t = meta.tiles[tileId];
      if (!t) return;
      pushRawRect(wx, wy, t.x, t.y, mgFlags, alpha, anim, layer);
    };

    const tileHash = (x: number, y: number): number => {
      let h = (x * 374761393 + y * 668265263 + session.levelEpoch * 1442695041) | 0;
      h = ((h ^ (h >>> 13)) * 1274126177) | 0;
      return (h ^ (h >>> 16)) >>> 0;
    };

    const floorVariants = meta.variants?.floors;
    const wallVariants = meta.variants?.walls;
    const wallTorchRect = meta.variants?.wallTorch;

    const pushFloorOrTile = (
      wx: number,
      wy: number,
      cellX: number,
      cellY: number,
      tileId: number,
      mgFlags: number,
      alpha: number,
      anim: number,
      layer: number
    ) => {
      const t = meta.tiles[tileId];
      if (t && floorVariants && floorVariants.length >= 4 && t.name.toLowerCase() === "floor of a room") {
        const roll = tileHash(cellX, cellY) % 100;
        const vIdx = roll < 46 ? 0 : roll < 66 ? 1 : roll < 84 ? 2 : 3;
        const vr = floorVariants[vIdx];
        pushRawRect(wx, wy, vr.x, vr.y, mgFlags, alpha, anim, layer);
        return;
      }
      pushTile(wx, wy, tileId, mgFlags, alpha, anim, layer);
    };

    const isRoomFloorCell = (x: number, y: number): boolean => {
      const c = session.getCell(x, y);
      if (!c || !c.seen) return false;
      const fgNm = c.fgTile !== WEB_TILE_NONE ? (meta.tiles[c.fgTile]?.name.toLowerCase() || "") : "";
      const bgNm = c.bgTile !== WEB_TILE_NONE ? (meta.tiles[c.bgTile]?.name.toLowerCase() || "") : "";
      return (
        fgNm === "floor of a room" ||
        bgNm === "floor of a room" ||
        fgNm.includes("fountain") ||
        fgNm.includes("altar") ||
        fgNm.includes("staircase") ||
        (c.fgTile !== WEB_TILE_NONE && c.fgTile < 1272)
      );
    };

    const candidateLights: Array<{
      x: number;
      y: number;
      r: number;
      g: number;
      b: number;
      rad: number;
      flicker: boolean;
      dist: number;
    }> = [];

    // Hero warm amber lantern always light #0
    candidateLights.push({
      x: interpHeroX + 0.5,
      y: interpHeroY + 0.5,
      r: 1.0,
      g: 0.72,
      b: 0.32,
      rad: 5.5,
      flicker: true,
      dist: 0,
    });

    const decalPetId = meta.decalOffset + 1;
    const decalPileId = meta.decalOffset + 2;

    const isWallCell = (x: number, y: number): boolean => {
      const c = session.getCell(x, y);
      if (!c || !c.seen || c.fgTile === WEB_TILE_NONE) return false;
      const nm = meta.tiles[c.fgTile]?.name.toLowerCase() || "";
      return nm.includes("walls ") || nm === "closed door" || nm.includes("closed door");
    };

    const computeFloorAo = (x: number, y: number, tileId: number): number => {
      const nm = meta.tiles[tileId]?.name.toLowerCase() || "";
      if (!nm.includes("floor") && !nm.includes("corridor") && !nm.includes("engraving") && !nm.includes("open door")) {
        return 0;
      }
      let bits = 0;
      if (isWallCell(x, y - 1)) bits |= 1024;
      if (isWallCell(x - 1, y)) bits |= 2048;
      if (isWallCell(x + 1, y)) bits |= 4096;
      return bits;
    };

    const defaultFloorTile = meta.tiles.find((t) => t.name.toLowerCase() === "floor of a room")?.id ?? 1291;
    const lavaTileId = meta.tiles.find((t) => t.name.toLowerCase() === "molten lava")?.id ?? WEB_TILE_NONE;
    const waterTileId = meta.tiles.find((t) => t.name.toLowerCase() === "water")?.id ?? WEB_TILE_NONE;
    const iceTileId = meta.tiles.find((t) => t.name.toLowerCase() === "ice")?.id ?? WEB_TILE_NONE;
    const heroTerrainTyp = session.heroTelem?.terrainTyp;

    // Pass A: Background terrain tiles first (with 2.5D wall-cast AO!)
    // Always supply a flagstone floor beneath foreground monsters/objects when bgTile is empty/stone/unexplored
    // so sprites never float inside solid black square holes — and force real lava/water/ice beneath a levitating hero!
    for (const cell of session.cells) {
      if (!cell.seen) continue;
      let bgId = cell.bgTile;
      const isHeroCell = (cell.mgFlags & MG_FLAGS.HERO) !== 0;
      const isStatue = (cell.mgFlags & MG_FLAGS.STATUE) !== 0;
      const displayFg = resolveDisplayTileId(cell.fgTile, cell.mgFlags, meta.decalOffset);
      const isFgSprite = displayFg !== WEB_TILE_NONE && (displayFg < 1272 || isStatue);
      if (isHeroCell && heroTerrainTyp !== undefined) {
        if (
          (heroTerrainTyp === TERRAIN_TYP.LAVAPOOL || heroTerrainTyp === TERRAIN_TYP.LAVAWALL) &&
          lavaTileId !== WEB_TILE_NONE
        ) {
          bgId = lavaTileId;
        } else if (
          (heroTerrainTyp === TERRAIN_TYP.POOL ||
            heroTerrainTyp === TERRAIN_TYP.MOAT ||
            heroTerrainTyp === TERRAIN_TYP.WATER) &&
          waterTileId !== WEB_TILE_NONE
        ) {
          bgId = waterTileId;
        } else if (heroTerrainTyp === TERRAIN_TYP.ICE && iceTileId !== WEB_TILE_NONE) {
          bgId = iceTileId;
        }
      }
      if (isFgSprite) {
        const bgNm = bgId !== WEB_TILE_NONE ? (meta.tiles[bgId]?.name.toLowerCase() || "") : "";
        if (bgId === WEB_TILE_NONE || bgNm === "stone" || bgNm === "unexplored" || bgNm === "nothing") {
          bgId = defaultFloorTile;
        }
      }
      if (bgId !== WEB_TILE_NONE && bgId !== displayFg) {
        const bgMeta = meta.tiles[bgId];
        const isLiquid = bgMeta && /lava|water|pool|fountain/.test(bgMeta.name.toLowerCase());
        const aoBits = computeFloorAo(cell.x, cell.y, bgId);
        pushFloorOrTile(cell.x, cell.y, cell.x, cell.y, bgId, aoBits, 1.0, isLiquid ? 2 : 0, 0);
      }
    }

    // Pass B: Foreground tiles + deterministic wall torches/grates/cracks + decals + dynamic lights
    for (const cell of session.cells) {
      if (!cell.seen || cell.fgTile === WEB_TILE_NONE) continue;
      const isHero = (cell.mgFlags & MG_FLAGS.HERO) !== 0;
      const isPet = (cell.mgFlags & MG_FLAGS.PET) !== 0;
      const isPile = (cell.mgFlags & MG_FLAGS.OBJPILE) !== 0;
      const isStatue = (cell.mgFlags & MG_FLAGS.STATUE) !== 0;
      const displayFg = resolveDisplayTileId(cell.fgTile, cell.mgFlags, meta.decalOffset);
      const tMeta = meta.tiles[displayFg];
      const tNameLow = tMeta?.name.toLowerCase() || "";
      const isLiquid = !isStatue && /lava|water|pool|fountain/.test(tNameLow);
      const isPureFloor =
        !isStatue && (cell.bgTile === WEB_TILE_NONE || cell.bgTile === displayFg);
      const aoBits = isPureFloor ? computeFloorAo(cell.x, cell.y, displayFg) : 0;

      const wx = isHero ? interpHeroX : cell.x;
      const wy = isHero ? interpHeroY : cell.y;
      const anim = isHero || isPet ? 1 : isLiquid ? 2 : 0;

      // North-facing room walls: mix in flickering amber wall torches, iron grates, and cracked stone!
      let drewWallVariant = false;
      if (
        !isHero &&
        !isPet &&
        !isStatue &&
        tNameLow.endsWith("walls horizontal") &&
        isRoomFloorCell(cell.x, cell.y + 1)
      ) {
        const h = tileHash(cell.x, cell.y);
        const flankingWalls = isWallCell(cell.x - 1, cell.y) && isWallCell(cell.x + 1, cell.y);
        if (wallTorchRect && flankingWalls && (cell.x % 4 === 1)) {
          pushRawRect(wx, wy, wallTorchRect.x, wallTorchRect.y, cell.mgFlags, 1.0, 0, 1);
          drewWallVariant = true;
          const dist = Math.hypot(cell.x - session.heroX, cell.y - session.heroY);
          if (dist < 16) {
            candidateLights.push({
              x: cell.x + 0.5,
              y: cell.y + 0.9,
              r: 1.0,
              g: 0.66,
              b: 0.24,
              rad: 5.2,
              flicker: true,
              dist,
            });
          }
        } else if (wallVariants && wallVariants.length >= 3) {
          if (flankingWalls && (cell.x % 4 === 3) && (h % 100) < 62) {
            pushRawRect(wx, wy, wallVariants[2].x, wallVariants[2].y, cell.mgFlags, 1.0, 0, 1);
            drewWallVariant = true;
          } else if ((h % 100) < 36) {
            pushRawRect(wx, wy, wallVariants[1].x, wallVariants[1].y, cell.mgFlags, 1.0, 0, 1);
            drewWallVariant = true;
          }
        }
      }

      if (!drewWallVariant) {
        pushFloorOrTile(wx, wy, cell.x, cell.y, displayFg, cell.mgFlags | aoBits, 1.0, anim, aoBits ? 0 : 1);
      }

      if (isPet) {
        pushTile(wx, wy, decalPetId, 0, 0.95, 1, 2);
      }
      if (isPile) {
        pushTile(wx, wy, decalPileId, 0, 0.9, 0, 2);
      }

      if (tMeta?.light && !isStatue) {
        const dx = cell.x - session.heroX;
        const dy = cell.y - session.heroY;
        const dist = Math.hypot(dx, dy);
        if (dist < 18) {
          const [r, g, b] = hexToRgb01(tMeta.light.color);
          candidateLights.push({
            x: cell.x + 0.5,
            y: cell.y + 0.5,
            r,
            g,
            b,
            rad: tMeta.light.radius,
            flicker: tMeta.light.flicker,
            dist,
          });
        }
      }
    }

    // Cap active lights to nearest MAX_LIGHTS = 24
    candidateLights.sort((a, b) => a.dist - b.dist);
    const lightCount = Math.min(MAX_LIGHTS, candidateLights.length);
    for (let i = 0; i < lightCount; i++) {
      const L = candidateLights[i];
      this.lightPosRad[i * 4 + 0] = L.x;
      this.lightPosRad[i * 4 + 1] = L.y;
      this.lightPosRad[i * 4 + 2] = L.rad;
      this.lightPosRad[i * 4 + 3] = L.flicker ? 1 : 0;
      this.lightCol[i * 4 + 0] = L.r;
      this.lightCol[i * 4 + 1] = L.g;
      this.lightCol[i * 4 + 2] = L.b;
      this.lightCol[i * 4 + 3] = i === 0 ? 0.55 : 0.72;
    }

    // Render Pass 1 + 2 into dual-attachment FBO (scene + emissive)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0.031, 0.039, 0.059, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (count > 0 && this.tileProg && this.vao && this.instVbo && this.diffTex && this.emisTex) {
      gl.useProgram(this.tileProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.diffTex);
      gl.uniform1i(gl.getUniformLocation(this.tileProg, "uDiffuse"), 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.emisTex);
      gl.uniform1i(gl.getUniformLocation(this.tileProg, "uEmissive"), 1);

      gl.uniform2f(gl.getUniformLocation(this.tileProg, "uCamOrigin"), camLeft, camTop);
      gl.uniform2f(gl.getUniformLocation(this.tileProg, "uViewTiles"), viewTilesX, viewTilesY);
      gl.uniform1f(gl.getUniformLocation(this.tileProg, "uTime"), nowMs * 0.001);
      gl.uniform2f(
        gl.getUniformLocation(this.tileProg, "uHeroPos"),
        interpHeroX + 0.5,
        interpHeroY + 0.5
      );
      gl.uniform1i(gl.getUniformLocation(this.tileProg, "uLightCount"), lightCount);
      gl.uniform4fv(gl.getUniformLocation(this.tileProg, "uLightPosRad"), this.lightPosRad);
      gl.uniform4fv(gl.getUniformLocation(this.tileProg, "uLightCol"), this.lightCol);

      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.instData.subarray(0, count * FLOATS_PER_INST));
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
      gl.bindVertexArray(null);
    }

    // Pass 4: Post-process bloom + optional CRT to default framebuffer
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    if (this.postProg && this.postVao && this.fboSceneTex && this.fboEmisTex) {
      gl.useProgram(this.postProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.fboSceneTex);
      gl.uniform1i(gl.getUniformLocation(this.postProg, "uScene"), 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.fboEmisTex);
      gl.uniform1i(gl.getUniformLocation(this.postProg, "uEmissive"), 1);

      gl.uniform2f(gl.getUniformLocation(this.postProg, "uResolution"), w, h);
      gl.uniform1i(gl.getUniformLocation(this.postProg, "uCrtEnabled"), this.mode === "crt" ? 1 : 0);
      gl.uniform1f(gl.getUniformLocation(this.postProg, "uTime"), nowMs * 0.001);

      gl.bindVertexArray(this.postVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    }

    this.renderOverlay(session, w, h, tilePx, camLeft, camTop, nowMs, true, interpHeroX, interpHeroY);
    return true;
  }

  private renderAscii(
    session: NetHackBrowserSession,
    w: number,
    h: number,
    tilePx: number,
    camLeft: number,
    camTop: number,
    nowMs: number
  ): void {
    const ctx = this.hudCtx;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#080a0f";
    ctx.fillRect(0, 0, w, h);
    ctx.font = `bold ${Math.floor(tilePx * 0.8)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (const cell of session.cells) {
      if (!cell.seen) continue;
      const sx = (cell.x - camLeft + 0.5) * tilePx;
      const sy = (cell.y - camTop + 0.5) * tilePx;
      if (sx < -tilePx || sx > w + tilePx || sy < -tilePx || sy > h + tilePx) continue;
      const ch = cell.ttyChar >= 32 && cell.ttyChar < 127 ? String.fromCharCode(cell.ttyChar) : " ";
      ctx.fillStyle = NH_COLORS[cell.color & 15] || "#b8c2ce";
      if ((cell.mgFlags & MG_FLAGS.PET) !== 0) {
        ctx.fillStyle = "#4cd964";
      }
      ctx.fillText(ch, sx, sy);
    }
    this.renderOverlay(session, w, h, tilePx, camLeft, camTop, nowMs, false, session.heroX, session.heroY);
  }

  private renderOverlay(
    session: NetHackBrowserSession,
    w: number,
    h: number,
    tilePx: number,
    camLeft: number,
    camTop: number,
    nowMs: number,
    clear = true,
    heroDrawX = session.heroX,
    heroDrawY = session.heroY
  ): void {
    const ctx = this.hudCtx;
    if (clear) ctx.clearRect(0, 0, w, h);

    // Subtle atmospheric torchlight dust motes drifting lazily around the Hero
    if (session.running && this.mode !== "ascii") {
      // Highlight known floor traps whose sprite is hidden underneath dropped items/monsters
      const atlasMeta = this.getAtlasMeta();
      if (atlasMeta) {
        const pulse = 0.55 + 0.3 * Math.sin(nowMs * 0.006);
        const corner = Math.max(4, Math.floor(tilePx * 0.22));
        const pad = Math.max(1, Math.floor(tilePx * 0.05));
        ctx.save();
        ctx.strokeStyle = `rgba(255, 168, 56, ${pulse.toFixed(2)})`;
        ctx.lineWidth = Math.max(1.5, tilePx * 0.055);
        for (const c of session.cells) {
          if (!isMaskedTrapCell(c, atlasMeta)) continue;
          const tx = (c.x - camLeft) * tilePx;
          const ty = (c.y - camTop) * tilePx;
          if (tx + tilePx < 0 || tx > w || ty + tilePx < 0 || ty > h) continue;
          const x0 = tx + pad;
          const y0 = ty + pad;
          const x1 = tx + tilePx - pad;
          const y1 = ty + tilePx - pad;
          ctx.beginPath();
          ctx.moveTo(x0, y0 + corner); ctx.lineTo(x0, y0); ctx.lineTo(x0 + corner, y0);
          ctx.moveTo(x1 - corner, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + corner);
          ctx.moveTo(x0, y1 - corner); ctx.lineTo(x0, y1); ctx.lineTo(x0 + corner, y1);
          ctx.moveTo(x1 - corner, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - corner);
          ctx.stroke();
        }
        ctx.restore();
      }
      const tSec = nowMs * 0.001;
      for (let m = 0; m < 14; m++) {
        const angle = m * 2.39996 + tSec * (0.14 + (m % 3) * 0.04);
        const rad = 1.1 + ((m * 1.37 + tSec * 0.22) % 4.6);
        const mx = heroDrawX + 0.5 + Math.cos(angle) * rad;
        const my = heroDrawY + 0.5 + Math.sin(angle) * rad * 0.72 - ((tSec * 0.18 + m * 0.31) % 1.4);
        const sx = (mx - camLeft) * tilePx;
        const sy = (my - camTop) * tilePx;
        if (sx < 0 || sx > w || sy < 0 || sy > h) continue;
        const alpha = 0.12 + 0.18 * (0.5 + 0.5 * Math.sin(tSec * 2.1 + m * 1.9));
        ctx.fillStyle = m % 4 === 0 ? `rgba(148, 244, 255, ${alpha.toFixed(2)})` : `rgba(255, 210, 128, ${alpha.toFixed(2)})`;
        const sz = Math.max(2, Math.floor(tilePx * 0.055));
        ctx.fillRect(Math.floor(sx), Math.floor(sy), sz, sz);
      }
    }

    // Live floating HP + Pw (Energy) + Hunger/Condition bars directly above the Hero!
    if (session.running && session.heroTelem) {
      const [hp, hpMax] = session.getHP();
      const [pw, pwMax] = session.getPw();
      const hsx = (heroDrawX - camLeft) * tilePx;
      const hsy = (heroDrawY - camTop) * tilePx;

      // When Hero is invisible, blind, hidden, or engulfed (no MG_FLAGS.HERO sprite rendered),
      // draw a subtle shimmering cyan phantom ring so the player always sees their exact tile!
      const heroCell = session.getCell(session.heroX, session.heroY);
      const heroSpriteVisible = Boolean(heroCell && (heroCell.mgFlags & MG_FLAGS.HERO) !== 0);
      if (!heroSpriteVisible) {
        const pulse = 0.48 + 0.24 * Math.sin(nowMs * 0.007);
        const cx = hsx + tilePx * 0.5;
        const cy = hsy + tilePx * 0.5;
        const rad = tilePx * 0.36;
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.fillStyle = "rgba(44, 232, 245, 0.18)";
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#78f4ff";
        ctx.lineWidth = Math.max(2, tilePx * 0.06);
        ctx.setLineDash([Math.max(3, tilePx * 0.12), Math.max(2, tilePx * 0.08)]);
        ctx.stroke();
        ctx.restore();
      }
      const barW = Math.max(26, Math.floor(tilePx * 0.92));
      const hpH = Math.max(5, Math.floor(tilePx * 0.14));
      const pwH = pwMax > 0 ? Math.max(3, Math.floor(tilePx * 0.08)) : 0;
      const totalH = hpH + (pwH > 0 ? pwH + 1 : 0);
      const bx = Math.floor(hsx + (tilePx - barW) / 2);
      const by = Math.floor(hsy - totalH - 4);
      const hpRatio = Math.max(0, Math.min(1, hp / Math.max(1, hpMax)));

      // Crisp dark frame around Hero HP + Pw bars
      ctx.fillStyle = "rgba(6, 8, 14, 0.94)";
      ctx.fillRect(bx - 1, by - 1, barW + 2, totalH + 2);

      // HP Track + Fill (pulses bright red when critically low)
      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      ctx.fillRect(bx, by, barW, hpH);
      const lowPulse = hpRatio <= 0.35 ? 0.72 + 0.28 * Math.sin(nowMs * 0.012) : 1.0;
      ctx.globalAlpha = lowPulse;
      ctx.fillStyle = hpRatio <= 0.35 ? "#ff2e4c" : hpRatio <= 0.65 ? "#ff9c42" : "#f24b62";
      ctx.fillRect(bx, by, Math.max(1, Math.round(barW * hpRatio)), hpH);
      ctx.globalAlpha = 1;

      // Slim cyan Pw / Energy bar directly underneath HP
      if (pwH > 0) {
        const pwRatio = Math.max(0, Math.min(1, pw / Math.max(1, pwMax)));
        const py = by + hpH + 1;
        ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
        ctx.fillRect(bx, py, barW, pwH);
        ctx.fillStyle = "#2ce8f5";
        ctx.fillRect(bx, py, Math.max(1, Math.round(barW * pwRatio)), pwH);
      }

      // Reserve hero overhead micro-tag strictly for life-threatening emergencies
      // (routine BLIND, CONF, STUN, and HUNGRY are shown cleanly in #status-panel pills
      // so text never collides with adjacent northern monster sprites).
      const heroTags: string[] = [];
      if ((session.condMask & 0x00100000) !== 0) heroTags.push("STONE!");
      if ((session.condMask & 0x00200000) !== 0) heroTags.push("STRANGLED");
      if ((session.condMask & 0x00002000) !== 0) heroTags.push("LAVA!");
      if ((session.condMask & 0x04000000) !== 0) heroTags.push("TRAPPED");
      if ((session.condMask & 0x00008000) !== 0) heroTags.push("PARALYZED");
      if ((session.condMask & 0x00000200) !== 0) heroTags.push("GRABBED");
      if ((session.condMask & 0x00000800) !== 0) heroTags.push("HELD");
      if ((session.condMask & 0x00020000) !== 0) heroTags.push("ASLEEP");
      if ((session.condMask & 0x00040000) !== 0) heroTags.push("SLIMED");
      if (session.heroTelem.uhs >= 4) heroTags.push("STARVING!");
      if (heroTags.length > 0) {
        const txt = heroTags.slice(0, 2).map((tg) => tCanvasHeroTag(tg)).join(" ");
        ctx.font = `800 ${Math.max(9, Math.floor(tilePx * 0.24))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillStyle = "#080a0f";
        ctx.fillText(txt, hsx + tilePx / 2 + 1, by - 2);
        const severe =
          session.heroTelem.uhs >= 3 ||
          (session.condMask & (0x00100000 | 0x00200000 | 0x00002000 | 0x04000000 | 0x00008000 | 0x00000080)) !== 0;
        ctx.fillStyle = severe ? "#ff6b7e" : "#ffbe55";
        ctx.fillText(txt, hsx + tilePx / 2, by - 3);
      }
    }

    // Live floating monster & pet HP bars + status tags directly from C struct telemetry
    const occupiedActors = new Set<string>();
    occupiedActors.add(`${session.heroX},${session.heroY}`);
    for (const m of session.monsters.values()) {
      if (isTelemetryMonsterRevealed(session.getCell(m.x, m.y))) {
        occupiedActors.add(`${m.x},${m.y}`);
      }
    }

    for (const mon of session.monsters.values()) {
      if (!isTelemetryMonsterRevealed(session.getCell(mon.x, mon.y))) continue;
      const sx = (mon.x - camLeft) * tilePx;
      const sy = (mon.y - camTop) * tilePx;
      if (sx < -tilePx || sx > w + tilePx || sy < -tilePx || sy > h + tilePx) continue;

      const isPet = (mon.flags & WEB_MON.TAME) !== 0;
      const isPeaceful = (mon.flags & WEB_MON.PEACEFUL) !== 0;
      const isHovered = this.hoverTile?.x === mon.x && this.hoverTile?.y === mon.y;
      const isWounded = mon.hpmax > 0 && mon.hp < mon.hpmax;
      const dist = Math.max(Math.abs(mon.x - session.heroX), Math.abs(mon.y - session.heroY));

      if (isWounded || isHovered || isPet || dist <= 2) {
        const barW = Math.max(22, Math.floor(tilePx * 0.84));
        const barH = Math.max(4, Math.floor(tilePx * 0.13));
        const bx = Math.floor(sx + (tilePx - barW) / 2);
        const northOccupied = occupiedActors.has(`${mon.x},${mon.y - 1}`);
        const anchor = computeMonsterHudAnchor(sy, barH, northOccupied);
        const by = anchor.barY;
        const ratio = Math.max(0, Math.min(1, mon.hp / Math.max(1, mon.hpmax)));

        // Dark frame
        ctx.fillStyle = "rgba(6, 8, 14, 0.92)";
        ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
        // Track
        ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
        ctx.fillRect(bx, by, barW, barH);
        // Health fill
        ctx.fillStyle = isPet ? "#4cd964" : isPeaceful ? "#ffbe55" : "#f24b62";
        ctx.fillRect(bx, by, Math.max(1, Math.round(barW * ratio)), barH);

        // Status tags anchored cleanly with the HP bar
        const tags: string[] = [];
        if ((mon.flags & WEB_MON.SLEEPING) !== 0) tags.push("Zzz");
        if ((mon.flags & WEB_MON.CONFUSED) !== 0) tags.push("?");
        if ((mon.flags & WEB_MON.STUNNED) !== 0) tags.push("STN");
        if ((mon.flags & WEB_MON.FLEEING) !== 0) tags.push("RUN");
        if ((mon.flags & WEB_MON.BLIND) !== 0) tags.push("BLD");
        if (tags.length > 0) {
          const tagText = tags.map((tg) => tCanvasMonTag(tg)).join(" ");
          ctx.font = `800 ${Math.max(9, Math.floor(tilePx * 0.24))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = anchor.tagBaseline;
          ctx.fillStyle = "#080a0f";
          ctx.fillText(tagText, sx + tilePx / 2 + 1, anchor.tagY + 1);
          ctx.fillStyle = "#ffe270";
          ctx.fillText(tagText, sx + tilePx / 2, anchor.tagY);
        }
      }
    }

    // Subtle glowing breadcrumb dots along active A* auto-travel path
    if (this.activePath.length > 0) {
      ctx.fillStyle = "rgba(44, 232, 245, 0.55)";
      for (const pt of this.activePath) {
        const px = (pt.x - camLeft + 0.5) * tilePx;
        const py = (pt.y - camTop + 0.5) * tilePx;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(3, tilePx * 0.1), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (
      this.hoverPath.length > 0 &&
      !this.aimRay &&
      isHoverPathAlignedWithHero(this.hoverPath, session.heroX, session.heroY)
    ) {
      // Quiet web-native A* hover route preview (soft stepping-stone dots + hazard rings)
      ctx.save();
      ctx.strokeStyle = "rgba(255, 214, 102, 0.24)";
      ctx.lineWidth = Math.max(1.5, tilePx * 0.045);
      ctx.setLineDash([Math.max(3, tilePx * 0.11), Math.max(3, tilePx * 0.11)]);
      ctx.beginPath();
      ctx.moveTo((session.heroX - camLeft + 0.5) * tilePx, (session.heroY - camTop + 0.5) * tilePx);
      for (const pt of this.hoverPath) {
        ctx.lineTo((pt.x - camLeft + 0.5) * tilePx, (pt.y - camTop + 0.5) * tilePx);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < this.hoverPath.length; i++) {
        const pt = this.hoverPath[i];
        const px = (pt.x - camLeft + 0.5) * tilePx;
        const py = (pt.y - camTop + 0.5) * tilePx;
        if (pt.hazard === "trap") {
          ctx.strokeStyle = "rgba(255, 118, 72, 0.92)";
          ctx.lineWidth = Math.max(2, tilePx * 0.06);
          const r = tilePx * 0.3;
          ctx.beginPath();
          ctx.moveTo(px, py - r);
          ctx.lineTo(px + r, py);
          ctx.lineTo(px, py + r);
          ctx.lineTo(px - r, py);
          ctx.closePath();
          ctx.stroke();
        } else if (pt.hazard === "door") {
          ctx.strokeStyle = "rgba(88, 208, 240, 0.72)";
          ctx.lineWidth = Math.max(1.5, tilePx * 0.05);
          ctx.beginPath();
          ctx.arc(px, py, Math.max(4, tilePx * 0.2), 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const isLast = i === this.hoverPath.length - 1;
          ctx.fillStyle = isLast ? "rgba(255, 214, 102, 0.68)" : "rgba(255, 214, 102, 0.38)";
          ctx.beginPath();
          ctx.arc(px, py, isLast ? Math.max(3.5, tilePx * 0.11) : Math.max(2.2, tilePx * 0.075), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Line-of-Fire & Wall-Bounce Trajectory Preview when aiming wands, spells, or thrown items
    if (this.aimRay && this.aimRay.points.length > 0) {
      ctx.save();
      const ox = (this.aimRay.originX - camLeft + 0.5) * tilePx;
      const oy = (this.aimRay.originY - camTop + 0.5) * tilePx;
      let prevX = ox;
      let prevY = oy;
      for (const pt of this.aimRay.points) {
        const px = (pt.x - camLeft + 0.5) * tilePx;
        const py = (pt.y - camTop + 0.5) * tilePx;
        ctx.strokeStyle = pt.bounced
          ? this.aimRay.selfHitWarning
            ? "rgba(255, 92, 108, 0.88)"
            : "rgba(255, 190, 85, 0.82)"
          : "rgba(88, 224, 248, 0.8)";
        ctx.lineWidth = Math.max(2, tilePx * 0.065);
        ctx.setLineDash([Math.max(4, tilePx * 0.14), Math.max(3, tilePx * 0.1)]);
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = pt.bounced ? "rgba(255, 190, 85, 0.85)" : "rgba(120, 236, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(px, py, Math.max(2.5, tilePx * 0.08), 0, Math.PI * 2);
        ctx.fill();

        if (pt.hitMonster) {
          ctx.strokeStyle = "rgba(255, 110, 110, 0.92)";
          ctx.lineWidth = Math.max(2, tilePx * 0.07);
          ctx.beginPath();
          ctx.arc(px, py, tilePx * 0.36, 0, Math.PI * 2);
          ctx.stroke();
        }
        prevX = px;
        prevY = py;
      }
      if (this.aimRay.selfHitWarning) {
        const pulse = 0.72 + 0.28 * Math.sin(nowMs * 0.012);
        ctx.strokeStyle = `rgba(255, 76, 98, ${pulse.toFixed(2)})`;
        ctx.lineWidth = Math.max(2.5, tilePx * 0.08);
        ctx.beginPath();
        ctx.arc(ox, oy, tilePx * 0.44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = `800 ${Math.max(10, Math.floor(tilePx * 0.26))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        const bounceTxt = tCanvasBounceWarning();
        ctx.fillStyle = "#080a0f";
        ctx.fillText(bounceTxt, ox + 1, oy - tilePx * 0.52 + 1);
        ctx.fillStyle = "#ff6478";
        ctx.fillText(bounceTxt, ox, oy - tilePx * 0.52);
      }
      ctx.restore();
    }

    // Animated corner-bracket hover cursor
    if (this.hoverTile) {
      const sx = (this.hoverTile.x - camLeft) * tilePx;
      const sy = (this.hoverTile.y - camTop) * tilePx;
      const b = Math.max(4, tilePx * 0.22);
      ctx.strokeStyle = "rgba(255, 214, 102, 0.85)";
      ctx.lineWidth = Math.max(2, tilePx * 0.06);
      ctx.beginPath();
      // Top-left
      ctx.moveTo(sx, sy + b); ctx.lineTo(sx, sy); ctx.lineTo(sx + b, sy);
      // Top-right
      ctx.moveTo(sx + tilePx - b, sy); ctx.lineTo(sx + tilePx, sy); ctx.lineTo(sx + tilePx, sy + b);
      // Bottom-left
      ctx.moveTo(sx, sy + tilePx - b); ctx.lineTo(sx, sy + tilePx); ctx.lineTo(sx + b, sy + tilePx);
      // Bottom-right
      ctx.moveTo(sx + tilePx - b, sy + tilePx); ctx.lineTo(sx + tilePx, sy + tilePx); ctx.lineTo(sx + tilePx, sy + tilePx - b);
      ctx.stroke();
    }

    // Animated glowing zap beams, reflections, and explosions captured from tmp_at()
    for (let i = this.zapEffects.length - 1; i >= 0; i--) {
      const fx = this.zapEffects[i];
      if (nowMs < fx.startAt) continue;
      const age = (nowMs - fx.startAt) / fx.durationMs;
      if (age >= 1) {
        this.zapEffects.splice(i, 1);
        continue;
      }
      const cx = (fx.x - camLeft + 0.5) * tilePx;
      const cy = (fx.y - camTop + 0.5) * tilePx;
      const alpha = Math.pow(1 - age, 1.35);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      if (fx.kind === "explosion") {
        const rad = tilePx * (0.42 + age * 0.45);
        ctx.globalAlpha = alpha * 0.55;
        ctx.fillStyle = fx.color;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha * 0.85;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(cx, cy, rad * 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.kind === "shield") {
        const rad = tilePx * (0.34 + age * 0.16);
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = Math.max(2, tilePx * 0.08);
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.kind === "projectile") {
        // Crisp thrown weapon / arrow flight glinting trail
        const r = tilePx * (0.24 - age * 0.1);
        ctx.globalAlpha = alpha * 0.72;
        ctx.fillStyle = fx.color;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(2, r), 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Energy beam bolt with luminous outer halo + incandescent white core
        const outerR = tilePx * (0.36 - age * 0.14);
        ctx.globalAlpha = alpha * 0.58;
        ctx.fillStyle = fx.color;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(3, outerR), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha * 0.92;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(2, outerR * 0.44), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Crisp white hit-flash impact flares over damaged monsters
    for (let i = this.hitFlashes.length - 1; i >= 0; i--) {
      const hf = this.hitFlashes[i];
      if (nowMs < hf.bornAt) continue;
      const age = Math.max(0, (nowMs - hf.bornAt) / Math.max(1, hf.durationMs));
      if (age >= 1) {
        this.hitFlashes.splice(i, 1);
        continue;
      }
      const cx = (hf.x - camLeft + 0.5) * tilePx;
      const cy = (hf.y - camTop + 0.5) * tilePx;
      const rad = Math.max(1, tilePx * (0.36 + age * 0.12));
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.max(0, (1 - age) * 0.82);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Expanding cyan radar sonar pulse on r / Search
    for (let i = this.searchPulses.length - 1; i >= 0; i--) {
      const sp = this.searchPulses[i];
      if (nowMs < sp.bornAt) continue;
      const age = Math.max(0, (nowMs - sp.bornAt) / Math.max(1, sp.durationMs));
      if (age >= 1) {
        this.searchPulses.splice(i, 1);
        continue;
      }
      const cx = (sp.x - camLeft + 0.5) * tilePx;
      const cy = (sp.y - camTop + 0.5) * tilePx;
      const rad = Math.max(1, tilePx * (0.35 + age * 1.85));
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - age) * 0.72);
      ctx.strokeStyle = "#4cecff";
      ctx.lineWidth = Math.max(2, tilePx * 0.065 * (1 - age * 0.5));
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Update & render pixel particles
    const dt = 0.016;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const alpha = 1 - p.life / p.maxLife;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      const px = (p.x - camLeft) * tilePx;
      const py = (p.y - camTop) * tilePx;
      const sz = Math.max(3, tilePx * 0.12);
      ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1;

    // Floating combat callouts (MISS!, HIT!, SLAIN!, LEVEL UP!) with per-tile vertical stagger
    // so simultaneous numbers on the same actor (e.g. -15 and SLAIN!, or -6 and +4) never collide.
    const fontPx = Math.max(14, Math.floor(tilePx * 0.42));
    ctx.font = `900 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = "center";
    const tileStackCount = new Map<string, number>();
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      const age = (nowMs - c.bornAt) / 900;
      if (age >= 1) {
        this.callouts.splice(i, 1);
        continue;
      }
      const key = `${Math.round(c.x)},${Math.round(c.y)}`;
      const stackIdx = Math.min(tileStackCount.get(key) ?? 0, 2);
      tileStackCount.set(key, (tileStackCount.get(key) ?? 0) + 1);
      const horizShift = c.text === "SLAIN!" ? -fontPx * 0.65 : (stackIdx > 0 && /^[-+]\d+$/.test(c.text) ? fontPx * 0.65 : 0);
      const sx = (c.x - camLeft + 0.5) * tilePx + horizShift;
      const sy = (c.y - camTop - age * 0.9) * tilePx - stackIdx * (fontPx + 3);
      const displayCallout = tCanvasCallout(c.text);
      ctx.globalAlpha = 1 - age * age;
      ctx.fillStyle = "#080a0f";
      ctx.fillText(displayCallout, sx + 2, sy + 2);
      ctx.fillStyle = c.color;
      ctx.fillText(displayCallout, sx, sy);
    }
    ctx.globalAlpha = 1;
  }
}
