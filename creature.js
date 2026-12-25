// The thing in the house: loads the sculpted mesh, rigs it, dresses it and moves it.
(() => {
const T = THREE;
const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };

function geometry(m) {
  const g = new T.BufferGeometry(), q = new Uint16Array(bytes(m.p).buffer), pos = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) { const k = i % 3; pos[i] = m.lo[k] + q[i] / 65535 * (m.hi[k] - m.lo[k]); }
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bytes(m.nr).buffer), 3, true));
  g.setAttribute('c4', new T.BufferAttribute(bytes(m.c), 4, true));
  if (m.si) { g.setAttribute('skinIndex', new T.BufferAttribute(bytes(m.si), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(bytes(m.sw), 4, true)); }
  if (m.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(bytes(m.uv).buffer), 2));
  g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(m.ix).buffer), 1));
  return g;
}

const NOISE = `
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 bump(vec3 n,vec3 vp,float h){vec3 dx=dFdx(vp),dy=dFdy(vp);vec3 r1=cross(dy,n),r2=cross(n,dx);float d=dot(dx,r1);
 d*=gl_FrontFacing?1.:-1.;vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-g);}`;

// Skin detail is painted in the shader from the rest-pose position, so it never swims.
function skinMaterial(human) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .55, side: human ? T.FrontSide : T.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uHeat = m.userData.heat = m.userData.heat || { value: 0 }; s.uniforms.uGore = Creature.gore;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 c4;varying vec4 vC;varying vec3 vR;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=c4;vR=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC;varying vec3 vR;float sH,heat;uniform float uHeat,uGore;' + NOISE)
      .replace('#include <color_fragment>', human ? `
        float a=n3(vR*90.),b=n3(vR*400.);sH=(a*.4+b*.16)*.00030;
        float e=n3(vR*900.),g=n3(vR*1900.);sH+=(e*.5+g*.35)*.00010;
        vec3 k=mix(vec3(.47,.285,.205),vec3(.60,.385,.285),a);k=mix(k,vec3(.50,.20,.150),clamp(vC.b*.55+smoothstep(.55,.9,n3(vR*150.))*.22,0.,1.));k*=.86+.22*e;
        float vn=1.-smoothstep(.0,.07,abs(n3(vR*vec3(60.,34.,60.))-.5));k=mix(k,vec3(.36,.27,.27),vn*.22*smoothstep(.035,.07,vR.z));
        vec3 nq=vR-vec3(-.0062,-.0090,.0128);float nu=dot(nq,vec3(-.13,.72,-.68)),nw=dot(nq,vec3(-.42,.58,.70));float ns=length(nq-vec3(-.13,.72,-.68)*nu-vec3(-.42,.58,.70)*nw);float nail=step(.0012,nw)*(1.-smoothstep(.0050,.0056,ns))*(1.-smoothstep(.0068,.0076,abs(nu)));
        k=mix(k,mix(vec3(.66,.42,.35),vec3(.72,.62,.52),smoothstep(.0045,.0062,nu)),nail);sH*=1.-nail*.9;
        diffuseColor.rgb=k*(.30+.70*vC.r);heat=exp(-length(vR)*70.);` : `
        float a=n3(vR*26.),b=n3(vR*120.),c=n3(vR*420.);
        float v=1.-smoothstep(.0,.10,abs(n3(vR*vec3(34.,17.,34.)+a*2.)-.5));v*=smoothstep(.35,.7,n3(vR*13.+7.));
        sH=(b*.55+c*.4)*.0011+v*.0007;
        vec3 k=mix(vec3(.50,.47,.40),vec3(.36,.36,.33),a);k=mix(k,vec3(.20,.20,.26),v*.55);
        k=mix(k,vec3(.40,.13,.10),vC.b*.75);k*=mix(1.,.72+.5*c,.6);k=mix(k,vec3(.016,.007,.006),vC.g*.99);
        k=mix(k,vec3(.52,.43,.26)*(.6+.5*b),vC.a);sH*=1.-vC.a;
        float gB=0.;if(uGore>0.){float q1=n3(vR*vec3(46.,9.,46.)),q2=n3(vR*170.);float mo=1.-smoothstep(.035,.13,length((vR-vec3(0.,1.995,.085))*vec3(1.,.72,1.)));float ch=smoothstep(1.10,1.90,vR.y)*smoothstep(-.02,.05,vR.z)*(1.-smoothstep(.07,.17,abs(vR.x)))*smoothstep(.36,.62,q1+.22*mo);float ha=smoothstep(1.16,.90,vR.y)*step(.42,abs(vR.x));gB=clamp((mo*1.3+ch+ha*(.55+.6*q1))-.18*q2,0.,1.)*uGore;}k=mix(k,vec3(.155,.008,.006)*(.45+.9*b),gB*.93);sH*=1.-gB*.5;
        diffuseColor.rgb=k*(.12+.88*vC.r);`)
      .replace('#include <roughnessmap_fragment>', human ? 'float roughnessFactor=mix(.66,.50,n3(vR*500.));' : 'float roughnessFactor=mix(mix(mix(.60,.36,c),.22,max(vC.a,vC.b*.7)),.16,gB);')
      .replace('#include <normal_fragment_maps>', 'normal=bump(normal,-vViewPosition,sH);')
      .replace('#include <emissivemap_fragment>', human ? 'totalEmissiveRadiance+=vec3(.62,.085,.018)*heat*uHeat;' : ''); // firelight through the fingertips
  };
  return m;
}

function gownMaterial(tex, nrm) {
  const m = new T.MeshStandardMaterial({ map: tex, normalMap: nrm, roughness: .95, side: T.DoubleSide, normalScale: new T.Vector2(.5, .5) });
  m.onBeforeCompile = s => { s.uniforms.uGore = Creature.gore;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 c4;varying vec4 vC;varying vec3 vR;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=c4;vR=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC;varying vec3 vR;uniform float uGore;' + NOISE)
      .replace('#include <map_fragment>', `
        vec2 w=vec2(atan(vR.z,vR.x)*3.,vR.y*3.);diffuseColor.rgb=texture2D(map,w*.5).rgb*.72;
        float r=n3(vec3(w.x*3.,w.y*.6,1.))*.16+n3(vec3(w.x*16.,w.y*1.5,4.))*.07;if(vR.y<.62+r)discard;
        float o=n3(vec3(w*2.6,9.));if(o>.80+.10*vR.y)discard;
        float st=smoothstep(.55,.85,n3(vec3(w*1.1,2.))+vC.g*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.055,.035),st*.85);
        // her stitching
        float sx=abs(fract(w.x*.5+.5)-.5);if(sx<.006&&fract(vR.y*46.)<.55)diffuseColor.rgb=vec3(.42,.02,.03);
        float gd=smoothstep(.40,.62,n3(vec3(w.x*7.,w.y*1.6,3.))+.30*smoothstep(1.0,1.8,vR.y))*step(0.,vR.z)*uGore;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.007,.005),gd*.95);diffuseColor.rgb*=.2+.8*vC.r;`)
      .replace('#include <normal_fragment_maps>', '');
  };
  return m;
}

const BELLS = [ // bone, position, order: the first ones are the first to go
  ['elL', .455, 1.335, .022], ['elR', -.565, 1.150, .024], ['elL', .545, 1.180, .026], ['elR', -.455, 1.335, .022],
  ['elR', -.625, 1.046, .018], ['elL', .620, 1.052, .020], ['chest', .105, 1.800, .070], ['chest', -.105, 1.800, .070],
  ['chest', 0, 1.775, .078], ['head', -.074, 2.062, .030], ['jaw', .004, 1.930, .100]];

class Creature {
  constructor(maps) {
    const D = window.CREATURE, g = this.group = new T.Group();
    this.bones = {}; const list = [];
    for (const [n, p, q] of D.bones) {
      const b = new T.Bone(); b.name = n; const pp = p < 0 ? [0, 0, 0] : D.bones[p][2];
      b.position.set(q[0] - pp[0], q[1] - pp[1], q[2] - pp[2]); b.userData.rest = b.position.clone(); b.userData.at = q;
      this.bones[n] = b; list.push(b); if (p >= 0) list[p].add(b);
    }
    g.add(list[0]); g.updateMatrixWorld(true);
    const sk = this.skeleton = new T.Skeleton(list), skin = this.skin = skinMaterial(false), gown = gownMaterial(maps.linen, maps.linenN);
    this.meshes = {};
    for (const n of ['body', 'handL', 'handR', 'head', 'gown']) {
      const m = new T.SkinnedMesh(geometry(D.m[n]), n === 'gown' ? gown : skin);
      m.bind(sk, new T.Matrix4()); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = n !== 'head'; this.meshes[n] = m; g.add(m);
    }
    const on = (bone, x, y, z, o) => { const a = this.bones[bone].userData.at; o.position.set(x - a[0], y - a[1], z - a[2]); this.bones[bone].add(o); return o; };

    // eyes: wet, dark, and they give the light back like an animal's
    this.eyeMat = new T.ShaderMaterial({
      uniforms: { shine: { value: 0 }, lightDir: { value: new T.Vector3(0, 0, 1) }, lit: { value: 0 } },
      vertexShader: 'varying vec3 n,l,p;void main(){l=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*q;}',
      fragmentShader: `uniform float shine,lit;uniform vec3 lightDir;varying vec3 n,l,p;void main(){float f=length(l.xy)/.0185;float front=step(0.,l.z);
        vec3 c=mix(vec3(.018,.007,.005),vec3(.13,.035,.022),smoothstep(.55,1.05,f))*lit*.38;
        float ring=smoothstep(.62,.56,f)*smoothstep(.40,.5,f)*front;c=mix(c,vec3(.022,.015,.009)*lit,ring);
        float pu=smoothstep(.47,.40,f)*front;c=mix(c,vec3(1.25,.72,.30)*shine*(1.-.55*f/.45),pu);
        vec3 r=reflect(normalize(p),normalize(n));c+=pow(max(dot(r,normalize(lightDir)),0.),90.)*lit*2.5;gl_FragColor=vec4(c,1.);}` });
    const eg = new T.SphereGeometry(.0185, 20, 14);
    this.eyes = [-1, 1].map(s => on('head', s * .0335 - .002, 2.106 + s * .0008, .096, new T.Mesh(eg, this.eyeMat)));
    const gl = document.createElement('canvas'); gl.width = gl.height = 32; const x = gl.getContext('2d'), rg = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    rg.addColorStop(0, 'rgba(255,214,150,1)'); rg.addColorStop(.25, 'rgba(255,170,90,.55)'); rg.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = rg; x.fillRect(0, 0, 32, 32);
    this.glowMat = new T.SpriteMaterial({ map: new T.CanvasTexture(gl), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
    this.glow = [-1, 1].map(s => { const p = on('head', s * .0335 - .002, 2.106, .125, new T.Sprite(this.glowMat)); p.scale.setScalar(.05); return p; });

    // hair: what is left of it
    const hp = [], hn = [], hi = [], hsi = [], hsw = []; let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const nb = D.bones.findIndex(b => b[0] === 'head'), cb = D.bones.findIndex(b => b[0] === 'chest');
    for (let i = 0; i < 150; i++) {
      const front = i < 16, a = front ? Math.PI / 2 + (R() - .5) * 2.0 : Math.PI / 2 + (.75 + R() * 1.65) * (R() < .5 ? -1 : 1) + (R() < .3 ? Math.PI : 0), up = .25 + R() * .75;
      let px = Math.cos(a) * .072 * (1 - up * .55), pz = Math.sin(a) * .096 * (1 - up * .55) + .02, py = 2.175 + .115 * up;
      const L = .25 + R() * (front ? .22 : .42), wob = R() * 6, w0 = .0006 + R() * .0005, ox = Math.cos(a), oz = Math.sin(a), n = 10, st = hp.length / 3;
      for (let k = 0; k <= n; k++) {
        const t = k / n, w = w0 * (1.1 - t), out = Math.min(1, t * 3.2), r = out * (.030 + .012 * Math.sin(wob)), xx = px + ox * r + Math.sin(wob + t * 5) * .010 * t, zz = pz + oz * r + Math.cos(wob * 2 + t * 4) * .010 * t, yy = py - L * Math.pow(t, 1.25) - .02 * t;
        hp.push(xx - w * oz, yy, zz + w * ox, xx + w * oz, yy, zz - w * ox); for (let q = 0; q < 2; q++) { hn.push(ox, .2, oz); const c = Math.max(0, t - .5) * .5; hsi.push(nb, cb, 0, 0); hsw.push(1 - c, c, 0, 0); }
        if (k < n) { const o = st + k * 2; hi.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      }
    }
    const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(hp, 3)); hg.setAttribute('normal', new T.Float32BufferAttribute(hn, 3));
    hg.setAttribute('skinIndex', new T.Uint16BufferAttribute(hsi, 4)); hg.setAttribute('skinWeight', new T.Float32BufferAttribute(hsw, 4)); hg.setIndex(hi);
    const hm = new T.SkinnedMesh(hg, new T.MeshStandardMaterial({ color: 0x0c0a09, roughness: .5, side: T.DoubleSide })); hm.bind(sk, new T.Matrix4()); hm.frustumCulled = false; g.add(hm); this.hair = hm;

    // red thread: broken stitches round the mouth, and a loop for every bell
    const red = this.red = new T.MeshStandardMaterial({ color: 0x7a0508, roughness: .8 });
    this.stitch = [];
    const thread = (pts, r = .0011) => new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 8, r, 4), red);
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * .0125, y = 2.0215 + x * x * 3.2, z = .134 - x * x * 14, l = .010 + R() * .016, d = (R() - .5) * .012;
      const A = this.bones.head.userData.at, B = this.bones.jaw.userData.at;
      const u = thread([[x, y + .021, z - .001], [x + d * .3, y + .012, z + .004], [x + d, y + .012 - l * .6, z + .004], [x + d * 1.4, y + .010 - l, z + .003]]); u.position.set(-A[0], -A[1], -A[2]); this.bones.head.add(u); this.stitch.push(u);
      const v = thread([[x + .002, y - .024, z - .008], [x, y - .014, z + .001], [x - d, y - .017 - l * .3, z + .003], [x - d * 1.6, y - .02 - l, z + .001]]); v.position.set(-B[0], -B[1], -B[2]); this.bones.jaw.add(v); this.stitch.push(v);
    }
    const bellG = new T.SphereGeometry(.0135, 16, 12), lip = new T.TorusGeometry(.0136, .0016, 5, 18), slit = new T.BoxGeometry(.0275, .012, .0028);
    const brass = Creature.brass = new T.MeshStandardMaterial({ color: 0xc08a35, metalness: .55, roughness: .32 }), dark = new T.MeshBasicMaterial({ color: 0x050302 });
    Creature.makeBell = () => { const b = new T.Group(), a = new T.Mesh(bellG, brass); const l2 = new T.Mesh(lip, brass); l2.rotation.x = Math.PI / 2; const s = new T.Mesh(slit, dark); s.position.y = -.0085; b.add(a, l2, s); return b; };
    this.bells = BELLS.map(([bone, x, y, z]) => {
      const h = new T.Group(); on(bone, x, y, z, h); const b = Creature.makeBell(); b.position.y = -.020; h.add(b);
      h.add(thread([[-.004, .004, -.010], [-.004, -.002, .001], [0, -.007, 0], [.004, -.002, .001], [.004, .004, -.010]], .0013));
      const sw = new T.Mesh(new T.SphereGeometry(.006, 8, 6), red); sw.scale.z = .4; sw.position.z = -.008; h.add(sw); h.userData.bell = b; return h;
    });
    this.bellCount = 11; this.gape = 0; this.form = 0; this.more = null;
    Object.assign(this, { crawl: 0, crawlT: 0, reach: 0, jaw: .12, headYaw: 0, headPitch: 0, headRoll: 0, speed: 0, clock: 0, twitch: 0, stoop: 0 });
    this.qb = new T.Quaternion(); this.e = new T.Euler(); this.ax = new T.Vector3();
    this.initMotion(); this.pose();
  }
  setBells(n) { this.bellCount = n; this.bells.forEach((h, i) => { const keep = i >= 11 - n; h.visible = keep || n > 4; h.userData.bell.visible = keep; h.children[1].visible = keep; }); }

  // ---------------------------------------------------------------- how it moves
  // Recorded human movement, sampled between frames so there is no frame rate to see. The clips hand over to one
  // another without a cut, the feet stay where they are put, and everything it does on purpose is laid on top.
  initMotion() {
    const un = (s, k) => { const a = new Int16Array(bytes(s).buffer), f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] / k; return f; };
    this.clips = {}; for (const n in MOTION) { const m = MOTION[n]; this.clips[n] = { n: m.n, V: m.V, q: un(m.q, 32767), p: un(m.p, 8000), c: Uint8Array.from(m.c, h => parseInt(h, 16)) }; }
    this.order = window.CREATURE.bones.slice(0, 18).map(b => b[0]); this.par = window.CREATURE.bones.map(b => b[1]); this.ix = {}; window.CREATURE.bones.forEach((b, i) => this.ix[b[0]] = i);
    this.rest = window.CREATURE.bones.map(([, p, a]) => { const o = p < 0 ? [0, 0, 0] : window.CREATURE.bones[p][2]; return new T.Vector3(a[0] - o[0], a[1] - o[1], a[2] - o[2]); });
    const Q = () => new T.Quaternion(), V = () => new T.Vector3();
    this.L = this.rest.map(Q); this.G = this.rest.map(Q); this.X = this.rest.map(V); this.off = this.rest.map(V); this.offV = this.rest.map(V); this.last = this.rest.map(Q); this.last2 = this.rest.map(Q);
    this.cur = { q: new Float32Array(72), p: new Float32Array(15), c: 0 }; this.tmp = { q: new Float32Array(72), p: new Float32Array(15), c: 0 }; this.tmp2 = { q: new Float32Array(72), p: new Float32Array(15), c: 0 };
    this.pOff = new Float32Array(15); this.pVel = new Float32Array(15); this.pLast = new Float32Array(15); this.pLast2 = new Float32Array(15);
    this.size = 1; this.gp = V(); this.gait = 'idle'; this.t = 0; this.armT = 0; this.v = 0; this.sm = {}; this.fresh = 3; this.drop = 0; this.bob = V();
    this.limbs = [0, 1, 2, 3].map(() => ({ on: false, at: V(), out: V(), off: V(), offV: V(), vel: V(), was: V(), from: V(), t0: V(), tv: V(), u: 1 }));
    this.pos = V(); this.vel = V(); this.goal = V(); this.goalV = V(); this.yaw = 0; this.yawV = 0; this.was = V(); this.lean = V(); this.leanV = V(); this.ground = null; this.onFoot = null; this.clockWas = 0;
    this.k = Array.from({ length: 10 }, V); this.kq = Array.from({ length: 6 }, Q); this.sway = { value: V() };
    this.palm = [1, -1].map(s => { const m = (f, n) => { f.normalize(); n.addScaledVector(f, -n.dot(f)).normalize(); return new T.Matrix4().makeBasis(f, n, new T.Vector3().crossVectors(f, n)); }, v = (...a) => new T.Vector3(...a); return new T.Quaternion().setFromRotationMatrix(m(v(.12 * s, 0, 1), v(0, -1, 0)).multiply(m(v(.526 * s, -.851, 0), v(-.851 * s, -.526, 0)).transpose())); });
    for (const n of ['gown', 'hair']) { const mesh = this.meshes[n] || this.hair, m = mesh.material, was = m.onBeforeCompile, top = n === 'gown' ? '1.25' : '2.12', amt = n === 'gown' ? '.9' : '1.5'; m.onBeforeCompile = (sh, r) => { if (was) was.call(m, sh, r); sh.uniforms.uSway = this.sway; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSway;').replace('#include <skinning_vertex>', `#include <skinning_vertex>\n{float sw=max(0.,${top}-position.y);transformed+=uSway*sw*sw*${amt}*(.7+.3*sin(position.x*31.+position.z*23.));}`); }; m.customProgramCacheKey = () => 'sway' + n; }
  }
  // four-point smoothing through the recorded frames
  sample(n, t, o) {
    const c = this.clips[n], N = c.n, f = ((t * 30) % N + N) % N, i = Math.floor(f), u = f - i, a = (i + N - 1) % N, b = i % N, d = (i + 1) % N, e = (i + 2) % N, u2 = u * u, u3 = u2 * u, w0 = -.5 * u3 + u2 - .5 * u, w1 = 1.5 * u3 - 2.5 * u2 + 1, w2 = -1.5 * u3 + 2 * u2 + .5 * u, w3 = .5 * u3 - .5 * u2, q = c.q, p = c.p, A = a * 72, B = b * 72, D = d * 72, E = e * 72;
    for (let k = 0; k < 72; k += 4) { const s = (x, y) => q[x + k] * q[y + k] + q[x + k + 1] * q[y + k + 1] + q[x + k + 2] * q[y + k + 2] + q[x + k + 3] * q[y + k + 3] < 0 ? -1 : 1, sa = s(B, A) * w0, sd = s(B, D) * w2, se = s(B, E) * w3; let l = 0; for (let j = 0; j < 4; j++) { const v = q[A + k + j] * sa + q[B + k + j] * w1 + q[D + k + j] * sd + q[E + k + j] * se; o.q[k + j] = v; l += v * v; } l = 1 / Math.sqrt(l); for (let j = 0; j < 4; j++) o.q[k + j] *= l; }
    for (let k = 0; k < 15; k++) o.p[k] = p[a * 15 + k] * w0 + p[b * 15 + k] * w1 + p[d * 15 + k] * w2 + p[e * 15 + k] * w3; o.c = c.c[u < .5 ? b : d]; return o;
  }
  // a critically damped spring: x runs to zero without ever jerking
  static calm(x, v, half, dt) { const y = 2.77258872 / half * .5, e = Math.exp(-y * dt), j = v + x * y; return [e * (x + j * dt), e * (v - j * y * dt)]; }
  ease(name, to, half, dt) { const s = this.sm[name] || (this.sm[name] = [to, 0]); if (this.fresh) { s[0] = to; s[1] = 0; return to; } if (dt <= 0) return s[0]; const [x, v] = Creature.calm(s[0] - to, s[1], half, dt); s[0] = x + to; s[1] = v; return s[0]; }
  // where the mind says it is; the body follows with weight, and never jumps unless it was moved while unseen
  place(x, y, z, yaw, dt) {
    const g = this.group.position; if (this.fresh > 0 || Math.hypot(x - this.pos.x, z - this.pos.z) > 1.6) { this.pos.set(x, y, z); this.vel.set(0, 0, 0); this.goal.set(x, y, z); this.goalV.set(0, 0, 0); this.yaw = yaw; this.yawV = 0; this.fresh = Math.max(this.fresh, 1); }
    if (dt > 0) { const a = 1 - Math.exp(-dt * 14); this.goalV.x += ((x - this.goal.x) / dt - this.goalV.x) * a; this.goalV.z += ((z - this.goal.z) / dt - this.goalV.z) * a; this.goal.set(x, y, z); const half = (this.crawlT ? .07 : .11) * Math.sqrt(this.size);
      for (const c of ['x', 'z']) { const [e, w] = Creature.calm(this.pos[c] - this.goal[c], this.vel[c] - this.goalV[c], half, dt); this.pos[c] = e + this.goal[c]; this.vel[c] = w + this.goalV[c]; }
      { const [e, w] = Creature.calm(this.pos.y - y, this.vel.y, .12, dt); this.pos.y = e + y; this.vel.y = w; }
      let d = (this.yaw - yaw) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; const [e, w] = Creature.calm(d, this.yawV, this.crawlT ? .09 : .16, dt); this.yaw = yaw + e; this.yawV = w; }
    g.copy(this.pos); this.group.rotation.y = this.yaw;
  }
  update(dt) { this.clock += dt; this.solve(dt, false); }
  pose() { const d = Math.max(0, Math.min(.05, this.clock - this.clockWas)); this.solve(d, true); }
  change(to) { if (to === this.gait) return; const from = this.gait; this.gait = to; this.swap = true; if (to === 'crawl') this.t = 0; else if (to !== 'idle' && this.clips[to].V && this.clips[from].V) { // come in on the same foot
      const p = this.cur.p, c = this.clips[to]; let best = 1e9, bi = 0; for (let i = 0; i < c.n; i++) { let e = 0; for (const k of [3, 5, 6, 8]) e += (c.p[i * 15 + k] - p[k]) ** 2; e += (c.p[i * 15 + 4] - p[4]) ** 2 * 3 + (c.p[i * 15 + 7] - p[7]) ** 2 * 3; if (e < best) { best = e; bi = i; } } this.t = bi / 30; } }
  solve(dt, free) {
    this.clockWas = this.clock; const S = Math.sin, k = this.clock, sc = this.size, { L, G, X, cur, tmp, limbs, ix, k: K, kq: Kq } = this, g = this.gp.copy(this.group.position).multiplyScalar(1 / sc), ry = this.group.rotation.y, cy = Math.cos(ry), sy = Math.sin(ry), stepDt = Math.max(dt, 1e-4);
    const s = { jaw: this.ease('jaw', this.jaw, .07, dt), reach: this.ease('reach', this.reach, .22, dt), hy: this.ease('hy', this.headYaw, .16, dt), hp: this.ease('hp', this.headPitch, .18, dt), hr: this.ease('hr', this.headRoll, .28, dt), st: this.ease('st', this.stoop, .24, dt), tw: this.ease('tw', this.twitch, .10, dt), cr: this.ease('cr', this.crawlT, .20, dt) }; this.crawl = Math.abs(s.cr) < .002 ? 0 : s.cr;
    // how fast the body is really travelling, along the way it faces
    let sp = 0; if (!free && dt > 0 && !this.fresh) { sp = (g.x - this.was.x) / dt * sy + (g.z - this.was.z) / dt * cy; if (sp < 0) sp = Math.hypot(g.x - this.was.x, g.z - this.was.z) / dt * .5; } if (dt > 0) this.v += (sp - this.v) * (1 - Math.exp(-dt * 16)); const v = free ? 0 : this.v; if (!free) this.was.copy(g);
    // which recording
    let to = this.gait; if (this.crawlT > .5) to = 'crawl'; else if (v < (this.gait === 'idle' ? .10 : .05)) to = 'idle'; else if (v < (this.gait === 'creep' ? .68 : .60)) to = 'creep'; else if (v < (this.gait === 'stalk' ? 1.35 : 1.5)) to = 'walk'; else to = 'stalk';
    if (free && this.crawlT < .5) to = 'idle'; this.hold = (this.hold || 0) - dt; if (to !== this.gait && (this.hold <= 0 || to === 'crawl' || this.gait === 'crawl' || free)) { this.change(to); this.hold = .28; }
    const c = this.clips[this.gait]; let warp = 1, rate = 1; if (c.V) { const f = Math.max(.02, v) / c.V; rate = this.gait === 'crawl' ? Math.max(.30 + .30 * Math.min(1, v / 1.4), Math.min(2.4, f)) : Math.pow(f, f > 1 ? .62 : .75); warp = Math.max(.15, Math.min(1.7, f / rate)); warp = this.ease('warp', warp, .09, dt); }
    this.t += dt * rate; this.sample(this.gait, this.t, cur); this.armT += dt * .8;
    for (const j of [5, 8, 11, 14]) cur.p[j] *= warp;
    // changing from one recording to another: carry the difference over, its speed included, and let it fade
    const swap = this.swap && !this.fresh && dt > 0, half = this.gait === 'crawl' ? .15 : .24; this.swap = false;
    const log = (a, b, o) => { const e = Kq[0].copy(b).invert().premultiply(a), g1 = e.w < 0 ? -1 : 1, w = Math.min(1, e.w * g1), n = Math.sqrt(Math.max(1e-14, 1 - w * w)); return o.set(e.x, e.y, e.z).multiplyScalar(g1 * 2 * Math.acos(w) / n); };
    if (swap) { const h = dt * rate; this.sample(this.gait, this.t - h, tmp); this.sample(this.gait, this.t - h * 2, this.tmp2); for (const j of [5, 8, 11, 14]) { tmp.p[j] *= warp; this.tmp2.p[j] *= warp; } }
    for (let i = 0; i < 18; i++) { const q = L[i].fromArray(cur.q, i * 4), o = this.off[i], w = this.offV[i];
      if (swap) { log(this.last[i], Kq[1].fromArray(tmp.q, i * 4), o); log(this.last2[i], Kq[1].fromArray(this.tmp2.q, i * 4), w); w.subVectors(o, w).multiplyScalar(1 / dt).clampLength(0, 9); }
      if (this.fresh) { o.set(0, 0, 0); w.set(0, 0, 0); } if (dt > 0) for (const x of ['x', 'y', 'z']) { const r = Creature.calm(o[x], w[x], half, dt); o[x] = r[0]; w[x] = r[1]; }
      const a = o.length(); if (a > 1e-6) q.premultiply(Kq[2].setFromAxisAngle(K[9].copy(o).multiplyScalar(1 / a), a)); if (dt > 0) { this.last2[i].copy(this.last[i]); this.last[i].copy(q); } }
    const P = cur.p; for (let j = 0; j < 15; j++) { if (swap) { this.pOff[j] = this.pLast[j] - tmp.p[j]; this.pVel[j] = Math.max(-5, Math.min(5, (this.pOff[j] - (this.pLast2[j] - this.tmp2.p[j])) / dt)); } if (this.fresh) this.pOff[j] = this.pVel[j] = 0; if (dt > 0) { const r = Creature.calm(this.pOff[j], this.pVel[j], half, dt); this.pOff[j] = r[0]; this.pVel[j] = r[1]; } P[j] += this.pOff[j]; if (dt > 0) { this.pLast2[j] = this.pLast[j]; this.pLast[j] = P[j]; } }
    // arms held out in front of it, feeling for you
    if (s.reach > .002) { this.sample('arms', this.armT, tmp); const e = Math.min(1, s.reach) * (1 - Math.min(1, Math.max(0, s.cr))), w = e * e * (3 - 2 * e); for (const b of ['shL', 'elL', 'wrL', 'shR', 'elR', 'wrR']) L[ix[b]].slerp(Kq[1].fromArray(tmp.q, ix[b] * 4), w); }
    // things it does on purpose: breathing, looking, leaning its face down into yours
    const turn = (b, x, y, z, w = 1) => L[ix[b]].premultiply(Kq[3].setFromEuler(this.e.set(x * w, y * w, z * w))), up = 1 - Math.min(1, this.crawl), br = S(k * 1.75) * .018 + S(k * .61 + 1) * .010, st = s.st * up, tk = (f, a) => (S(k * f) * .6 + S(k * f * 1.618 + 2) * .4) * a;
    turn('spine', br + st * .16, 0, 0); turn('chest', br * 1.3 + st * .40, 0, tk(.45, .020)); turn('neck', -st * .05 + s.hp * .4, s.hy * .42, s.hr * .5 + tk(.7, .02)); turn('head', -st * 1.02 + s.hp * .6 + tk(5.1, s.tw * .7), s.hy * .55 + tk(6.3, s.tw * .7), s.hr * .5 + tk(7.7, s.tw)); { const c1 = Math.max(0, Math.min(1, s.cr)); if (c1 > 0) { turn('neck', -.18 * c1, 0, 0); turn('head', -.30 * c1, 0, S(k * 2.3) * .05 * c1); } }
    if (this.bent) this.joints(dt, turn);
    P[0] += tk(.37, .008) * up; P[1] -= st * .24; P[2] -= st * .10;
    // from the hips outward
    const chain = (i, p) => { if (p < 0) { G[i].copy(L[i]); X[i].set(P[0], P[1], P[2]); } else { G[i].copy(G[p]).multiply(L[i]); X[i].copy(this.rest[i]).applyQuaternion(G[p]).add(X[p]); } }; for (let i = 0; i < 18; i++) if (i !== 5) chain(i, this.par[i]);
    // feet, and on all fours the hands: put down once, and left there until lifted
    const fl = (x, z) => this.ground && !free ? this.ground(x * sc, z * sc) / sc : g.y, targets = K; let need = 0, arms = Math.max(0, Math.min(1, (s.cr - .02) * 1.12));
    for (let n = 0; n < 4; n++) { const F = limbs[n], o = 3 + n * 3, x = P[o], y = P[o + 1], z = P[o + 2]; if (n > 1 && arms <= 0) { F.on = false; F.fresh = 1; continue; }
      const T0 = targets[n].set(g.x + x * cy + z * sy, 0, g.z - x * sy + z * cy), anew = this.fresh || F.fresh || free || F.gy === undefined, gt = F.on && !anew ? F.fy : fl(T0.x, T0.z); if (anew) { F.gy = F.fy = gt; F.gv = 0; } else if (dt > 0) { const r = Creature.calm(F.gy - gt, F.gv, .055, dt); F.gy = r[0] + gt; F.gv = r[1]; } T0.y = y + F.gy; const con = cur.c >> n & 1; if (!con || v < .12) F.miss = false;
      if (this.fresh || F.fresh || free) { F.at.copy(T0); F.out.copy(T0); F.t0.copy(T0); F.tv.set(0, 0, 0); F.vel.set(0, 0, 0); F.off.set(0, 0, 0); F.offV.set(0, 0, 0); F.on = !!con; F.u = 1; F.fresh = 0; }
      else if (dt > 0) { F.tv.subVectors(T0, F.t0).multiplyScalar(1 / dt); F.t0.copy(T0); F.was.copy(F.out);
        const hand = (to, tv) => { F.off.copy(F.out).addScaledVector(F.vel, dt).sub(to); F.offV.copy(F.vel); if (tv) F.offV.sub(tv); F.offV.clampLength(0, 6); }, lim = v > .25 ? .22 + v * .03 : .13; let d = F.on ? Math.hypot(F.at.x - T0.x, F.at.z - T0.z) : 0;
        if (F.u < 1) { F.u = Math.min(1, F.u + dt / F.len); if (F.u >= 1) { F.on = true; F.at.copy(T0); F.fy = fl(F.at.x, F.at.z); hand(F.at); if (this.onFoot) this.onFoot(n, .55); } }
        else if (con && !F.on && !F.miss) { F.on = true; F.at.copy(F.out).addScaledVector(F.vel, Math.min(.05, dt * 3)); F.fy = fl(F.at.x, F.at.z); F.at.y = T0.y; hand(F.at); if (this.onFoot && v > .2) this.onFoot(n, 1); }
        else if (!con && F.on) { F.on = false; hand(T0, F.tv); }
        else if (F.on && d > lim) { if (v > .25) { F.on = false; F.miss = true; hand(T0, F.tv); } else if (limbs[n ^ 1].u >= 1 && limbs[n ^ 1].on) { F.from.copy(F.out); F.u = 1e-4; F.len = .46; F.on = false; F.off.set(0, 0, 0); F.offV.set(0, 0, 0); } }
        const h2 = this.gait === 'crawl' ? .045 : .075; for (const c2 of ['x', 'y', 'z']) { const r = Creature.calm(F.off[c2], F.offV[c2], h2, dt); F.off[c2] = r[0]; F.offV[c2] = r[1]; }
        if (F.u < 1) { const u = F.u, e = u * u * u * (u * (u * 6 - 15) + 10); F.out.lerpVectors(F.from, T0, e); F.out.y += 64 * (u * (1 - u)) ** 3 * .075; } else if (F.on) { F.at.y = T0.y; F.out.copy(F.at).add(F.off); } else F.out.copy(T0).add(F.off);
        F.vel.subVectors(F.out, F.was).multiplyScalar(1 / dt); }
      if (n < 2) { const H = K[4].copy(X[ix[n ? 'hipR' : 'hipL']]); const dx = F.out.x - g.x, dz = F.out.z - g.z, lx = dx * cy - dz * sy, lz = dx * sy + dz * cy, ly = F.out.y - g.y, r = Math.hypot(lx - H.x, lz - H.z), R = 1.028, mx = Math.sqrt(Math.max(.05, R * R - r * r)); need = Math.max(need, H.y - ly - mx); } }
    { need = Math.min(.30, need); const [x, w] = Creature.calm(this.drop - Math.max(0, need), this.dropV || 0, .07, dt || .001); this.drop = free ? 0 : x + Math.max(0, need); this.dropV = w; if (this.drop > .001) for (let i = 0; i < 18; i++) X[i].y -= this.drop; }
    const bendTo = (a, b, c, F, w, pw, px, py, pz) => { // two bones and a target
      const A = X[a], dx = F.out.x - g.x, dz = F.out.z - g.z, H = K[4].set(dx * cy - dz * sy, F.out.y - g.y, dx * sy + dz * cy).sub(A), l1 = this.rest[b].length(), l2 = this.rest[c].length(), D = Math.min(H.length(), (l1 + l2) * .996), d = K[5].copy(H).normalize(), knee = K[6].copy(X[b]).sub(A); if (pw > 0) { knee.normalize(); knee.lerp(K[7].set(px, py, pz).normalize(), pw); } knee.addScaledVector(d, -knee.dot(d)); if (knee.lengthSq() < 1e-6) knee.set(0, 0, 1); knee.normalize(); const ca = Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D))), J = K[7].copy(d).multiplyScalar(l1 * ca).addScaledVector(knee, l1 * Math.sqrt(1 - ca * ca)), E = K[8].copy(d).multiplyScalar(D);
      const q1 = Kq[0].setFromUnitVectors(K[9].copy(this.rest[b]).applyQuaternion(G[a]).normalize(), K[6].copy(J).normalize()); if (w < 1) q1.slerp(Kq[5].identity(), 1 - w); G[a].premultiply(q1); X[b].copy(this.rest[b]).applyQuaternion(G[a]).add(A); G[b].premultiply(q1); const q2 = Kq[1].setFromUnitVectors(K[9].copy(this.rest[c]).applyQuaternion(G[b]).normalize(), K[6].copy(E).add(A).sub(X[b]).normalize()); if (w < 1) q2.slerp(Kq[5].identity(), 1 - w); G[b].premultiply(q2); X[c].copy(this.rest[c]).applyQuaternion(G[b]).add(X[b]); };
    const c0 = Math.min(1, Math.max(0, arms)), cw = c0 * c0 * (3 - 2 * c0); const kb = this.bent ? this.bent.knee.x : 0, kp = Math.max(cw, Math.min(1, Math.abs(kb))), kz = .9 - 1.9 * kb, ky = .35 - .25 * kb; bendTo(ix.hipL, ix.knL, ix.anL, limbs[0], 1, kp, .55, ky, kz); bendTo(ix.hipR, ix.knR, ix.anR, limbs[1], 1, kp, -.55, ky, kz);
    if (cw > 0) { const eb = this.bent ? this.bent.elbow.x : 0, ex = .8 - 1.1 * eb, ey = .35 + .75 * eb, ez = -.35 + .9 * eb; bendTo(ix.shL, ix.elL, ix.wrL, limbs[2], cw, 1, ex, ey, ez); bendTo(ix.shR, ix.elR, ix.wrR, limbs[3], cw, 1, -ex, ey, ez); for (const [w, sd, F] of [['wrL', 1, limbs[2]], ['wrR', -1, limbs[3]]]) { const lift = Math.min(1, Math.max(0, (F.out.y - g.y - .075) / .17)); G[ix[w]].slerp(Kq[3].copy(this.palm[sd > 0 ? 0 : 1]).premultiply(Kq[4].setFromAxisAngle(K[9].set(1, 0, 0), .15 + lift * .9)), cw); } for (const [a, F] of [['anL', limbs[0]], ['anR', limbs[1]]]) G[ix[a]].slerp(Kq[3].setFromAxisAngle(K[9].set(1, 0, 0), .75 + Math.min(1, Math.max(0, (F.out.y - g.y - .16) / .15)) * .5), cw); }
    if (this.grip && this.grip.w > .001) { const q = this.grip, w = q.w; for (const [a, b, c, f, n] of [['shL', 'elL', 'wrL', 'fiL', 0], ['shR', 'elR', 'wrR', 'fiR', 1]]) { const sd = n ? -1 : 1, wr = ix[c], t = q.p[n]; bendTo(ix[a], ix[b], wr, { out: { x: t.x / sc, y: t.y / sc, z: t.z / sc } }, w, .8, sd * .9, .15, -.45);
      const dx = q.to.x / sc - t.x / sc, dy = q.to.y / sc - t.y / sc, dz = q.to.z / sc - t.z / sc, D = K[4].set(dx * cy - dz * sy, dy, dx * sy + dz * cy).normalize(), h = K[5].copy(this.rest[ix[f]]).applyQuaternion(G[wr]).normalize(), q4 = Kq[0].setFromUnitVectors(h, D); if (w < 1) q4.slerp(Kq[5].identity(), 1 - w); G[wr].premultiply(q4); } }
    // hand it to the bones
    const B = this.bones; for (let i = 0; i < 18; i++) { if (i === 5) continue; const p = this.par[i], b = B[this.order[i]]; if (p < 0) { b.position.copy(X[0]); b.quaternion.copy(G[0]); } else b.quaternion.copy(Kq[3].copy(G[p]).invert().multiply(G[i])); }
    { const gp = this.gape; { const sk = this.bent ? this.bent.jaw : null; B.jaw.quaternion.setFromEuler(this.e.set(s.jaw * (.52 + .20 * gp), sk ? sk.y : 0, s.jaw * .05 + (sk ? sk.z : 0))); } const r = B.jaw.userData.rest, o = Math.max(0, s.jaw - .25); B.jaw.position.set(r.x, r.y - o * (.072 + .060 * gp), r.z + o * (.020 - .010 * gp)); }
    for (const [f, sd] of [['fiL', 1], ['fiR', -1]]) B[f].quaternion.copy(this.curl(sd, (.16 - s.reach * .30 + S(k * 1.9 + sd * 2) * .10 + S(k * 4.3 + sd) * .05 * (.4 + s.reach)) * (1 - cw) - .20 * cw + (this.grip ? this.grip.w * this.grip.curl : 0) + (this.bent ? this.bent.finger.x + .22 * S(k * 11 + sd) * Math.abs(this.bent.finger.x) : 0)));
    // bells, hair and hem lag behind the body
    if (dt > 0) { const h = X[ix.chest], wx = g.x + h.x * cy + h.z * sy, wz = g.z - h.x * sy + h.z * cy; if (this.fresh || free) { this.lean.set(0, 0, 0); this.leanV.set(0, 0, 0); } else { const vx = (wx - this.bob.x) / stepDt, vz = (wz - this.bob.z) / stepDt, ax = -(vx * cy - vz * sy) * .10, az = -(vx * sy + vz * cy) * .10; let left = Math.min(dt, .05); while (left > 1e-5) { const q = Math.min(left, .008); left -= q; this.leanV.x += ((ax - this.lean.x) * 60 - this.leanV.x * 5) * q; this.leanV.z += ((az - this.lean.z) * 60 - this.leanV.z * 5) * q; this.lean.addScaledVector(this.leanV, q); } this.lean.clampLength(0, .42); } this.bob.set(wx, 0, wz); this.sway.value.copy(this.lean);
      this.bells.forEach((b, i) => b.children[0] && b.rotation.set(-this.lean.z * 1.5 + S(k * 3.1 + i) * .05, 0, this.lean.x * 1.5 + S(k * 2.7 + i * 2) * .05)); }
    if (this.more) this.others(dt, free, cw, v, cy, sy, fl);
    if (this.fresh && !free) this.fresh--;
  }
  // ---------------------------------------------------------------- what it turns into
  // Each bell that falls lets it grow. n is how many have gone, 0 to 11.
  setForm(n, size) {
    this.form = n; this.size = size; this.group.scale.setScalar(size); this.gape = [0, 0, .15, .3, .45, .6, .75, .9, 1, 1.1, 1.2, 1.2][n]; this.fresh = Math.max(this.fresh, 3);
    if (!this.teeth) this.growTeeth(); const k = [0, .25, .5, .8, 1.05, 1.3, 1.5, 1.7, 1.9, 2.1, 2.3, 2.3][n]; this.teeth.forEach(t => { t.visible = k > t.userData.from; t.scale.set(1 + k * .18, t.userData.len * k, 1 + k * .18); });
    this.gullet.visible = n >= 2; this.xeyes.forEach((e, i) => { e.visible = n >= [4, 4, 5, 6, 7, 8, 9, 9][i]; }); for (const m of this.stitch) m.visible = n < 5;
    const face = n >= 8 && window.SCANS; if (face && !this.face) this.growFace(); if (this.face) for (const m of [this.face, ...this.sewn]) m.visible = !!face;
    const arms = n >= 6; if (arms && !this.more) this.growArms(); if (this.more) for (const a of this.more) for (const m of a.mesh) m.visible = arms;
  }
  growTeeth() { // long, wet, too many; rooted where the stitches were
    const mat = this.toothMat = new T.MeshStandardMaterial({ color: 0xb9a57c, roughness: .24, metalness: 0 }), root = new T.Color(0x4a160c), tip = new T.Color(0xd8c9a0); mat.vertexColors = true; this.teeth = []; let q = 5; const R = () => (q = q * 16807 % 2147483647) / 2147483647;
    const cone = (w, l, bend) => { const g = new T.CylinderGeometry(.0004, w, l, 7, 6), p = g.attributes.position, c = new Float32Array(p.count * 3), t = new T.Color(); g.translate(0, l / 2, 0); for (let i = 0; i < p.count; i++) { const u = p.getY(i) / l; p.setZ(i, p.getZ(i) - bend * u * u * l); t.copy(root).lerp(tip, Math.min(1, u * 2.4)); c.set([t.r, t.g, t.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
    const A = this.bones.head.userData.at, B = this.bones.jaw.userData.at;
    for (let row = 0; row < 3; row++) for (let i = 0; i < 13 - row * 2; i++) { const n = 13 - row * 2, u = (i + .5) / n * 2 - 1 + (R() - .5) * .06, x = u * (.050 - row * .006), z = .127 - x * x * 14 - row * .013, y = 2.0215 + x * x * 3.2, long = .60 + R() * .7;
      for (const up of [1, 0]) { const m = new T.Mesh(cone(.0030 + R() * .0012, .030, .25 + R() * .3), mat); m.userData = { from: row * .7, len: long * (1 - row * .18) * (Math.abs(u) > .35 && Math.abs(u) < .6 ? 1.5 : 1) }; const at = up ? A : B; m.position.set(x - at[0], (up ? y + .006 : y - .016) - at[1], z - at[2] - (up ? 0 : .004)); m.rotation.set((up ? Math.PI : 0) + (R() - .5) * .35 + (up ? .10 : .10), 0, (R() - .5) * .30 - u * .18 * (up ? -1 : 1)); m.castShadow = false; this.bones[up ? 'head' : 'jaw'].add(m); this.teeth.push(m); } }
    // eyes that were not there before
    this.xeyes = []; const eg = new T.SphereGeometry(.0185, 16, 12), A2 = A; const lid = new T.MeshStandardMaterial({ color: 0x4a2620, roughness: .45 }), ring = new T.TorusGeometry(.0180, .0052, 8, 20); for (const [x, y, z, k, a] of [[.024, 2.184, .1115, .62, .25], [-.021, 2.206, .1140, .52, -.2], [-.046, 2.184, .1040, .70, -.5], [.047, 2.206, .0890, .56, .6], [.002, 2.232, .1050, .80, 0], [-.041, 2.052, .0830, .58, -.75], [.040, 2.050, .0765, .50, .75], [-.058, 2.214, .0840, .46, -.8]]) { const h = new T.Group(), e = new T.Mesh(eg, this.eyeMat), t = new T.Mesh(ring, lid); h.position.set(x - A2[0], y - A2[1], z - A2[2] - .006 * k); h.rotation.set(y > 2.1 ? -(y - 2.14) * 2.6 : .15, a, 0, 'YXZ'); h.scale.setScalar(k); t.position.z = .0085; t.scale.set(1, .82, 1); t.rotation.z = a; h.add(e, t); const s = new T.Sprite(this.glowMat); s.scale.setScalar(.05); s.position.z = .034; h.add(s); this.bones.head.add(h); this.xeyes.push(h); }
    // nothing but dark behind the tongue, however far it opens
    const dark = this.gullet = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshBasicMaterial({ color: 0x020000 })); dark.scale.set(.040, .075, .046); dark.position.set(0 - A2[0], 1.985 - A2[1], .012 - A2[2]); this.bones.head.add(dark);
  }
  // Every joint in here is a stiff spring: it goes in one crack, overshoots, and rings. Laid over the recorded movement, at every frame.
  joints(dt, turn) {
    const B = this.bent; if (B.q.length && dt > 0) { B.t += dt; while (B.q.length && B.t >= B.q[0][0]) { const [, set, loud] = B.q.shift(); for (const [n, x, y, z] of set) { const j = B[n]; j.tx = x; j.ty = y; j.tz = z; } if (this.onCrack && loud) this.onCrack(loud); } }
    for (const n in B) { const j = B[n]; if (!j || j.k === undefined) continue; const w = j.k, c = 2 * .30 * w; for (let i = 0, m = Math.max(1, Math.ceil(dt / .004)), h = dt / m; i < m && dt > 0; i++) { j.vx += (w * w * (j.tx - j.x) - c * j.vx) * h; j.vy += (w * w * (j.ty - j.y) - c * j.vy) * h; j.vz += (w * w * (j.tz - j.z) - c * j.vz) * h; j.x += j.vx * h; j.y += j.vy * h; j.z += j.vz * h; } if (j.bone && (j.x || j.y || j.z)) turn(j.bone, j.x, j.y, j.z); }
  }
  // shape: which way to break. n: in how many cracks. a: how far. hold: seconds until it goes back, 0 to stay
  contort(shape, n = 3, a = 1, hold = 2, gap = .13, side = Math.random() < .5 ? -1 : 1) {
    if (!this.bent) { this.bent = { q: [], t: 0 }; for (const b of ['spine', 'chest', 'neck', 'head', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR']) this.bent[b] = { bone: b, k: b === 'head' || b === 'neck' ? 62 : b === 'spine' || b === 'chest' ? 40 : 52 }; for (const b of ['knee', 'elbow', 'jaw', 'finger']) this.bent[b] = { k: 46 }; for (const b in this.bent) if (this.bent[b].k) Object.assign(this.bent[b], { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 0 }); }
    const B = this.bent, q = side, S = { under: [['neck', 0, 0, 1.0 * q], ['head', 0, 0, 2.05 * q]], owl: [['chest', 0, .35 * q, 0], ['neck', 0, 1.25 * q, 0], ['head', 0, 1.35 * q, .25 * q]], twist: [['spine', 0, .95 * q, 0], ['chest', .1, 1.05 * q, 0], ['neck', 0, -1.1 * q, 0], ['head', 0, -.80 * q, .5 * q]], arch: [['spine', -.62, 0, 0], ['chest', -.85, 0, 0], ['neck', -.55, 0, 0], ['head', -.60, 0, .2 * q], ['shL', .5, 0, .7], ['shR', .5, 0, -.7]], fold: [['spine', 0, 0, .55 * q], ['chest', .1, 0, .85 * q], ['neck', 0, 0, -.35 * q], ['head', 0, .3 * q, -1.75 * q]],
      wings: [['shL', .75, .3, 1.75], ['shR', .75, -.3, -1.75], ['elL', 1.9, 0, .3], ['elR', 1.9, 0, -.3], ['wrL', 1.3, 0, 0], ['wrR', 1.3, 0, 0], ['neck', .25, 0, 0], ['head', -.15, 0, .5 * q]], elbows: [['elL', 1.75, 0, 0], ['elR', 1.75, 0, 0], ['wrL', -1.2, 0, .3], ['wrR', -1.2, 0, -.3], ['finger', -.55, 0, 0], ['head', .1, 0, .7 * q]], knees: [['knee', 1, 0, 0], ['elbow', 1, 0, 0], ['chest', -.2, 0, .2 * q]], jaw: [['jaw', 0, .22 * q, .55 * q], ['head', 0, 0, -.35 * q]], crane: [['neck', .9, .2 * q, 0], ['head', -1.15, 0, .9 * q], ['chest', .35, 0, 0], ['shL', .2, 0, .5], ['shR', .2, 0, -.5]], none: [] }[shape] || [];
    const all = ['spine', 'chest', 'neck', 'head', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'knee', 'elbow', 'jaw', 'finger'], from = Object.fromEntries(all.map(b => [b, [B[b].tx, B[b].ty, B[b].tz]])), to = Object.fromEntries(all.map(b => [b, [0, 0, 0]])); for (const [b, x, y, z] of S) to[b] = b === 'knee' || b === 'elbow' ? [x, y, z] : [x * a, y * a, z * a];
    B.q = []; B.t = 0; let t = 0; for (let i = 1; i <= n; i++) { const f = Math.pow(i / n, .8); B.q.push([t, all.map(b => [b, ...[0, 1, 2].map(c => from[b][c] + (to[b][c] - from[b][c]) * f)]), shape === 'none' ? .45 : .5 + .5 * i / n]); t += gap * (.55 + Math.random() * .9); } B.shape = shape; if (hold > 0 && shape !== 'none') { t += hold; for (let i = 1; i <= 2; i++) { B.q.push([t, all.map(b => [b, ...to[b].map(v => v * (1 - i / 2))]), .6]); t += .09 + Math.random() * .08; } } return t;
  }
  straight(now) { if (!this.bent) return; const B = this.bent; B.q = []; for (const b in B) { const j = B[b]; if (j && j.k) { j.tx = j.ty = j.tz = 0; if (now) j.x = j.y = j.z = j.vx = j.vy = j.vz = 0; } } B.shape = 'none'; }
  bend(now) { const B = this.bent; if (!B) return; while (B.q.length > 2) B.q.shift(); if (B.q.length) for (const [n, x, y, z] of B.q.shift()[1]) { const j = B[n]; j.tx = j.x = x; j.ty = j.y = y; j.tz = j.z = z; } for (const b in B) { const j = B[b]; if (j && j.k) { if (now) { j.x = j.tx; j.y = j.ty; j.z = j.tz; } j.vx = j.vy = j.vz = 0; } } } // there all at once
  growFace() {
    const o = SCANS.mask, g = Creature.unpack(o), n = g.attributes.position.count, w = bytes(o.w), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = 4; si[i * 4 + 1] = 5; sw[i * 4] = 255 - w[i]; sw[i * 4 + 1] = w[i]; }
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); g.setAttribute('ed', new T.BufferAttribute(bytes(o.e), 1, true));
    const m = new T.MeshStandardMaterial({ map: Creature.faceMap, normalMap: Creature.faceNormal, roughness: .5, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uGore = Creature.gore; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ed;varying float vE;varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=ed;vR=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vE;varying vec3 vR;' + 'uniform float uGore;' + NOISE).replace('#include <map_fragment>', `#include <map_fragment>
        float a=n3(vR*150.),b=n3(vR*520.),c=n3(vR*60.);if(vE+.35*(a-.5)<.10)discard;float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(vec3(l)*vec3(1.02,.98,.80),diffuseColor.rgb,.30)*(.62+.35*a);
        float vn=1.-smoothstep(.0,.09,abs(n3(vR*vec3(70.,40.,70.)+c*2.)-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.14,.12,.17),vn*.40);float rd=smoothstep(.75,.12,vE+.5*(a-.5))+smoothstep(.62,.8,c)*.5;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.012,.008)*(.5+b),clamp(rd,0.,1.)*.9);float gm=(1.-smoothstep(.02,.085,length((vR-vec3(0.,2.0,.11))*vec3(1.,.8,1.))))*uGore;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.008,.006),clamp(gm*1.4-.3*b,0.,1.));rd=max(rd,gm);`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.52,.20,clamp(rd,0.,1.));'); };
    const f = new T.SkinnedMesh(g, m); f.bind(this.skeleton, new T.Matrix4()); f.frustumCulled = false; f.castShadow = false; f.receiveShadow = true; this.group.add(f); this.face = f; this.sewn = []; const A = this.bones.head.userData.at, B = this.bones.jaw.userData.at;
    o.st.forEach(([x, y, z, w], i) => { const j = w > .5, at = j ? B : A, q = Math.atan2(y - 2.09, x), t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-.009, 0, -.004], [-.004, 0, .002], [.004, 0, .003], [.011, 0, -.005]].map(p => new T.Vector3(...p))), 6, .0010, 4), this.red); t.position.set(x - at[0], y - at[1], z - at[2] + .001); t.rotation.set(0, x * 9, q + (i % 3 - 1) * .25); this.bones[j ? 'jaw' : 'head'].add(t); this.sewn.push(t); });
  }
  growArms() { // a second pair, from under the first
    const D = window.CREATURE, ids = n => D.bones.findIndex(b => b[0] === n), Q = () => new T.Quaternion(), V = () => new T.Vector3(); this.more = [];
    for (const side of ['L', 'R']) {
      const names = ['sh', 'el', 'wr', 'fi'].map(n => n + side), old = names.map(ids), sd = side === 'L' ? 1 : -1, list = this.skeleton.bones.slice(), bones = names.map((n, i) => { const b = new T.Bone(); b.name = n + '2'; b.position.copy(this.bones[n].userData.rest); list[old[i]] = b; return b; });
      const off = new T.Vector3(-.075 * sd, -.30, -.045); bones[0].position.add(off); this.bones.chest.add(bones[0]); bones[0].add(bones[1]); bones[1].add(bones[2]); bones[2].add(bones[3]);
      const sk = new T.Skeleton(list, this.skeleton.boneInverses.map(m => m.clone())), mesh = [];
      for (const src of [this.meshes.body, this.meshes['hand' + side]]) { const g = src.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, own = new Uint8Array(si.count); for (let i = 0; i < si.count; i++) { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const x = sw.getComponent(i, k); if (x > w) { w = x; b = si.getComponent(i, k); } } own[i] = old.includes(b) ? 1 : 0; } const ia = g.index.array, out = []; for (let i = 0; i < ia.length; i += 3) if (own[ia[i]] && own[ia[i + 1]] && own[ia[i + 2]]) out.push(ia[i], ia[i + 1], ia[i + 2]); if (!out.length) continue; const g2 = new T.BufferGeometry(); for (const n in g.attributes) g2.setAttribute(n, g.attributes[n]); g2.setIndex(out); const m = new T.SkinnedMesh(g2, this.skin); m.bind(sk, new T.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.group.add(m); mesh.push(m); this.meshes['more' + side + mesh.length] = m; }
      this.more.push({ sd, bones, mesh, root: this.bones['sh' + side].userData.rest.clone().add(off), l: [this.bones['el' + side].userData.rest.clone(), this.bones['wr' + side].userData.rest.clone()], at: V(), from: V(), out: V(), u: 1, len: .2, fresh: 1, t: V() });
    }
  }
  others(dt, free, cw, v, cy, sy, fl) {
    const { X, G, ix, k: K, kq: Kq } = this, g = this.gp, c = ix.chest, S = Math.sin, t = this.clock;
    this.more.forEach((A, n) => { const o = this.more[1 - n], P = K[0].copy(A.root).applyQuaternion(G[c]).add(X[c]);
      // on all fours: another two feet, each stepping when it has been left behind
      const tx = P.x + A.sd * .34, tz = P.z - .10 + Math.min(.55, v * .13), T0 = K[1].set(g.x + tx * cy + tz * sy, 0, g.z - tx * sy + tz * cy); T0.y = fl(T0.x, T0.z) + .075;
      if (A.fresh || this.fresh || free) { A.at.copy(T0); A.out.copy(T0); A.u = 1; A.fresh = 0; } else if (dt > 0) { const d = Math.hypot(A.at.x - T0.x, A.at.z - T0.z); if (A.u >= 1 && d > .20 + Math.min(.32, v * .10) && (o.u > .55 || d > .9)) { A.u = 0; A.from.copy(A.out); A.len = Math.max(.085, .24 - v * .035); } if (A.u < 1) { A.u = Math.min(1, A.u + dt / A.len); const e = A.u * A.u * (3 - 2 * A.u); A.at.copy(T0); A.at.x += (cy * 0 + sy) * v * .05; A.at.z += cy * v * .05; A.out.lerpVectors(A.from, A.at, e); A.out.y += S(A.u * Math.PI) * .13; if (A.u >= 1 && this.onFoot) this.onFoot(2 + n, .6); } else A.out.copy(A.at); }
      const dx = A.out.x - g.x, dz = A.out.z - g.z, H = K[2].set(dx * cy - dz * sy, A.out.y - g.y, dx * sy + dz * cy);
      // upright: held in front of the belly, never still, or reaching with the rest of it
      const re = this.sm.reach ? this.sm.reach[0] : 0, U = K[3].set(A.sd * (.20 + .10 * re + .03 * S(t * 1.3 + n * 2)), P.y - .42 + .34 * re + .05 * S(t * 1.9 + n), P.z + .34 + .40 * re + .05 * S(t * 2.3 + n * 3)); H.lerp(U, 1 - cw).sub(P);
      const l1 = A.l[0].length(), l2 = A.l[1].length(), D = Math.max(.2, Math.min(H.length(), (l1 + l2) * .995)), d = K[4].copy(H).normalize(), pole = K[5].set(A.sd * .9, .10 + .5 * cw, -.55); pole.addScaledVector(d, -pole.dot(d)).normalize(); const ca = Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D))), J = K[6].copy(d).multiplyScalar(l1 * ca).addScaledVector(pole, l1 * Math.sqrt(1 - ca * ca)), E = K[7].copy(d).multiplyScalar(D);
      const q0 = Kq[0].copy(G[c]), q1 = Kq[1].setFromUnitVectors(K[8].copy(A.l[0]).applyQuaternion(q0).normalize(), K[9].copy(J).normalize()).multiply(q0), q2 = Kq[2].setFromUnitVectors(K[8].copy(A.l[1]).applyQuaternion(q1).normalize(), K[9].copy(E).sub(J).normalize()).multiply(q1), q3 = Kq[3].copy(q2).slerp(Kq[4].copy(this.palm[n]).premultiply(Kq[5].setFromAxisAngle(K[8].set(1, 0, 0), .15 + (A.u < 1 ? S(A.u * Math.PI) * .7 : 0))), cw);
      A.bones[3].quaternion.copy(this.curl(A.sd, .15 + S(t * 2.1 + n * 2) * .14 - .3 * cw)); A.bones[2].quaternion.copy(q2).invert().multiply(q3); A.bones[1].quaternion.copy(q1).invert().multiply(q2); A.bones[0].quaternion.copy(q0).invert().multiply(q1); });
  }
  curl(side, a) { return this.qb.setFromAxisAngle(this.ax.set(0, 0, -side), a); }
}
Creature.gore = { value: 0 }; Creature.NOISE = NOISE; Creature.geometry = geometry; Creature.skinMaterial = skinMaterial;
// a mesh packed as 16-bit positions
Creature.unpack = o => { const q = new Uint16Array(bytes(o.p).buffer), P = new Float32Array(q.length); for (let i = 0; i < q.length; i++) { const k = i % 3; P[i] = o.lo[k] + q[i] / 65535 * (o.hi[k] - o.lo[k]); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bytes(o.n).buffer), 3, true)); if (o.u) g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(bytes(o.u).buffer), 2, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(o.i).buffer), 1)); return g; };
window.Creature = Creature;
})();
