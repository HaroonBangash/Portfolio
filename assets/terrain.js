/* A live value function. Value iteration runs in the page: height is how good
   each position is, and agents climb it to the goal. No libraries. */
window.Terrain = function (canvas, opt = {}) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: !!opt.keep });
  if (!gl) return null;
  const GW = 120, GH = 64, MW = GW * 2, MH = GH * 2, SX = 25, SZ = 16.5, PEAK = opt.peak || 4.3;
  const G = .957, GD = Math.pow(G, Math.SQRT2), GK = Math.pow(G, Math.sqrt(5));
  const rocks = opt.rocks || [[30, 22, 5], [48, 44, 6], [66, 18, 5], [74, 45, 5], [100, 48, 6], [106, 16, 4], [14, 46, 4], [88, 8, 3]];
  const blocked = new Uint8Array(GW * GH);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++)
    if (rocks.some(([a, b, r]) => (x - a) ** 2 + (y - b) ** 2 < r * r)) blocked[y * GW + x] = 1;
  let V = new Float32Array(GW * GH), N = new Float32Array(GW * GH), goal = opt.goal || [80, 27];
  const D = new Float32Array(GW * GH), M = new Float32Array(MW * MH), T = new Float32Array(MW * MH);

  function sweep() {
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const i = y * GW + x;
      if (blocked[i]) { N[i] = 0; continue; }
      if (x === goal[0] && y === goal[1]) { N[i] = 1; continue; }
      const l = x > 0, r = x < GW - 1, u = y > 0, d = y < GH - 1;
      let a = 0, b = 0;
      if (l && V[i - 1] > a) a = V[i - 1]; if (r && V[i + 1] > a) a = V[i + 1];
      if (u && V[i - GW] > a) a = V[i - GW]; if (d && V[i + GW] > a) a = V[i + GW];
      if (l && u && V[i - GW - 1] > b) b = V[i - GW - 1]; if (r && u && V[i - GW + 1] > b) b = V[i - GW + 1];
      if (l && d && V[i + GW - 1] > b) b = V[i + GW - 1]; if (r && d && V[i + GW + 1] > b) b = V[i + GW + 1];
      let c = 0; /* knight moves keep the contours round */
      if (x > 1 && y > 1 && x < GW - 2 && y < GH - 2 && !blocked[i - 1] && !blocked[i + 1] && !blocked[i - GW] && !blocked[i + GW])
        c = Math.max(V[i - GW - 2], V[i - GW + 2], V[i + GW - 2], V[i + GW + 2], V[i - 2 * GW - 1], V[i - 2 * GW + 1], V[i + 2 * GW - 1], V[i + 2 * GW + 1]);
      N[i] = Math.max(a * G, b * GD, c * GK);
    }
    [V, N] = [N, V];
  }
  function blur(A, B) {
    for (let y = 0; y < MH; y++) { const o = y * MW; for (let x = 0; x < MW; x++) { const a = x ? x - 1 : 0, c = x < MW - 1 ? x + 1 : x; B[o + x] = (A[o + a] + 2 * A[o + x] + A[o + c]) * .25; } }
    for (let y = 0; y < MH; y++) { const o = y * MW, u = y ? o - MW : o, d = y < MH - 1 ? o + MW : o; for (let x = 0; x < MW; x++) A[o + x] = (B[u + x] + 2 * B[o + x] + B[d + x]) * .25; }
  }
  function surface(k) {
    for (let i = 0; i < D.length; i++) D[i] += (V[i] - D[i]) * k;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) M[y * MW + x] = D[(y >> 1) * GW + (x >> 1)];
    blur(M, T); blur(M, T); blur(M, T);
  }
  const at = (gx, gy) => {
    const x = Math.min(MW - 2, Math.max(0, gx * 2)), y = Math.min(MH - 2, Math.max(0, gy * 2)), i = x | 0, j = y | 0, f = x - i, g = y - j, o = j * MW + i;
    return (M[o] * (1 - f) + M[o + 1] * f) * (1 - g) + (M[o + MW] * (1 - f) + M[o + MW + 1] * f) * g;
  };
  const wx = gx => (gx / (GW - .5) - .5) * SX, wz = gy => (gy / (GH - .5) - .5) * SZ;

  /* agents follow the greedy policy */
  const COUNT = opt.agents || 80, TAIL = 30, agents = [];
  function spawn(a) {
    let x, y;
    do { x = 3 + Math.random() * (GW - 6); y = 3 + Math.random() * (GH - 6); }
    while (blocked[(y | 0) * GW + (x | 0)] || Math.hypot(x - goal[0], y - goal[1]) < 22);
    a.x = x; a.y = y; a.vx = a.vy = 0; a.t = []; a.s = .16 + Math.random() * .16; return a;
  }
  for (let i = 0; i < COUNT; i++) agents.push(spawn({}));
  function move() {
    for (const a of agents) {
      const cx = Math.round(a.x), cy = Math.round(a.y); let best = -1, bx = 0, by = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (!dx && !dy) continue; const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
        const v = V[y * GW + x] - (blocked[y * GW + x] ? 1 : 0);
        if (v > best) { best = v; bx = dx; by = dy; }
      }
      const l = Math.hypot(bx, by) || 1;
      if (best > .002) { a.vx += (bx / l * a.s - a.vx) * .14; a.vy += (by / l * a.s - a.vy) * .14; }
      a.x += a.vx; a.y += a.vy; a.t.push(a.x, a.y); if (a.t.length > TAIL * 2) a.t.splice(0, 2);
      if (Math.hypot(a.x - goal[0], a.y - goal[1]) < 1.8) spawn(a);
    }
  }

  const PL = `vec3 plasma(float t){t=clamp(t,0.,1.);
    return vec3(.0587,.0233,.5433)+t*(vec3(2.1765,.2384,.7540)+t*(vec3(-2.6895,-7.4559,3.1108)+t*(vec3(6.1303,42.3462,-28.5189)+t*(vec3(-11.1074,-82.6663,60.1398)+t*(vec3(10.0231,71.4136,-54.0722)+t*vec3(-3.6587,-22.9315,18.1919))))));}`;
  const prog = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, "#version 300 es\nprecision highp float;\n" + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); return p;
  };
  const surf = prog(`layout(location=0) in vec2 uv;layout(location=1) in float h;uniform mat4 P;uniform vec3 S;out vec2 u;out float v;
    void main(){u=uv;v=h;gl_Position=P*vec4((uv.x-.5)*S.x,h*S.y,(uv.y-.5)*S.z,1.);}`,
    `in vec2 u;in float v;out vec4 o;${PL}
    void main(){float e=smoothstep(0.,.16,u.x)*smoothstep(0.,.16,1.-u.x)*smoothstep(0.,.2,u.y)*smoothstep(0.,.14,1.-u.y);
      float f=pow(max(v,0.),.62);float k=f*22.;float w=fwidth(k);
      float line=1.-smoothstep(w*.55,w*1.7,abs(fract(k-.5)-.5));line*=1.-smoothstep(.35,.9,w);
      vec3 base=plasma(f*.92)*mix(.34,.98,smoothstep(.15,.95,f));
      vec3 c=mix(base,plasma(min(1.,f*.9+.2))*1.12,line*.85);
      c*=smoothstep(.03,.16,f);float a=e*mix(.55,1.,smoothstep(.05,.4,f));o=vec4(c*a,a);}`);
  const dots = prog(`layout(location=0) in vec4 p;layout(location=1) in vec2 q;uniform mat4 P;uniform float K;out float a;out float t;
    void main(){gl_Position=P*vec4(p.xyz,1.);gl_PointSize=max(1.,p.w*K/gl_Position.w);a=q.x;t=q.y;}`,
    `in float a;in float t;out vec4 o;${PL}
    void main(){float r=length(gl_PointCoord-.5)*2.;float g=t>1.5?pow(max(0.,1.-r),2.4):smoothstep(1.,.35,r);
      vec3 c=t>1.5?vec3(1.,.72,.42):mix(plasma(.8),vec3(1.,.97,.86),t);o=vec4(c*g*a,0.);}`);
  const uv = new Float32Array(MW * MH * 2), idx = new Uint32Array((MW - 1) * (MH - 1) * 6);
  for (let y = 0, k = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    uv[(y * MW + x) * 2] = x / (MW - 1); uv[(y * MW + x) * 2 + 1] = y / (MH - 1);
    if (x < MW - 1 && y < MH - 1) { const i = y * MW + x; idx.set([i, i + MW, i + 1, i + 1, i + MW, i + MW + 1], k); k += 6; }
  }
  const buf = (loc, n, data, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); return b; };
  const va = gl.createVertexArray(); gl.bindVertexArray(va); buf(0, 2, uv, gl.STATIC_DRAW); const hb = buf(1, 1, M, gl.DYNAMIC_DRAW);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const MAX = COUNT * TAIL + 4, pa = new Float32Array(MAX * 4), pb = new Float32Array(MAX * 2);
  const vb = gl.createVertexArray(); gl.bindVertexArray(vb); const p0 = buf(0, 4, pa, gl.DYNAMIC_DRAW), p1 = buf(1, 2, pb, gl.DYNAMIC_DRAW); gl.bindVertexArray(null);

  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  let W = 1, H = 1, mvp, mx = 0, my = 0, ex = 0, ey = 0;
  function camera() {
    const as = W / H, tall = as < 1, cam = opt.cam ? opt.cam(as) : tall ? { e: [4.2, 9.6, 15.5], c: [4.2, 4.9, 0], f: 40 } : { e: [0, 5.6, 12.4], c: [0, 1.55, 0], f: 36 };
    ex += (mx - ex) * .05; ey += (my - ey) * .05;
    const e = [cam.e[0] + ex * 1.5, cam.e[1] + ey * .6, cam.e[2]], c = cam.c, n = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const z = n([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = n(cr([0, 1, 0], z)), y = cr(z, x), f = 1 / Math.tan(cam.f * Math.PI / 360), a = .1, b = 80;
    mvp = mul(new Float32Array([f / as, 0, 0, 0, 0, f, 0, 0, 0, 0, (b + a) / (a - b), -1, 0, 0, 2 * a * b / (a - b), 0]),
      new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dt(x, e), -dt(y, e), -dt(z, e), 1]));
  }
  function resize() {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, opt.dpr || 1.75);
    W = r.width || 1; H = r.height || 1; canvas.width = W * d; canvas.height = H * d; gl.viewport(0, 0, canvas.width, canvas.height);
  }
  function render() {
    camera(); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(true);
    gl.useProgram(surf); gl.uniformMatrix4fv(gl.getUniformLocation(surf, "P"), false, mvp); gl.uniform3f(gl.getUniformLocation(surf, "S"), SX, PEAK, SZ);
    gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, hb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, M); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
    let n = 0; const put = (x, y, z, s, a, t) => { pa.set([x, y, z, s], n * 4); pb.set([a, t], n * 2); n++; };
    for (const a of agents) { const L = a.t.length / 2; for (let i = 0; i < L; i++) { const k = (i + 1) / L, x = a.t[i * 2], y = a.t[i * 2 + 1]; put(wx(x), at(x, y) * PEAK + .07, wz(y), .03 + .075 * k * k, .75 * k * k, k); } }
    const top = at(goal[0], goal[1]) * PEAK; put(wx(goal[0]), top + .12, wz(goal[1]), .34, 1, 1);
    gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(dots); gl.uniformMatrix4fv(gl.getUniformLocation(dots, "P"), false, mvp); gl.uniform1f(gl.getUniformLocation(dots, "K"), canvas.height * 1.5);
    gl.bindVertexArray(vb); gl.bindBuffer(gl.ARRAY_BUFFER, p0); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pa.subarray(0, n * 4)); gl.bindBuffer(gl.ARRAY_BUFFER, p1); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pb.subarray(0, n * 2)); gl.drawArrays(gl.POINTS, 0, n);
    n = 0; put(wx(goal[0]), top, wz(goal[1]), 5.5, .5, 2);
    gl.disable(gl.DEPTH_TEST); gl.bindBuffer(gl.ARRAY_BUFFER, p0); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pa.subarray(0, 4)); gl.bindBuffer(gl.ARRAY_BUFFER, p1); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pb.subarray(0, 2)); gl.drawArrays(gl.POINTS, 0, 1);
    gl.depthMask(true); gl.bindVertexArray(null);
  }
  resize(); camera();
  return {
    resize, render,
    tick(n = 1) { for (let i = 0; i < n; i++) { sweep(); move(); surface(.1); } },
    settle() { for (let i = 0; i < 260; i++) sweep(); for (let i = 0; i < 90; i++) move(); surface(1); },
    look(x, y) { mx = x; my = y; },
    setGoal(x, y) { if (blocked[y * GW + x]) return false; goal = [x, y]; return true; },
    randomGoal() { let x, y; do { x = 50 + (Math.random() * 56 | 0); y = 14 + (Math.random() * 34 | 0); } while (blocked[y * GW + x]); goal = [x, y]; },
    pick(px, py) {
      let best = 1e9, hit = null;
      for (let y = 3; y < GH - 3; y++) for (let x = 3; x < GW - 3; x++) {
        if (blocked[y * GW + x]) continue; const X = wx(x), Y = at(x, y) * PEAK, Z = wz(y), m = mvp;
        const w = m[3] * X + m[7] * Y + m[11] * Z + m[15], sx = ((m[0] * X + m[4] * Y + m[8] * Z + m[12]) / w + 1) / 2 * W, sy = (1 - (m[1] * X + m[5] * Y + m[9] * Z + m[13]) / w) / 2 * H, q = (sx - px) ** 2 + (sy - py) ** 2 + w * 3;
        if (q < best) { best = q; hit = [x, y]; }
      }
      return best < 2500 ? hit : null;
    }
  };
};
