var e=class{constructor(e,t){this.ctx=t,this.paused=!1,this.running=!1,this.time=0,this.last=0,this.energy=0,this.pointer={x:.5,y:.48},this.mode=`css`,this.frame=this.frame.bind(this),this.onMove=this.onMove.bind(this),this.onDown=this.onDown.bind(this),this.onResize=this.onResize.bind(this),this.el=document.createElement(`section`),this.el.className=`scene foil is-fallback`,this.el.dataset.scene=`foil`,this.el.setAttribute(`aria-label`,`第七幕，会反光的真心话：想想，我喜欢你。`),this.el.innerHTML=`
      <div class="foil__aurora foil__aurora--a" aria-hidden="true"></div>
      <div class="foil__aurora foil__aurora--b" aria-hidden="true"></div>
      <div class="foil__grain" aria-hidden="true"></div>
      <canvas class="foil__canvas" aria-hidden="true"></canvas>
      <div class="foil__fallback" aria-hidden="true"><span>想想，</span><span>我喜欢你。</span></div>
      <h2 class="sr-only">想想，我喜欢你。</h2>
      <p class="foil__foot" aria-hidden="true">不是反光，是藏不住的真心话。</p>
    `,this.canvas=this.el.querySelector(`.foil__canvas`),this.fallback=this.el.querySelector(`.foil__fallback`),this.foot=this.el.querySelector(`.foil__foot`)}async start(){try{await document.fonts.load(`400 100px "Smiley Sans"`,`想想，我喜欢你。`)}catch{}if(this.el.addEventListener(`pointermove`,this.onMove,{passive:!0}),this.el.addEventListener(`pointerdown`,this.onDown,{passive:!0}),window.addEventListener(`resize`,this.onResize,{passive:!0}),this.el.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),this.useFallback(`context-lost`)}),this.ctx.reduced||this.ctx.lowPower)this.useFallback(this.ctx.reduced?`calm`:`low-power`);else try{this.initGL(),this.mode=`gl`,this.el.classList.remove(`is-fallback`),this.el.classList.add(`is-metal`),this.resizeGL(),this.running=!0,this.last=performance.now(),this.time=0,this.render(),this.raf=requestAnimationFrame(this.frame),this.ctx.reduced||this.foot.animate([{opacity:0,translate:`0 8px`},{opacity:1,translate:`0 0`}],{duration:1e3,delay:1550,fill:`both`,easing:`cubic-bezier(.16,1,.3,1)`}),this.ctx.record(`foilMode`,`webgl`)}catch(e){console.warn(`[letter] foil falls back to CSS:`,e?.message||e),this.useFallback(`init-failed`)}}useFallback(e){this.mode=`css`,this.running=!1,cancelAnimationFrame(this.raf),this.el.classList.remove(`is-metal`),this.el.classList.add(`is-fallback`),(e===`calm`||this.ctx.reduced)&&this.el.classList.add(`is-calm`),this.foot&&(this.foot.style.opacity=`0.68`),this.ctx.record(`foilMode`,e||`css`)}compile(e,t){let n=this.gl,r=n.createShader(e);if(n.shaderSource(r,t),n.compileShader(r),!n.getShaderParameter(r,n.COMPILE_STATUS)){let e=n.getShaderInfoLog(r);throw n.deleteShader(r),Error(`shader compile failed: ${e}`)}return r}initGL(){let e=this.canvas.getContext(`webgl`,{alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1,preserveDrawingBuffer:!1,powerPreference:`high-performance`});if(!e)throw Error(`WebGL unavailable`);this.gl=e;let t=this.compile(e.VERTEX_SHADER,`
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`),n=this.compile(e.FRAGMENT_SHADER,`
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
`),r=e.createProgram();if(e.attachShader(r,t),e.attachShader(r,n),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))throw Error(`program link failed: ${e.getProgramInfoLog(r)}`);e.deleteShader(t),e.deleteShader(n),this.prog=r,e.useProgram(r),this.buf=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.buf),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),e.STATIC_DRAW);let i=e.getAttribLocation(r,`aPos`);e.enableVertexAttribArray(i),e.vertexAttribPointer(i,2,e.FLOAT,!1,0,0),this.uni={};for(let t of[`uMask`,`uRes`,`uPointer`,`uTime`,`uEnergy`,`uReveal`])this.uni[t]=e.getUniformLocation(r,t);this.tex=e.createTexture(),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,this.tex),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.uniform1i(this.uni.uMask,0),e.disable(e.DEPTH_TEST),e.disable(e.BLEND),e.clearColor(0,0,0,0)}onResize(){clearTimeout(this.resizeTimer),this.resizeTimer=setTimeout(()=>{this.mode===`gl`?this.resizeGL():this.ctx.lowPower},160)}resizeGL(){let e=this.el.getBoundingClientRect();this.w=e.width,this.h=e.height;let t=this.w<820?2:1.5;this.dpr=Math.max(.75,Math.min(devicePixelRatio||1,t,this.maxDpr||9));let n=Math.max(1,Math.round(this.w*this.dpr)),r=Math.max(1,Math.round(this.h*this.dpr));(this.canvas.width!==n||this.canvas.height!==r)&&(this.canvas.width=n,this.canvas.height=r),this.gl.viewport(0,0,n,r),this.buildMask(n,r)}buildMask(e,t){let n=this.w,r=this.h,i=n<780,a=document.createElement(`canvas`);a.width=e,a.height=t;let o=a.getContext(`2d`);o.setTransform(e/n,0,0,t/r,0,0),o.clearRect(0,0,n,r),o.fillStyle=`#fff`,o.textAlign=`center`,o.textBaseline=`middle`;let s=i?[`想想，`,`我喜欢你。`]:[`想想，我喜欢你。`],c=i?`我喜欢你。`:`想想，我喜欢你。`;o.font=`400 100px "Smiley Sans", sans-serif`;let l=o.measureText(c).width||500,u=Math.min(n*(i?.865:.86)/l*100,i?150:260);o.font=`400 ${u}px "Smiley Sans", sans-serif`;let d=r*(i?.44:.458),f=u*(i?1.08:1);this.textMeta={compact:i,fontSize:u,lines:s},s.forEach((e,t)=>{let r=n/2+u*(i?.016:.008),a=d+(t-(s.length-1)/2)*f;o.lineJoin=`round`,o.lineWidth=u*.052,o.strokeStyle=`#fff`,o.strokeText(e,r,a),o.fillText(e,r,a)});let p=this.gl;p.activeTexture(p.TEXTURE0),p.bindTexture(p.TEXTURE_2D,this.tex),p.pixelStorei(p.UNPACK_FLIP_Y_WEBGL,!0),p.texImage2D(p.TEXTURE_2D,0,p.RGBA,p.RGBA,p.UNSIGNED_BYTE,a),this.bw=e,this.bh=t}pointerFromEvent(e){let t=this.el.getBoundingClientRect();this.pointer.x=Math.min(1,Math.max(0,(e.clientX-t.left)/t.width)),this.pointer.y=Math.min(1,Math.max(0,1-(e.clientY-t.top)/t.height))}onMove(e){this.ctx.touch&&!this.ctx.paused&&this.mode===`gl`&&(this.pointerFromEvent(e),this.energy=Math.max(this.energy,e.pointerType===`touch`?.52:.68))}onDown(e){this.ctx.touch&&!this.ctx.paused&&this.mode===`gl`&&(this.pointerFromEvent(e),this.energy=1)}render(){if(this.mode!==`gl`)return;let e=this.gl,t=this.time/1e3,n=1-(1-Math.min(1,t/1.65))**3;e.useProgram(this.prog),e.bindBuffer(e.ARRAY_BUFFER,this.buf);let r=e.getAttribLocation(this.prog,`aPos`);e.enableVertexAttribArray(r),e.vertexAttribPointer(r,2,e.FLOAT,!1,0,0),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,this.tex),e.uniform2f(this.uni.uRes,this.bw,this.bh),e.uniform2f(this.uni.uPointer,this.pointer.x,this.pointer.y),e.uniform1f(this.uni.uTime,t),e.uniform1f(this.uni.uEnergy,this.energy),e.uniform1f(this.uni.uReveal,n),e.clear(e.COLOR_BUFFER_BIT),e.drawArrays(e.TRIANGLES,0,6)}frame(e){if(!this.running)return;let t=Math.min(56,Math.max(0,e-this.last));if(this.last=e,!this.paused&&(this.time+=t,this.energy*=Math.exp(-t/760),this.energy<.004&&(this.energy=0),this.render(),!this.perfAdjusted&&this.time>2400&&(this.perfAdjusted=!0,this.frameSamples||(this.frameSamples=[]),this.frameSamples.push(t),this.frameSamples.length>=55))){let e=this.frameSamples.reduce((e,t)=>e+t,0)/this.frameSamples.length;this.ctx.record(`foilAvgFrameMs`,Number(e.toFixed(2))),e>30&&this.dpr>1&&(this.maxDpr=1,this.resizeGL(),this.ctx.record(`foilAdaptiveDpr`,1))}this.raf=requestAnimationFrame(this.frame)}pause(){this.paused=!0}resume(){this.paused=!1,this.last=performance.now()}stop(){this.running=!1,cancelAnimationFrame(this.raf),clearTimeout(this.resizeTimer),window.removeEventListener(`resize`,this.onResize),this.el.removeEventListener(`pointermove`,this.onMove),this.el.removeEventListener(`pointerdown`,this.onDown),this.gl&&this.gl.getExtension(`WEBGL_lose_context`)?.loseContext()}};export{e as default};