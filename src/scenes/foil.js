import './foil.css';

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform sampler2D uMask;
uniform vec2 uRes;
uniform vec2 uPointer;
uniform float uTime;
uniform float uEnergy;
uniform float uReveal;
varying vec2 vUv;

float field(vec2 p) {
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return 0.0;
  return texture2D(uMask, p).a;
}

vec3 chrome(float s) {
  float x = fract(s) * 6.0;
  vec3 c0 = vec3(0.23, 0.14, 0.55);
  vec3 c1 = vec3(0.97, 0.40, 0.68);
  vec3 c2 = vec3(1.00, 0.90, 0.67);
  vec3 c3 = vec3(0.42, 0.93, 0.88);
  vec3 c4 = vec3(0.61, 0.55, 1.00);
  vec3 c5 = vec3(1.00, 0.66, 0.81);
  if (x < 1.0) return mix(c0, c1, smoothstep(0.0, 1.0, x));
  if (x < 2.0) return mix(c1, c2, smoothstep(0.0, 1.0, x - 1.0));
  if (x < 3.0) return mix(c2, c3, smoothstep(0.0, 1.0, x - 2.0));
  if (x < 4.0) return mix(c3, c4, smoothstep(0.0, 1.0, x - 3.0));
  if (x < 5.0) return mix(c4, c5, smoothstep(0.0, 1.0, x - 4.0));
  return mix(c5, c0, smoothstep(0.0, 1.0, x - 5.0));
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 texel = 1.0 / uRes;
  float t = uTime;
  vec2 q = vUv;

  // A fingertip, mouse move or tap sends ripples through the reflective surface.
  vec2 pd = (vUv - uPointer) * vec2(aspect, 1.0);
  float dist = length(pd);
  float near = exp(-dist * 6.2);
  float wave = sin(dist * 44.0 - t * 6.4) * near;
  q += normalize(pd + vec2(0.00001)) * wave * uEnergy * 0.016;

  // The metal itself never sits perfectly still.
  q.x += sin(vUv.y * 21.0 + t * 0.95) * 0.00085;
  q.y += cos(vUv.x * 15.0 - t * 0.74) * 0.0007;

  float m = field(q);
  float edge = uReveal * 1.56 - 0.25 + 0.055 * sin(vUv.y * 29.0 + vUv.x * 8.0 - t * 1.8);
  float rev = smoothstep(0.0, 0.085, edge - q.x);
  float alpha = m * rev;
  if (alpha < 0.003) discard;

  // Inflate the glyph mask into a rounded bevel, then let its surface flow.
  float r = 7.5;
  float hL = field(q - vec2(r * texel.x, 0.0));
  float hR = field(q + vec2(r * texel.x, 0.0));
  float hD = field(q - vec2(0.0, r * texel.y));
  float hU = field(q + vec2(0.0, r * texel.y));
  vec3 n = normalize(vec3((hL - hR) * 3.5, (hD - hU) * 3.5, 0.36));

  float flowA = sin((q.y * 1.2 + q.x * 0.32) * 8.2 + t * 0.82) + 0.42 * sin(q.y * 23.0 - q.x * 8.0 - t * 1.3);
  float flowB = cos((q.x * 1.08 - q.y * 0.22) * 9.4 - t * 0.72) + 0.4 * cos(q.y * 19.0 + q.x * 5.0 + t * 1.05);
  vec2 flow = vec2(flowA, flowB) * 0.32;
  // Ripple slopes also bend reflections, not only the silhouette.
  vec2 rippleSlope = normalize(pd + vec2(0.00001)) * cos(dist * 44.0 - t * 6.4) * near * uEnergy;
  n.xy += flow + rippleSlope * 0.44;
  n = normalize(n);

  vec3 viewRay = vec3(0.0, 0.0, -1.0);
  vec3 reflected = reflect(viewRay, n);
  vec3 lightDir = normalize(vec3(-0.42, 0.55, 0.72));
  float diffuse = max(dot(n, lightDir), 0.0);
  float specular = pow(max(dot(reflect(-lightDir, n), vec3(0.0, 0.0, 1.0)), 0.0), 26.0);
  float specular2 = pow(max(dot(reflect(-normalize(vec3(0.55, -0.35, 0.76)), n), vec3(0.0, 0.0, 1.0)), 0.0), 42.0);

  float env = reflected.x * 1.05 + reflected.y * 0.73 + flowA * 0.045 + 0.09;
  vec3 col = chrome(env * 0.61 + 0.14);
  col *= 0.78 + 0.36 * diffuse;
  col += vec3(1.0, 0.95, 0.84) * specular * 1.05;
  col += vec3(0.76, 0.92, 1.0) * specular2 * 0.42;
  col += vec3(0.63, 0.76, 1.0) * pow(1.0 - clamp(n.z, 0.0, 1.0), 1.6) * 0.26;
  col += vec3(0.34, 0.62, 0.82) * max(wave, 0.0) * uEnergy * 0.3;
  col += (hash(gl_FragCoord.xy + fract(t) * 13.7) - 0.5) * 0.017;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), alpha);
}
`;

export default class Foil {
  constructor(stage, ctx) {
    this.ctx = ctx;
    this.paused = false;
    this.running = false;
    this.time = 0;
    this.last = 0;
    this.energy = 0;
    this.pointer = { x: 0.5, y: 0.48 };
    this.mode = 'css';
    this.frame = this.frame.bind(this);
    this.onMove = this.onMove.bind(this);
    this.onDown = this.onDown.bind(this);
    this.onResize = this.onResize.bind(this);
    this.el = document.createElement('section');
    this.el.className = 'scene foil is-fallback';
    this.el.dataset.scene = 'foil';
    this.el.setAttribute('aria-label', '第七幕，会反光的真心话：想想，我喜欢你。');
    this.el.innerHTML = `
      <div class="foil__aurora foil__aurora--a" aria-hidden="true"></div>
      <div class="foil__aurora foil__aurora--b" aria-hidden="true"></div>
      <div class="foil__grain" aria-hidden="true"></div>
      <canvas class="foil__canvas" aria-hidden="true"></canvas>
      <div class="foil__fallback" aria-hidden="true"><span>想想，</span><span>我喜欢你。</span></div>
      <h2 class="sr-only">想想，我喜欢你。</h2>
      <p class="foil__foot" aria-hidden="true">不是反光，是藏不住的真心话。</p>
    `;
    this.canvas = this.el.querySelector('.foil__canvas');
    this.fallback = this.el.querySelector('.foil__fallback');
    this.foot = this.el.querySelector('.foil__foot');
  }

  async start() {
    try { await document.fonts.load('400 100px "Smiley Sans"', '想想，我喜欢你。'); } catch { /* Face fallback. */ }
    this.el.addEventListener('pointermove', this.onMove, { passive: true });
    this.el.addEventListener('pointerdown', this.onDown, { passive: true });
    window.addEventListener('resize', this.onResize, { passive: true });
    this.el.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.useFallback('context-lost'); });
    if (this.ctx.reduced || this.ctx.lowPower) {
      this.useFallback(this.ctx.reduced ? 'calm' : 'low-power');
      return;
    }
    try {
      this.initGL();
      this.mode = 'gl';
      this.el.classList.remove('is-fallback');
      this.el.classList.add('is-metal');
      this.resizeGL();
      this.running = true;
      this.last = performance.now();
      this.time = 0;
      this.render();
      this.raf = requestAnimationFrame(this.frame);
      if (!this.ctx.reduced) {
        this.foot.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: 1000, delay: 1550, fill: 'both', easing: 'cubic-bezier(.16,1,.3,1)' });
      }
      this.ctx.record('foilMode', 'webgl');
    } catch (err) {
      console.warn('[letter] foil falls back to CSS:', err?.message || err);
      this.useFallback('init-failed');
    }
  }

  useFallback(reason) {
    this.mode = 'css';
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.el.classList.remove('is-metal');
    this.el.classList.add('is-fallback');
    if (reason === 'calm' || this.ctx.reduced) this.el.classList.add('is-calm');
    if (this.foot) this.foot.style.opacity = '0.68';
    this.ctx.record('foilMode', reason || 'css');
  }

  compile(type, src) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error(`shader compile failed: ${log}`);
    }
    return sh;
  }

  initGL() {
    const gl = this.canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL unavailable');
    this.gl = gl;
    const vs = this.compile(gl.VERTEX_SHADER, VERT);
    const fs = this.compile(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`program link failed: ${gl.getProgramInfoLog(prog)}`);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    this.prog = prog;
    gl.useProgram(prog);
    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.uni = {};
    for (const name of ['uMask', 'uRes', 'uPointer', 'uTime', 'uEnergy', 'uReveal']) this.uni[name] = gl.getUniformLocation(prog, name);
    this.tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.uniform1i(this.uni.uMask, 0);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
  }

  onResize() {
    clearTimeout(this.resizeTimer);
    this.resizeTimer = setTimeout(() => {
      if (this.mode === 'gl') this.resizeGL();
      else if (this.ctx.lowPower) { /* CSS gradient resizes freely. */ }
    }, 160);
  }

  resizeGL() {
    const rect = this.el.getBoundingClientRect();
    this.w = rect.width;
    this.h = rect.height;
    const maxDpr = this.w < 820 ? 2 : 1.5;
    this.dpr = Math.max(0.75, Math.min(devicePixelRatio || 1, maxDpr, this.maxDpr || 9));
    const bw = Math.max(1, Math.round(this.w * this.dpr));
    const bh = Math.max(1, Math.round(this.h * this.dpr));
    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw;
      this.canvas.height = bh;
    }
    const gl = this.gl;
    gl.viewport(0, 0, bw, bh);
    this.buildMask(bw, bh);
  }

  buildMask(bw, bh) {
    const W = this.w;
    const H = this.h;
    const compact = W < 780;
    const cv = document.createElement('canvas');
    cv.width = bw;
    cv.height = bh;
    const x = cv.getContext('2d');
    x.setTransform(bw / W, 0, 0, bh / H, 0, 0);
    x.clearRect(0, 0, W, H);
    x.fillStyle = '#fff';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const lines = compact ? ['想想，', '我喜欢你。'] : ['想想，我喜欢你。'];
    const longest = compact ? '我喜欢你。' : '想想，我喜欢你。';
    x.font = '400 100px "Smiley Sans", sans-serif';
    const width100 = x.measureText(longest).width || 500;
    const fontSize = Math.min((W * (compact ? 0.865 : 0.86)) / width100 * 100, compact ? 150 : 260);
    x.font = `400 ${fontSize}px "Smiley Sans", sans-serif`;
    const cy = H * (compact ? 0.44 : 0.458);
    const gap = fontSize * (compact ? 1.08 : 1);
    this.textMeta = { compact, fontSize, lines };
    lines.forEach((line, i) => {
      const tx = W / 2 + fontSize * (compact ? 0.016 : 0.008);
      const ty = cy + (i - (lines.length - 1) / 2) * gap;
      x.lineJoin = 'round';
      x.lineWidth = fontSize * 0.052;
      x.strokeStyle = '#fff';
      x.strokeText(line, tx, ty);
      x.fillText(line, tx, ty);
    });
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    this.bw = bw;
    this.bh = bh;
  }

  pointerFromEvent(e) {
    const r = this.el.getBoundingClientRect();
    this.pointer.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    this.pointer.y = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height));
  }

  onMove(e) {
    if (!this.ctx.touch || this.ctx.paused || this.mode !== 'gl') return;
    this.pointerFromEvent(e);
    this.energy = Math.max(this.energy, e.pointerType === 'touch' ? 0.52 : 0.68);
  }

  onDown(e) {
    if (!this.ctx.touch || this.ctx.paused || this.mode !== 'gl') return;
    this.pointerFromEvent(e);
    this.energy = 1;
  }

  render() {
    if (this.mode !== 'gl') return;
    const gl = this.gl;
    const t = this.time / 1000;
    const eased = 1 - Math.pow(1 - Math.min(1, t / 1.65), 3);
    gl.useProgram(this.prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    const loc = gl.getAttribLocation(this.prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform2f(this.uni.uRes, this.bw, this.bh);
    gl.uniform2f(this.uni.uPointer, this.pointer.x, this.pointer.y);
    gl.uniform1f(this.uni.uTime, t);
    gl.uniform1f(this.uni.uEnergy, this.energy);
    gl.uniform1f(this.uni.uReveal, eased);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  frame(now) {
    if (!this.running) return;
    const dt = Math.min(56, Math.max(0, now - this.last));
    this.last = now;
    if (!this.paused) {
      this.time += dt;
      this.energy *= Math.exp(-dt / 760);
      if (this.energy < 0.004) this.energy = 0;
      this.render();
      // If a high-DPR phone is struggling, drop the shader's pixel cost before touching content.
      if (!this.perfAdjusted && this.time > 2400) {
        this.perfAdjusted = true;
        this.frameSamples ||= [];
        this.frameSamples.push(dt);
        if (this.frameSamples.length >= 55) {
          const avg = this.frameSamples.reduce((a, b) => a + b, 0) / this.frameSamples.length;
          this.ctx.record('foilAvgFrameMs', Number(avg.toFixed(2)));
          if (avg > 30 && this.dpr > 1) {
            this.maxDpr = 1;
            this.resizeGL();
            this.ctx.record('foilAdaptiveDpr', 1);
          }
        }
      }
    }
    this.raf = requestAnimationFrame(this.frame);
  }

  pause() { this.paused = true; }
  resume() { this.paused = false; this.last = performance.now(); }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.resizeTimer);
    window.removeEventListener('resize', this.onResize);
    this.el.removeEventListener('pointermove', this.onMove);
    this.el.removeEventListener('pointerdown', this.onDown);
    if (this.gl) {
      const lose = this.gl.getExtension('WEBGL_lose_context');
      lose?.loseContext();
    }
  }
}
