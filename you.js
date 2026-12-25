// You, as the bathroom mirror sees you: a sculpted person in a hooded winter coat, holding the match.
(() => {
const T = THREE;
const NOISE = `
float yh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float yn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(yh(i),yh(i+vec3(1,0,0)),f.x),mix(yh(i+vec3(0,1,0)),yh(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(yh(i+vec3(0,0,1)),yh(i+vec3(1,0,1)),f.x),mix(yh(i+vec3(0,1,1)),yh(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 ybump(vec3 n,vec3 vp,float h){vec3 dx=dFdx(vp),dy=dFdy(vp);vec3 r1=cross(dy,n),r2=cross(n,dx);float d=dot(dx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-g);}`;
function material() {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .7 });
  m.userData.gore = { value: 0 }; m.onBeforeCompile = s => { s.uniforms.uGore = m.userData.gore;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 c4;varying vec4 vC;varying vec3 vR;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=c4;vR=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC;varying vec3 vR;uniform float uGore;float yB,yR;' + NOISE)
      .replace('#include <color_fragment>', `
        float id=vC.g*5.;vec3 p=vR;vec3 q=vec3(abs(p.x),p.y,p.z);float a=yn(p*70.),b=yn(p*260.),c=yn(p*900.);vec3 k;yB=0.;yR=.7;
        float skin=max(1.-smoothstep(.25,.55,id),smoothstep(3.45,3.75,id)*(1.-smoothstep(4.25,4.55,id)));
        float hair=smoothstep(.25,.55,id)*(1.-smoothstep(1.25,1.55,id)),scarf=smoothstep(2.45,2.75,id)*(1.-smoothstep(3.25,3.55,id)),legs=smoothstep(4.45,4.75,id);
        // wool coat
        float wv=sin(p.y*1500.+p.x*700.)*sin(p.x*1500.-p.y*700.);k=vec3(.040,.050,.068)*(.8+.4*a)*(1.+.12*wv);yB=(b*.6+c*.5)*.0009;yR=.95;
        // scarf: knitted rib
        float an=atan(p.z+.018,p.x);float rib=sin(an*46.+p.y*120.);k=mix(k,vec3(.20,.045,.040)*(.72+.3*rib+.25*b),scarf);yB=mix(yB,(rib*.5+c*.5)*.0012,scarf);
        k=mix(k,vec3(.050,.042,.036)*(.7+.6*a),legs);
        float st=sin((p.x*1.2+p.y*.35)*2100.+a*6.);k=mix(k,vec3(.055,.030,.018)*(.75+.5*st*.5+.4*b),hair);yB=mix(yB,st*.0004,hair);yR=mix(yR,.42,hair);
        // skin
        vec3 sk=mix(vec3(.62,.40,.30),vec3(.70,.47,.36),a);
        float ch=1.-smoothstep(.012,.034,length((q-vec3(.036,1.588,.070))*vec3(1.,1.1,.8)));sk=mix(sk,vec3(.64,.27,.21),ch*.40);
        float no=1.-smoothstep(.006,.020,length(p-vec3(0.,1.588,.104)));sk=mix(sk,vec3(.66,.27,.21),no*.45);
        vec2 l=vec2(p.x/.0225,(p.y-1.5598)/.0098);float lip=(1.-smoothstep(.72,1.02,length(l)))*step(.07,p.z);sk=mix(sk,vec3(.40,.135,.115),lip*.8);
        float br=(1.-smoothstep(.0022,.0056,abs(q.y-(1.6415+.010*(1.-pow((q.x-.032)/.021,2.))-.0045))))*smoothstep(.009,.015,q.x)*(1.-smoothstep(.046,.053,q.x))*step(.04,p.z);sk=mix(sk,vec3(.060,.034,.022),br*(.55+.45*yn(p*vec3(1400.,500.,500.))));
        float un=1.-smoothstep(.004,.015,length((q-vec3(.030,1.6085,.082))*vec3(.55,1.3,.6)));sk=mix(sk,vec3(.36,.17,.16),un*.5);
        yB=mix(yB,(b*.3+c*.3)*.00012,skin);k=mix(k,sk,skin);yR=mix(yR,mix(.50,.34,lip),skin);
        // eyes
        vec3 e=q-vec3(.0305,1.6210,.0665);float r=length(e);float ey=(1.-smoothstep(.01262,.01290,r))*step(0.,e.z)*step(p.z,.09);
        vec2 g=vec2(e.x*sign(p.x)+.0004,e.y-.0002);float ir=length(g);vec3 ec=mix(vec3(.56,.50,.46),vec3(.50,.26,.22),smoothstep(.006,.0125,ir)*.6);
        ec=mix(ec,mix(vec3(.10,.085,.055),vec3(.030,.030,.026),smoothstep(.0035,.0058,ir)),1.-smoothstep(.0055,.0060,ir));ec=mix(ec,vec3(.003),1.-smoothstep(.0029,.0033,ir));
        ec*=mix(.42,1.,smoothstep(.0055,.0010,e.y));k=mix(k,ec,ey);yB*=1.-ey;yR=mix(yR,.07,ey);
        float ls=(1.-smoothstep(.0002,.0011,abs(r-.0134)))*(1.-ey)*step(-.0005,e.y)*(1.-smoothstep(.0052,.0062,abs(e.y)))*step(.074,p.z);k=mix(k,vec3(.05,.025,.02),ls*.6);
        diffuseColor.rgb=k*(.22+.78*vC.r);
        if(uGore>0.){float gd=length((p-vec3(.03,1.20,.10))*vec3(1.,.75,1.)),gw=smoothstep(.42,.60,yn(p*vec3(11.,6.,11.))*.8+.75*(1.-smoothstep(.06,.46,gd))+max(0.,uGore-1.)*.42)*min(1.,uGore);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.0030,.0024)*(.35+1.1*b),gw*.95);yR=mix(yR,.20+.22*a,gw);float hole=(1.-smoothstep(.055,.105,gd+.05*(a-.5)+.03*(b-.5)))*step(0.,p.z)*step(.99,uGore)*step(uGore,1.01);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.10,.004,.004),vec3(.34,.03,.025),yn(p*vec3(90.,40.,90.))),hole);yR=mix(yR,.10,hole);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=yR;')
      .replace('#include <normal_fragment_maps>', 'normal=ybump(normal,-vViewPosition,yB);');
  };
  return m;
}
window.You = { material, build(flameMat) {
  const g = new T.Group(), body = new T.Group(), m = material(); body.rotation.y = Math.PI; g.add(body); // the sculpt faces +z, the camera looks down -z
  for (const k in YOU) { const me = new T.Mesh(Creature.geometry(YOU[k]), m); me.receiveShadow = false; body.add(me); }
  const stick = new T.Mesh(new T.CylinderGeometry(.0014, .0014, .066, 6).translate(0, .026, 0), new T.MeshStandardMaterial({ color: 0xb89a68, roughness: .9 })); stick.position.set(.150, 1.480, -.360); stick.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-.30, .92, -.25).normalize()); g.add(stick);
  const f = flameMat.clone(); f.uniforms = flameMat.uniforms; f.depthTest = true; f.side = T.DoubleSide; const fl = new T.Mesh(new T.PlaneGeometry(.050, .078).translate(0, .030, 0), f); fl.position.set(.150 - .018, 1.480 + .056, -.360 - .015); g.add(fl);
  g.userData = { stick, flame: fl, body }; return g;
} };
})();
