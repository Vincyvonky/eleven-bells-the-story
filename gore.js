// What happens when it has you. The inside of its mouth, the way down, and what it leaves on the floor.
(() => {
const T = THREE, PI = Math.PI, sin = Math.sin, cos = Math.cos; let sd = 9; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// ---------- the mouth, seen from the tongue. You look down -z, out between the teeth
const VS = `uniform float t,open,con,way;attribute float kind;varying vec3 vP,vN,vW;varying float vK;
  void main(){vK=kind;vec3 p=position,n=normal;vW=p;
   if(kind>2.5){float a=atan(p.y,p.x);float d=way-p.z;float sq=mix(1.,.10,smoothstep(.30,.95,d)*con);sq*=1.-.13*sin(p.z*19.+t*4.6)*con-.05*sin(a*5.+p.z*7.);p.xy*=sq;p.xy+=.02*vec2(sin(p.z*3.+t),cos(p.z*2.3+t*.8));}
   if(kind>3.5){float a=.30-p.z,v=p.y+.5,o=open;p.y=mix(-a*sin(.62*o)-.012,a*sin(.40*o)+.012,v);p.z=.30-a*cos(mix(.62*o,.40*o,v));p.x*=1.-.20*sin(3.14159*v)*min(1.,o*1.3)*smoothstep(-.34,.0,position.z);n=vec3(-sign(p.x),0.,.15);}
   vec4 q=modelMatrix*vec4(p,1.);vP=q.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*q;}`;
const FS = `uniform float t,open,gore,lit,dim;uniform vec3 eye;varying vec3 vP,vN,vW;varying float vK;NOISE
  float bump(vec3 p){return n3(p*vec3(24.,24.,11.))*.80+n3(p*64.)*.22+n3(p*150.)*.045;}
  void main(){vec3 N=normalize(vN);if(dot(N,eye-vP)<0.)N=-N;bool tooth=vK>.5&&vK<1.5,web=vK>1.5&&vK<2.5;vec3 V=normalize(eye-vP);
   float e=.0016,b0=bump(vW);vec3 g=vec3(bump(vW+vec3(e,0,0))-b0,bump(vW+vec3(0,e,0))-b0,bump(vW+vec3(0,0,e))-b0)/e;N=normalize(N-(tooth?.0016:.0120)*(g-N*dot(g,N)));
   float a=n3(vW*vec3(26.,26.,12.)),c=n3(vW*7.);vec3 k=mix(vec3(.40,.050,.050),vec3(.66,.20,.18),a*.8);float vein=1.-smoothstep(.0,.06,abs(n3(vW*vec3(22.,22.,11.)+c*2.)-.5));k=mix(k,vec3(.13,.015,.040),vein*.75);k*=.55+.9*c;float rough=.3;
   if(tooth){float h=vW.x;k=mix(vec3(.42,.30,.15),vec3(.78,.68,.46),n3(vP*vec3(60.,14.,60.)));}
   if(web)k=vec3(.55,.18,.16);
   float bl=smoothstep(1.02-gore*.95,1.12-gore*.55,n3(vP*vec3(24.,9.,24.))*.8+.35*n3(vP*90.)+(tooth?.12:0.));k=mix(k,vec3(.16,.004,.004),bl*.94);
   // the light of the room, coming in between the teeth, and a little of its own
   vec3 o=vec3(0.);vec3 L=vec3(.05,.02,-.95)-vP;float d=length(L);L/=d;float at=lit*(.12+.88*open)/(.22+d*d*2.2);vec3 H=normalize(L+V);float nl=max(dot(N,L)*.72+.28,0.);o+=vec3(1.,.74,.52)*at*(k*nl*1.25+(tooth?.4:.8)*pow(max(dot(N,H),0.),110.)*1.1+.035*pow(max(dot(N,H),0.),12.));if(tooth)o+=vec3(1.,.55,.28)*k*at*.35*pow(1.-abs(dot(N,V)),1.5);
   vec3 L2=eye+vec3(.02,.05,.06)-vP;float d2=length(L2);L2/=d2;H=normalize(L2+V);o+=mix(vec3(1.,.40,.30),vec3(1.,.62,.46),tooth?1.:0.)*dim/(.10+d2*d2*3.5)*(k*max(dot(N,L2)*.7+.3,0.)+pow(max(dot(N,H),0.),70.)*.45);
   gl_FragColor=vec4(o,web?.82:1.);}`;
function maw() {
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(74, 1, .01, 8), U = { t: { value: 0 }, open: { value: 1 }, con: { value: 0 }, way: { value: 0 }, gore: { value: 0 }, lit: { value: 1 }, dim: { value: .02 }, eye: { value: new T.Vector3() } };
  const mat = new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS.replace('NOISE', Creature.NOISE), side: T.DoubleSide }), soft = mat.clone(); soft.uniforms = U; soft.transparent = true;
  const geo = (P, I, K) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('kind', new T.Float32BufferAttribute(K, 1)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const sheet = (nu, nv, f, k) => { const P = [], I = [], K = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); K.push(k); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); } return geo(P, I, K); };
  const wideAt = z => { const v = (.34 - z) / .84; return .205 * Math.sqrt(clamp(1 - Math.pow(clamp((v - .12) / 1.02), 2.6))) + .02; };
  // each jaw turns about the hinge behind you
  const jaws = [1, -1].map(up => { const g = new T.Group(), J = new T.Group(); g.position.set(0, 0, .30); J.position.set(0, 0, -.30); g.add(J); sc.add(g);
    const wide = v => .205 * Math.sqrt(clamp(1 - Math.pow(clamp((v - .12) / 1.02), 2.6))) + .02; // from the hinge to the lip
    J.add(new T.Mesh(sheet(56, 60, (u, v) => { const a = PI * u, z = .34 - v * .84, w = wide(v), hgt = (up > 0 ? .150 : .115) * Math.pow(sin(PI * clamp(v * .93 + .04)), .55), rug = up > 0 ? .0075 * sin(v * 64 + 3 * Math.abs(u - .5)) * sin(a) * ss(.25, .5, v) * ss(.98, .8, v) : 0; return [-cos(a) * w, up * (.004 + sin(a) * hgt - rug), z]; }, 0), mat));
    J.add(new T.Mesh(sheet(40, 10, (u, v) => { const a = PI * (u - .5) * 1.02, w = wide(1 - .55 * Math.abs(u - .5) * 2 * .9) , q = v * PI; const z = -.50 + (1 - cos(a)) * .30, x = sin(a) * .205; return [x + cos(q) * .012 * sin(a), up * (.010 + sin(q) * .020), z - cos(q) * .016 * cos(a)]; }, 0), mat));
    if (up < 0) J.add(new T.Mesh(sheet(48, 70, (u, v) => { const a = 2 * PI * u, q = v * PI, z = .30 - v * .72, w = .118 * Math.pow(sin(q * .94 + .10), .42) * (1 - .25 * v), h = .042 * Math.pow(sin(q * .95 + .08), .5); return [cos(a) * w, -.072 + sin(a) * h - .013 * Math.exp(-Math.pow(cos(a) * w / .016, 2)) * (sin(a) > 0 ? 1 : 0) + .030 * sin(v * 2.4), z]; }, 0), mat));
    // the teeth, three rows of them, none the same
    const P = [], I = [], K = []; for (let row = 0; row < 3; row++) { const n = 19 - row * 2; for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1 + (R() - .5) * .05, a = u * PI * .53, x0 = sin(a) * (.196 - row * .020), z0 = -.495 + (1 - cos(a)) * .30 + row * .034, far = Math.abs(u), L = (.085 + R() * .060) * (1 - row * .22) * (far > .22 && far < .42 ? 1.45 : 1) * (1 - .35 * far), w = .0088 + R() * .0045, tw = (R() - .5) * .30, ln = (R() - .5) * .22, S = 7, H = 9, o = P.length / 3; for (let j = 0; j <= H; j++) { const v = j / H, r = w * Math.pow(1 - v, .62) + .0003, cx = x0 - sin(a) * L * v * v * .32 + tw * L * v, cz = z0 + cos(a) * L * v * v * .34 + ln * L * v; for (let k = 0; k <= S; k++) { const b = k / S * 2 * PI; P.push(cx + cos(b) * r, up * (.018 - v * L), cz + sin(b) * r * 1.25); K.push(1); } } for (let j = 0; j < H; j++) for (let k = 0; k < S; k++) { const q = o + j * (S + 1) + k; I.push(q, q + 1, q + S + 1, q + 1, q + S + 2, q + S + 1); } } } J.add(new T.Mesh(geo(P, I, K), mat)); return g; });
  // what hangs between them
  const webs = []; for (let i = 0; i < 15; i++) { const side = i < 6 ? (i % 2 ? 1 : -1) : 0, x = side ? side * (.170 + R() * .03) : (R() - .5) * .32, z = side ? .06 - R() * .34 : -.44 + Math.abs(x) * .8 + R() * .05, w = side ? .010 + R() * .012 : .0009 + R() * .0016; const m = new T.Mesh(sheet(8, 16, (u, v) => { const a = u * 2 * PI, r = w * (.35 + .65 * Math.pow(Math.abs(v * 2 - 1), 1.6)); return [cos(a) * r, v - .5, sin(a) * r * (side ? 2.4 : 1)]; }, 2), soft); m.userData = { x, z, side, snap: side ? 9 : .55 + R() * .5 }; webs.push(m); sc.add(m); }
  for (const q of [-1, 1]) sc.add(new T.Mesh(sheet(18, 40, (u, v) => { const z = .30 - v * .64; return [q * (wideAt(z) + .002), u - .5, z]; }, 4), mat)).children.at(-1).frustumCulled = false;
  // and the way down
  const throat = new T.Mesh(sheet(40, 220, (u, v) => { const a = u * 2 * PI, z = .22 + v * 3.6 - .06 * ss(.03, 0, v), r = lerp(.20, .125, ss(0, .16, v)) + .7 * Math.pow(ss(.012, 0, v), 2); return [cos(a) * r, sin(a) * r * lerp(.46, .86, ss(.012, .11, v)) - .01, z]; }, 3), mat); sc.add(throat);
  const back = new T.Mesh(new T.SphereGeometry(5, 12, 8), new T.MeshBasicMaterial({ color: 0, side: T.BackSide })); // only the hole at the front lets you see out
  return { scene: sc, cam, U, jaws, webs, set(open, way, dt) { // open 0..1, way: how far down you are
    U.t.value += dt; U.open.value = open; U.way.value = way; jaws[0].rotation.x = -.02 + open * .40; jaws[1].rotation.x = .02 - open * .62; cam.position.set(0, .004 + .010 * sin(U.t.value * 1.3), way); U.eye.value.copy(cam.position);
    for (const w of webs) { const q = w.userData, a = (.30 - q.z), y0 = -.005 - a * Math.tan(open * .62) * (q.side ? 1 : .86) - .03 * open, y1 = .005 + a * Math.tan(open * .40) * (q.side ? 1 : .86) + .02 * open; w.visible = open < q.snap && open > .03; w.position.set(q.x, (y0 + y1) / 2, q.z); w.scale.set(1, Math.max(.01, y1 - y0), 1); w.rotation.z = .10 * sin(U.t.value * 2 + q.x * 30); } } };
}
// ---------- on the floor, and on the walls
let atlas = null; function stain(tile, w, h = w) { // 0 a pool, 1 a smear, 2 spatter, 3 a hand
  const u = tile % 2 * .5, v = tile < 2 ? .5 : 0, g = new T.PlaneGeometry(w, h), a = g.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, u + (.004 + a.getX(i) * .992) * .5, v + (.004 + a.getY(i) * .992) * .5);
  if (!atlas) atlas = new T.MeshStandardMaterial({ color: new T.Color(2.1, 1.5, 1.5), map: Gore.tex.blood, alphaMap: Gore.tex.bloodA, normalMap: Gore.tex.bloodN, transparent: true, depthWrite: false, roughness: .13, metalness: 0, normalScale: new T.Vector2(.8, .8), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); const m = new T.Mesh(g, atlas); m.receiveShadow = true; m.renderOrder = 2; return m;
}
let sheetM = null; function run(w, h) { // down a wall, from the ceiling
  if (!sheetM) sheetM = new T.MeshStandardMaterial({ color: new T.Color(2.1, 1.5, 1.5), map: Gore.tex.runs, alphaMap: Gore.tex.runsA, normalMap: Gore.tex.runsN, transparent: true, depthWrite: false, roughness: .12, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); const g = new T.PlaneGeometry(w, h), a = g.attributes.uv, f = R() < .5, s = .55 + R() * .45, o = R() * (1 - s); for (let i = 0; i < 4; i++) { const u = a.getX(i); a.setX(i, o + (f ? 1 - u : u) * s); } const m = new T.Mesh(g, sheetM); m.receiveShadow = true; m.renderOrder = 2; return m;
}
window.Gore = { tex: {}, maw, stain, run };
})();
