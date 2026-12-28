'use strict';
const T=THREE, TEST=location.hash.includes('test'), $=id=>document.getElementById(id);
let tohum=7;const R=(a,b)=>a+(tohum=(tohum*16807)%2147483647)/2147483647*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), yumusak=t=>t*t*(3-2*t);

/* ---------- çizici ---------- */
const ren=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
let oran=Math.min(devicePixelRatio||1,1.5);
document.body.prepend(ren.domElement);
const scene=new T.Scene(), cam=new T.PerspectiveCamera(65,2,1,6000);

/* ---------- ortak gökyüzü ve atmosfer ---------- */
const GUNES=new T.Vector3(.56,.27,-.78).normalize();
const U={t:{value:0},gunes:{value:GUNES},balGolge:{value:new T.Vector4(0,0,0,0)}};
const GOK=`
uniform vec3 gunes;
vec3 gok(vec3 d){
  float h=d.y, s=max(dot(d,gunes),0.0);
  vec3 ufuk=vec3(.60,.79,.98), orta=vec3(.34,.62,.96), tepe=vec3(.11,.34,.80);
  vec3 c=mix(ufuk,orta,smoothstep(0.0,.20,h));
  c=mix(c,tepe,smoothstep(.16,.75,h));
  c=mix(c,vec3(.62,.80,.95),smoothstep(0.0,-.25,h));
  c=mix(c,vec3(1.0,.86,.70),pow(s,6.0)*.34*(1.0-smoothstep(0.0,.45,abs(h))*.5));
  c+=vec3(1.0,.66,.28)*pow(s,70.0)*.34+vec3(1.0,.90,.66)*pow(s,300.0)*.4;
  return c;
}
vec3 atmosfer(vec3 renk,vec3 yon,float uzak,float sis){
  float f=(1.0-exp(-pow(uzak*.00165,1.35)))*sis;
  vec3 d=normalize(vec3(yon.x,max(yon.y,0.015),yon.z));
  return mix(renk,gok(d),clamp(f,0.0,.96));
}`;

/* gökyüzü kubbesi */
const gokM=new T.Mesh(new T.SphereGeometry(4000,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:GOK+`uniform float t;varying vec3 d;
  float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float gur(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.0),f.x),f.y);}
  void main(){vec3 n=normalize(d);vec3 c=gok(n);float s=max(dot(n,gunes),0.0);
   if(n.y>0.02){vec2 p=n.xz/(n.y+.12);p=vec2(p.x*1.3+t*.004,p.y*3.2);
     float k=gur(p)*.55+gur(p*2.3)*.28+gur(p*5.1)*.17;
     c=mix(c,vec3(1.0,.96,.93),smoothstep(.58,.86,k)*.42*smoothstep(.02,.18,n.y));}
   c+=vec3(1.0,.95,.82)*smoothstep(.99935,.99965,s)*1.2;
   gl_FragColor=vec4(c,1.0);}`}));
gokM.renderOrder=-10;scene.add(gokM);

/* ---------- ortak yüzey malzemesi ---------- */
function mal(o={}){
  return new T.ShaderMaterial({uniforms:Object.assign({sis:{value:o.sis??1},parlak:{value:o.parlak??0},isik:{value:o.isik??0},kenar:{value:o.kenar??.25},ort:{value:1},doku:{value:o.doku??0},ton:{value:new T.Color(o.ton??0xffffff)}},U),
  side:o.side??T.FrontSide,vertexColors:true,
  vertexShader:`varying vec3 n,w,k;
  void main(){ vec4 p=vec4(position,1.0); vec3 m=normal;
  #ifdef USE_INSTANCING
   p=instanceMatrix*p; m=mat3(instanceMatrix)*m;
  #endif
   w=(modelMatrix*p).xyz; n=normalize(mat3(modelMatrix)*m); k=color;
   gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0);}`,
  fragmentShader:GOK+`uniform float sis,parlak,isik,kenar,doku,ort;uniform vec3 ton;varying vec3 n,w,k;
  float h3(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float g3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
  void main(){
   vec3 N=normalize(n); if(!gl_FrontFacing)N=-N;
   vec3 V=cameraPosition-w; float uzak=length(V); V/=uzak;
   vec3 L=normalize(vec3(.55,.68,.30));
   float d=smoothstep(-.25,.85,dot(N,L));
   vec3 golge=mix(vec3(.34,.37,.56),vec3(.55,.66,.86),N.y*.5+.5);
   vec3 taban=k*ton;
   if(doku>0.0){float yakin=1.0-smoothstep(110.0,320.0,uzak);float g=g3(w*.55)*.55+g3(w*1.7)*.45*yakin;taban*=1.0+(g-.5)*doku;}
   vec3 renk=taban*(golge+vec3(.66,.56,.42)*d);
   float fr=pow(1.0-max(dot(N,V),0.0),3.0);
   renk+=vec3(1.0,.76,.50)*fr*kenar*(.35+max(dot(N,gunes),0.0))+vec3(.35,.55,.85)*fr*kenar*.35;
   vec3 H=normalize(L+V); renk+=vec3(1.0,.95,.85)*pow(max(dot(N,H),0.0),70.0)*parlak;
   renk+=gok(reflect(-V,N))*fr*parlak*.6;
   renk=mix(renk,k*ton*1.15,isik);
   gl_FragColor=vec4(atmosfer(renk,-V,uzak,sis),ort);}`});
}
const M_DUNYA=mal({doku:.42}), M_PARLAK=mal({parlak:.55,kenar:.35,sis:.15}), M_ISIK=mal({isik:1,sis:.5});

/* ---------- geometri yardımcıları ---------- */
function boya(g,renk){
  if(g.index)g=g.toNonIndexed();
  const p=g.attributes.position,a=new Float32Array(p.count*3),c=new T.Color();
  for(let i=0;i<p.count;i++){ c.set(typeof renk==='function'?renk(p.getX(i),p.getY(i),p.getZ(i)):renk); a.set([c.r,c.g,c.b],i*3); }
  g.setAttribute('color',new T.BufferAttribute(a,3));return g;
}
function birlestir(list){
  const g=new T.BufferGeometry();
  for(const ad of['position','normal','color']){
    const n=list.reduce((t,q)=>t+q.attributes[ad].array.length,0),a=new Float32Array(n);let o=0;
    for(const q of list){a.set(q.attributes[ad].array,o);o+=q.attributes[ad].array.length;}
    g.setAttribute(ad,new T.BufferAttribute(a,3));
  }
  g.computeBoundingSphere();return g;
}
const tasi=(g,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz)));return g;};
const gurultu=(x,y,z)=>Math.sin(x*1.7+y*2.3)*.5+Math.sin(y*3.1+z*1.9)*.3+Math.sin(z*4.3+x*2.9)*.2;
function yumusat(g){const p=g.attributes.position,n=g.attributes.normal,m=new Map(),an=i=>p.getX(i).toFixed(2)+','+p.getY(i).toFixed(2)+','+p.getZ(i).toFixed(2);
  for(let i=0;i<p.count;i++){const k=an(i),v=m.get(k)||[0,0,0];v[0]+=n.getX(i);v[1]+=n.getY(i);v[2]+=n.getZ(i);m.set(k,v);}
  for(let i=0;i<p.count;i++){const v=m.get(an(i)),a=new T.Vector3(v[0],v[1],v[2]).normalize(),o=new T.Vector3(n.getX(i),n.getY(i),n.getZ(i)).lerp(a,.65).normalize();n.setXYZ(i,o.x,o.y,o.z);}return g;}
function puruzle(g,m,f){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+gurultu(x*f,y*f,z*f)*m;p.setXYZ(i,x*k,y*(1+gurultu(z*f,x*f,y*f)*m*.5),z*k);}g.computeVertexNormals();return g;}
const karistir=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),clamp(t,0,1));
function ekle(g,m,p=scene){const o=new T.Mesh(g,m);p.add(o);return o;}

/* ---------- su ---------- */
const su=ekle(new T.PlaneGeometry(9000,9000),new T.ShaderMaterial({uniforms:U,extensions:{derivatives:true},
  vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0);}',
  fragmentShader:GOK+`uniform float t;uniform vec4 balGolge;varying vec3 w;
  vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
  float gur(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
    float a=h2(mod(i,289.0)).x,b=h2(mod(i+vec2(1,0),289.0)).x,c=h2(mod(i+vec2(0,1),289.0)).x,d=h2(mod(i+1.0,289.0)).x;
    return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
  float yukseklik(vec2 p,float ince){
    float h=gur(p*.045+vec2(t*.10,t*.07))*1.6;
    h+=gur(p*.13+vec2(-t*.22,t*.16))*.7;
    h+=gur(p*.37+vec2(t*.45,-t*.3))*.22*ince;
    return h;}
  void main(){
    vec3 V=cameraPosition-w; float uzak=length(V); V/=uzak;
    float ince=1.0-smoothstep(90.0,260.0,uzak), e=.6;
    float h=yukseklik(w.xz,ince);
    float g=1.0-smoothstep(120.0,900.0,uzak);
    vec3 N=normalize(vec3((h-yukseklik(w.xz+vec2(e,0),ince))*g,e*1.15,(h-yukseklik(w.xz+vec2(0,e),ince))*g));
    float fr=.03+.97*pow(1.0-max(dot(N,V),0.0),5.0);
    float sig=gur(w.xz*.011)*.65+gur(w.xz*.031)*.35;
    vec3 derin=mix(vec3(.0,.33,.55),vec3(.02,.66,.68),smoothstep(.35,.75,sig));
    derin=mix(derin,vec3(.22,.86,.76),smoothstep(.66,.86,sig));
    derin*=.82+.3*(h/2.5);
    vec3 R=reflect(-V,N);R.y=abs(R.y);
    vec3 renk=mix(derin,gok(R),fr*.85);
    float s=max(dot(R,gunes),0.0);
    renk+=vec3(1.0,.86,.58)*(pow(s,260.0)*.8*(.25+g)+pow(s,30.0)*.10);
    if(balGolge.w>0.001){
      vec2 q=w.xz-balGolge.xy+vec2(N.x,N.z)*5.0;
      q*=.55;float govde=length(q/vec2(26.0,9.0));
      float kuyruk=length((q+vec2(33.0,0.0))/vec2(6.0,11.0));
      float boyun=length((q+vec2(24.0,0.0))/vec2(12.0,3.0));
      float yuzgec=length((q-vec2(4.0,0.0))/vec2(5.0,17.0));
      float m=max(max(1.0-smoothstep(.75,1.15,govde),1.0-smoothstep(.6,1.2,kuyruk)),max(1.0-smoothstep(.6,1.2,boyun),(1.0-smoothstep(.55,1.2,yuzgec))*.75));
      renk=mix(renk,vec3(.0,.10,.24),m*balGolge.w*.78);
    }
    { vec2 q=w.xz+vec2(24.0,13.0); float z=-q.y; float px=sin(z*.011)*14.0+sin(z*.027)*5.0;
      float pg=1.0-smoothstep(4.5,9.5,abs(q.x-px+N.x*4.0)); renk*=1.0-pg*.30; }
    { vec2 h=floor(w.xz*1.3);vec2 r=h2(mod(h,289.0));float yan=pow(max(dot(normalize(vec3(R.x,0.0,R.z)),normalize(vec3(gunes.x,0.0,gunes.z))),0.0),18.0);
      renk+=vec3(1.0,.9,.65)*step(.985,r.x)*yan*ince*max(0.0,sin(t*3.0+r.y*60.0))*.8; }
    gl_FragColor=vec4(atmosfer(renk,-V,uzak,.93),1.0);}`}));
su.rotation.x=-Math.PI/2;su.position.y=-30;

/* ---------- yol ---------- */
const yol=s=>Math.sin(s*.011)*14+Math.sin(s*.027)*5;
const KS=60,KN=30,BOY=KS*KN;

/* ---------- adalar ---------- */
function sakura(x,y,z,b,koyu){
  const l=[],gov=0x6e4440,egim=R(-.14,.14);b*=1.12;
  l.push(boya(tasi(new T.CylinderGeometry(.26*b,.6*b,3.2*b,7),x,y+1.5*b,z,0,0,egim),gov));
  for(const[k,m]of[[-1,.3],[1,-.3],[.2,1]])l.push(boya(tasi(new T.CylinderGeometry(.1*b,.22*b,2.4*b,5),x+k*.75*b-egim*b*3,y+3.3*b,z+m*.5*b,m*.45,0,-k*.8),gov));
  const tac=[[0,4.9,0,1.75],[-2.0,4.1,.4,1.2],[2.1,4.2,-.3,1.25],[.4,4.0,1.8,1.15],[-.5,4.2,-1.8,1.15],[1.0,5.9,.3,1.15],[-1.2,5.6,-.4,1.1],[1.6,4.9,1.2,1.0],[-1.5,4.8,1.3,.95],[-.1,6.4,-.2,.85],[2.9,3.6,.5,.7],[-2.9,3.5,-.3,.65]];
  for(const[a,h,c,r]of tac){
    const g=puruzle(new T.IcosahedronGeometry(r*b,2),.24,4.2/b),yx=x+a*b-egim*b*4,yy=y+h*b,yz=z+c*b;
    yumusat(g);tasi(g,yx,yy,yz,0,0,0,1,.74,1);
    l.push(boya(g,(px,py,pz)=>{const t=(py-(y+3.2*b))/(3.6*b)+gurultu(px*5,py*5,pz*5)*.38;return karistir(koyu?0xb52f78:0xd4488f,koyu?0xffa9d0:0xffe0ee,t);}));
  }
  return l;
}
function cam_(x,y,z,b){const l=[boya(tasi(new T.CylinderGeometry(.2*b,.3*b,1.4*b,6),x,y+.7*b,z),0x5d4037)];
  for(let k=0;k<3;k++)l.push(boya(tasi(puruzle(new T.ConeGeometry((1.5-k*.35)*b,2.2*b,9,2),.08,3),x,y+(1.9+k*1.05)*b,z),(px,py)=>karistir(0x17705f,0x5fd08a,(py-y)/(5*b))));return l;}
function adaGeo(yukseklik){
  const l=[],h=yukseklik,r=10;
  const govde=new T.CylinderGeometry(r*.92,r*1.12,h,22,7);
  const p=govde.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),
    k=1+Math.sin(a*5+y*.35)*.07+Math.sin(a*11-y*.8)*.05+gurultu(x*.5,y*.7,z*.5)*.09;p.setXYZ(i,x*k,y,z*k);}
  const g2=govde.toNonIndexed();g2.computeVertexNormals();yumusat(g2);tasi(g2,0,h/2,0);
  l.push(boya(g2,(x,y,z)=>{const kat=Math.sin(y*1.5+gurultu(x*.3,0,z*.3)*2);let c=karistir(0xb98d78,0xe9cdac,kat*.5+.5);
    if(y<1.6)c=new T.Color(0x6f6a72);else if(y>h-1.6-Math.max(0,gurultu(x,0,z))*2)c=new T.Color(0x58b85a);return c;}));
  const tepe=new T.SphereGeometry(r*.97,26,8,0,Math.PI*2,0,Math.PI/2);
  tasi(tepe,0,h-.3,0,0,0,0,1,.2,1);
  l.push(boya(puruzle(tepe,.06,.6),(x,y,z)=>karistir(0x3fa654,0xa6e36a,gurultu(x*.6,z*.6,y)*.8+.45)));
  for(let k=0;k<9;k++){const a=R(0,6.28),u=R(r*.95,r*1.25),b=R(.8,2.6);
    l.push(boya(tasi(puruzle(new T.IcosahedronGeometry(b,1),.3,1.4),Math.cos(a)*u,R(0,.6),Math.sin(a)*u),(x,y)=>karistir(0x6d6772,0xcdb6a0,y/3)));}
  const n=4+Math.floor(R(0,3));
  for(let k=0;k<n;k++){const a=k/n*6.28+R(-.3,.3),u=R(2,r*.7),b=R(.75,1.15),y=h-.3+Math.cos(u/r*1.45)*r*.19-.3;
    l.push(...(k%4===3?cam_(Math.cos(a)*u,y,Math.sin(a)*u,b*1.2):sakura(Math.cos(a)*u,y,Math.sin(a)*u,b,k%2)));}
  for(let k=0;k<14;k++){const a=R(0,6.28),u=R(1,r*.85),y=h-.3+Math.cos(u/r*1.45)*r*.19;
    l.push(boya(tasi(puruzle(new T.IcosahedronGeometry(R(.35,.8),1),.25,3),Math.cos(a)*u,y,Math.sin(a)*u,0,0,0,1,.7,1),k%3?0x49b85c:0xffb4d4));}
  return birlestir(l);
}
const adaTur=[adaGeo(7),adaGeo(11),adaGeo(16),adaGeo(5)], adalar=[];
const kopuk=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
  vertexShader:'varying vec2 v;varying vec3 w;void main(){v=uv;w=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0);}',
  fragmentShader:GOK+`uniform float t;varying vec2 v;varying vec3 w;void main(){
   vec2 p=v*2.0-1.0;float r=length(p),a=atan(p.y,p.x);
   float d=sin(a*13.0+t*.9)*.03+sin(a*7.0-t*.6)*.035+sin(a*29.0+t*1.7)*.015;
   float ic=smoothstep(.46,.56,r+d)*(1.0-smoothstep(.58,.76,r+d))*(.65+.35*sin(a*41.0+r*60.0-t*2.0));
   float sig=(1.0-smoothstep(.52,1.0,r+d))*.55;
   vec3 c=mix(vec3(.30,.90,.82),vec3(.96,1.0,1.0),clamp(ic*1.4,0.0,1.0));float al=max(ic*.8,sig);
   vec3 V=w-cameraPosition;float u=length(V);
   gl_FragColor=vec4(atmosfer(c,V/u,u,.93),al);}`});
for(let i=0;i<64;i++){
  const yan=i%2?1:-1, uzakta=i%4>=2;
  const x=yan*(uzakta?R(150,420):R(48,125)), z=160-i*34-R(0,20), b=uzakta?R(1.3,2.5):R(.75,1.3);
  const m=ekle(adaTur[(i*7+(i>>2))%4],M_DUNYA);m.position.set(x+yol(-z),-30,z);m.scale.set(b,b*R(.85,1.1),b);m.rotation.y=R(0,6.28);adalar.push(m);
  const k=ekle(new T.PlaneGeometry(40,40),kopuk);k.rotation.x=-Math.PI/2;k.position.set(m.position.x,-29.7,z);k.scale.set(b,b,1);k.renderOrder=1;
}
/* havada süzülen kayalıklar, şelaleli */
function yuzenGeo(){
  const l=[],koni=new T.ConeGeometry(9,17,28,10);koni.rotateX(Math.PI);const k=yumusat(puruzle(koni.toNonIndexed(),.17,.45));tasi(k,0,-8.5,0);
  l.push(boya(k,(x,y,z)=>karistir(0x8b6a74,0xe2c2a4,(y+17)/17+Math.sin(y*1.6)*.12)));
  const c=new T.CylinderGeometry(9.3,8.6,1.6,20);tasi(c,0,.3,0);l.push(boya(puruzle(c.toNonIndexed(),.07,.7),(x,y)=>y>.5?0x6fcf5f:0x3f9450));
  l.push(...sakura(-2,.9,0,1.25,0),...sakura(4,.9,-2,.8,1),...cam_(2.5,.9,3.5,1.1));
  return birlestir(l);
}
const yuzenG=yuzenGeo(), yuzenler=[];
const selale=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'varying vec2 v;varying vec3 w;void main(){v=uv;w=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0);}',
  fragmentShader:GOK+`uniform float t;varying vec2 v;varying vec3 w;void main(){
   float a=sin(v.x*23.0+sin(v.y*9.0+t*4.0))*.5+.5;float b=sin((v.y*7.0+t*2.2)*3.0+v.x*31.0)*.5+.5;
   float al=(.45+.35*a*b)*smoothstep(0.0,.55,v.y)*smoothstep(0.0,.2,v.x)*smoothstep(1.0,.8,v.x);
   vec3 V=w-cameraPosition;float u=length(V);
   gl_FragColor=vec4(atmosfer(mix(vec3(.62,.90,1.0),vec3(1.0),a*b),V/u,u,1.0),al);}`});
for(let i=0;i<14;i++){
  const g=new T.Group(),m=ekle(yuzenG,M_DUNYA,g),b=R(.6,1.15);m.rotation.y=R(-.5,.5);
  const f=ekle(new T.PlaneGeometry(2.6,24),selale,g);f.position.set(0,-11.5,9.4);
  const x=(i%2?1:-1)*R(44,100),z=-60-i*145;g.scale.setScalar(b);g.position.set(yol(-z)+x,R(-2,13),z);scene.add(g);yuzenler.push({g,y:g.position.y,f:R(0,6)});
}

/* ---------- bulutlar: tek çizim, uzaktan yakına sıralı ---------- */
function bulutDoku(){
  const W=512,H=256,c=document.createElement('canvas');c.width=W*2;c.height=H*2;const x=c.getContext('2d');
  for(let v=0;v<4;v++){
    const k=document.createElement('canvas');k.width=W;k.height=H;const g=k.getContext('2d');
    const top=(cx,cy,r,a)=>{const d=g.createRadialGradient(cx-r*.15,cy-r*.3,r*.1,cx,cy,r);d.addColorStop(0,`rgba(255,255,255,${a})`);d.addColorStop(.7,`rgba(225,236,252,${a*.92})`);d.addColorStop(1,'rgba(205,222,248,0)');g.fillStyle=d;g.beginPath();g.arc(cx,cy,r,0,7);g.fill();};
    for(let i=0;i<46;i++){const u=R(-1,1),r=R(24,62)*(1-Math.abs(u)*.55);top(W/2+u*180,H*.68-R(0,1)*(1-u*u)*82,r,.95);}
    for(let i=0;i<60;i++){const u=R(-1,1);top(W/2+u*200,H*.70-R(0,1)*(1-u*u)*105,R(8,24),.55);}
    g.globalCompositeOperation='source-atop';
    const d=g.createLinearGradient(0,H*.3,0,H*.86);d.addColorStop(0,'rgba(255,247,232,.20)');d.addColorStop(.55,'rgba(170,196,238,.12)');d.addColorStop(1,'rgba(116,150,214,.75)');g.fillStyle=d;g.fillRect(0,0,W,H);
    g.globalCompositeOperation='destination-out';const a=g.createLinearGradient(0,H*.70,0,H*.90);a.addColorStop(0,'rgba(0,0,0,0)');a.addColorStop(1,'rgba(0,0,0,1)');g.fillStyle=a;g.fillRect(0,H*.70,W,H*.3);
    x.drawImage(k,(v%2)*W,(v>>1)*H);
  }
  const t=new T.CanvasTexture(c);t.anisotropy=4;return t;
}
{
  const liste=[];
  for(let i=0;i<330;i++){const yan=i%2?1:-1,z=260-R(0,BOY+1100),g=R(70,150),x=yan*(68+g*.3+Math.pow(R(0,1),1.3)*330);
    liste.push([x+yol(-z),R(-21,-14),z,g,g*.40,Math.floor(R(0,4)),R(.55,.92)]);}
  for(let i=0;i<60;i++){const z=200-i*40,g=R(45,80);liste.push([R(-55,55)+yol(-z),R(-25,-23),z,g,g*.22,i%4,R(.16,.3)]);}
  for(let i=0;i<64;i++){const z=150-i*36,g=R(26,48);liste.push([(i%2?1:-1)*R(20,62)+yol(-z),R(-15,-11),z,g,g*.42,i%4,R(.45,.7)]);}
  for(let i=0;i<34;i++){const z=300-R(0,BOY+1300),g=R(190,360);liste.push([(i%2?1:-1)*R(420,900),R(-10,30),z,g,g*.5,i%4,.95]);}
  for(let i=0;i<14;i++){const g=R(300,520);liste.push([R(-1500,1500),R(0,35),-BOY-R(600,1100),g,g*.5,i%4,.9]);}
  liste.sort((a,b)=>a[2]-b[2]);
  const q=new T.InstancedBufferGeometry(),p=new T.PlaneGeometry(1,1);q.index=p.index;q.attributes.position=p.attributes.position;q.attributes.uv=p.attributes.uv;
  const ab=(n,f)=>q.setAttribute(n,new T.InstancedBufferAttribute(new Float32Array(liste.flatMap(f)),f(liste[0]).length));
  ab('yer',l=>[l[0],l[1],l[2]]);ab('olcu',l=>[l[3],l[4]]);ab('tur',l=>[l[5]%2*.5,l[5]>1?0:.5,l[6]]);q.instanceCount=liste.length;
  const m=new T.Mesh(q,new T.ShaderMaterial({uniforms:Object.assign({doku:{value:bulutDoku()}},U),transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 yer,tur;attribute vec2 olcu;uniform float t;varying vec2 v;varying vec3 w;varying float a;
    void main(){vec3 c=yer;c.x+=sin(t*.03+yer.z)*4.0;vec4 mv=viewMatrix*vec4(c,1.0);
     a=tur.z*smoothstep(30.0,120.0,-mv.z);mv.xy+=position.xy*olcu;v=tur.xy+uv*.5;w=c+vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*position.x*olcu.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*position.y*olcu.y;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:GOK+`uniform sampler2D doku;varying vec2 v;varying vec3 w;varying float a;
    void main(){vec4 k=texture2D(doku,v);if(k.a*a<.004)discard;vec3 V=w-cameraPosition;float u=length(V);V/=u;
     vec3 c=k.rgb+vec3(1.0,.72,.45)*pow(max(dot(V,gunes),0.0),10.0)*.28;
     gl_FragColor=vec4(atmosfer(c,V,u,.82),k.a*a*smoothstep(-30.0,-23.5,w.y));}`}));
  m.frustumCulled=false;m.renderOrder=3;scene.add(m);
}

/* ---------- pist ---------- */
{
  const bas=-80,son=BOY+700,adim_=3,n=Math.floor((son-bas)/adim_);
  const serit=(noktalar,renk,m)=>{const pos=[],uv=[],ind=[],col=[];const k=noktalar.length;
    for(let i=0;i<=n;i++){const s=bas+i*adim_,x=yol(s);for(let j=0;j<k;j++){pos.push(x+noktalar[j][0],noktalar[j][1],-s);uv.push(j/(k-1),s);const c=new T.Color(renk);col.push(c.r,c.g,c.b);}}
    for(let i=0;i<n;i++)for(let j=0;j<k-1;j++){const a=i*k+j,b=a+1,c=a+k,d=c+1;ind.push(a,b,c,b,d,c);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ind);
    const nx=g.toNonIndexed();nx.computeVertexNormals();const o=ekle(m?nx:g,m||M_DUNYA);o.frustumCulled=false;return o;};
  const zemin=new T.ShaderMaterial({uniforms:U,extensions:{derivatives:true},
    vertexShader:'varying vec2 v;varying vec3 w;void main(){v=uv;w=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0);}',
    fragmentShader:GOK+`uniform float t;varying vec2 v;varying vec3 w;
    float cizgi(float d,float yari){float f=fwidth(d);return 1.0-smoothstep(yari-f,yari+f,abs(d));}
    float tekrar(float s,float boy,float dolu){float f=fwidth(s/boy);float x=fract(s/boy);float a=smoothstep(0.0,f,x)*(1.0-smoothstep(dolu,dolu+f,x));return mix(a,dolu,clamp(f*2.0-.3,0.0,1.0));}
    void main(){
     float x=(v.x-.5)*13.0,s=v.y;
     vec3 c=vec3(.33,.40,.56);
     c=mix(c,vec3(.40,.48,.64),tekrar(s,12.0,.5));
     c*=1.0-cizgi(mod(s,6.0)-3.0,.05)*.35;
     c*=1.0-cizgi(abs(x)-4.4,.04)*.3;
     float orta=cizgi(abs(x)-2.15,.09)*tekrar(s,8.0,.45);
     c=mix(c,vec3(.93,.97,1.0),orta);
     float kn=step(0.0,x);vec3 kr=mix(vec3(.10,.93,.92),vec3(1.0,.42,.72),kn);
     float kenarR=smoothstep(5.55,5.7,abs(x));
     c=mix(c,vec3(.94,.96,1.0),smoothstep(5.0,5.08,abs(x)));
     c=mix(c,kr,kenarR);
     float ok=tekrar(s+abs(x)*1.4,48.0,.045)*(1.0-smoothstep(1.3,1.45,abs(x)));
     c=mix(c,vec3(.45,.85,1.0),ok*.0);
     vec3 V=w-cameraPosition;float u=length(V);V/=u;
     vec3 N=vec3(0,1,0);float fr=pow(1.0-max(dot(-V,N),0.0),4.0);
     c=mix(c,gok(reflect(V,N)),fr*.28*(1.0-kenarR));
     gl_FragColor=vec4(atmosfer(c,V,u,.55),1.0);}`});
  serit([[-6.5,0],[6.5,0]],0xffffff,zemin);
  serit([[6.5,0],[6.9,-.5],[5.4,-1.5]],0xe4ecfa,M_DUNYA);serit([[-5.4,-1.5],[-6.9,-.5],[-6.5,0]],0xe4ecfa,M_DUNYA);
  serit([[5.4,-1.5],[-5.4,-1.5]],0x586789,M_DUNYA);
  for(const[k,r]of[[-1,0x22e5e0],[1,0xff6fb4]]){
    serit([[k*6.93-.09,-.5],[k*6.93,-.38],[k*6.93+.09,-.5]],r,M_ISIK);
    serit([[k*6.45-.08,.62],[k*6.45,.74],[k*6.45+.08,.62]],r,M_ISIK);
  }
  const direk=boya(new T.BoxGeometry(.14,.7,.14),0xeef3ff),adet=Math.floor((son-bas)/9)*2;
  const ins=new T.InstancedMesh(direk,M_DUNYA,adet),mx=new T.Matrix4();
  for(let i=0;i<adet;i++){const s=bas+(i>>1)*9,k=i%2?1:-1;mx.makeTranslation(yol(s)+k*6.45,.34,-s);ins.setMatrixAt(i,mx);}
  ins.frustumCulled=false;scene.add(ins);
  const l=[boya(tasi(new T.CylinderGeometry(1.5,.6,1.3,14),0,-2,0),0xd9e3f5),boya(tasi(new T.TorusGeometry(1,.18,8,20),0,-2.75,0,Math.PI/2),0x8fe9ff),boya(tasi(new T.ConeGeometry(.6,1.6,12),0,-3.5,0,Math.PI),0xbff4ff)];
  const motor=new T.InstancedMesh(birlestir(l),M_DUNYA,Math.floor((son-bas)/48));
  for(let i=0;i<motor.count;i++){const s=bas+i*48+20;mx.makeTranslation(yol(s),0,-s);motor.setMatrixAt(i,mx);}
  motor.frustumCulled=false;scene.add(motor);
}

/* ---------- ışık lekesi ---------- */
function leke(duraklar){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);duraklar.forEach(d=>g.addColorStop(d[0],d[1]));x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c);}
const LEKE=leke([[0,'rgba(255,255,255,1)'],[.25,'rgba(255,255,255,.55)'],[1,'rgba(255,255,255,0)']]);
function parilti(renk,boy,p=scene,op=1){const s=new T.Sprite(new T.SpriteMaterial({map:LEKE,color:renk,transparent:true,opacity:op,depthWrite:false,blending:T.AdditiveBlending}));s.scale.set(boy,boy,1);s.renderOrder=6;p.add(s);return s;}

/* ---------- kapılar ---------- */
const kapiAltin=mal({parlak:.8,kenar:.5,sis:0}), kapiSiradaki=mal({isik:1,sis:0}), kapiUzak=mal({isik:.55,sis:.75});
function kapiGeo(renk,ic){
  const l=[boya(new T.TorusGeometry(6.9,.42,10,56),renk),boya(new T.TorusGeometry(6.25,.13,6,56),ic)];
  for(let k=0;k<12;k++){const a=k/12*6.283;l.push(boya(tasi(new T.OctahedronGeometry(.3),Math.cos(a)*7.45,Math.sin(a)*7.45,0,0,0,a,1.5,.7,.9),ic));}
  return birlestir(l);
}
const G_SIRA=kapiGeo(0xffb612,0xffe566), G_UZAK=kapiGeo(0x58c8f0,0xd4f6ff), kapilar=[];
for(let i=1;i<=KN+1;i++){const o=ekle(G_UZAK,kapiUzak);o.position.set(yol(i*KS),3,-i*KS);o.rotation.y=-Math.atan((yol(i*KS+3)-yol(i*KS-3))/6);kapilar.push(o);}
const kapiHalo=parilti(0xffc84a,22,scene,.22);
/* bitiş yazısı */
{const c=document.createElement('canvas');c.width=1024;c.height=160;const x=c.getContext('2d');
 for(let i=0;i<64;i++)for(let j=0;j<10;j++){x.fillStyle=(i+j)%2?'#10233f':'#fff';x.fillRect(i*16,j*16,16,16);}
 x.fillStyle='#ffc21f';x.fillRect(262,22,500,116);x.fillStyle='#10233f';x.font='900 italic 92px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('BİTİŞ',512,84);
 const m=ekle(new T.PlaneGeometry(15,2.35),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),side:T.DoubleSide,fog:false}));m.position.set(yol(BOY),11.6,-BOY);}

/* ---------- engeller ve hız şeritleri ---------- */
const SERIT=[-3.3,0,3.3], engeller=[], pedler=[];
{
  const bariyer=birlestir([...[0,1,2,3,4].map(k=>boya(tasi(new T.BoxGeometry(.52,1.25,.6),-1.04+k*.52,1.45,0),k%2?0xfff6ee:0xe8153a)),
    ...[-1.1,1.1].map(px=>boya(tasi(new T.BoxGeometry(.3,2.3,.3),px,1.15,0),0x2a2f4a)),boya(tasi(new T.BoxGeometry(2.7,.22,.9),0,.2,0),0x2a2f4a)]);
  const dikenler=[boya(new T.IcosahedronGeometry(.92,1),0x2b2350)];
  [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[1,1,1],[-1,1,1],[1,-1,1],[-1,-1,1],[1,1,-1],[-1,1,-1]].forEach(d=>{
    const v=new T.Vector3(...d).normalize(),g=new T.ConeGeometry(.24,.75,7);
    g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v)));g.translate(v.x*1.15,v.y*1.15,v.z*1.15);dikenler.push(boya(g,0xff5a1f));});
  const mayin=birlestir(dikenler);
  const ok=birlestir([0,1,2].flatMap(k=>[-1,1].map(y=>{const g=new T.BoxGeometry(1.7,.08,.5);g.rotateY(y*.62);return boya(tasi(g,y*.68,.1,1.7-k*1.7),k===1?0xffffff:0xffd21a);})));
  const mB=mal({isik:.35,parlak:.4,sis:.15}),mO=mal({isik:1,sis:0});
  const koy=(liste,geo,m,q,xo,ek)=>{const o=ekle(geo,m),a=Math.atan((yol(q+4)-yol(q-4))/8);o.position.set(yol(q)+xo,0,-q);o.rotation.y=-a;liste.push(Object.assign({s:q,x:xo,x0:xo,g:o},ek));return o;};
  let bos=1,n=0;
  for(let k=0;k<KN;k++)for(const d of[22,44]){
    const q=k*KS+d; if(q<90||q>BOY-30)continue; n++;
    bos=clamp(bos+Math.floor(R(-1,2)),0,2);                 /* boş şerit en fazla bir yana kayar: hep geçilebilir */
    const dolu=[0,1,2].filter(i=>i!==bos);
    if(q<360||R(0,1)<.3)dolu.splice(Math.floor(R(0,2)),1);
    const hareketli=k>8&&dolu.length===1&&n%3===0;
    dolu.forEach(i=>{const may=hareketli||R(0,1)<.45;koy(engeller,may?mayin:bariyer,mB,q,SERIT[i],{mayin:may,hareket:hareketli,faz:R(0,6)});});
    if(n%9===4)koy(pedler,ok,mO,q+10,SERIT[bos],{});
  }
}

/* ---------- araçlar ---------- */
function kanatGeo(noktalar,kalin){const s=new T.Shape();s.moveTo(noktalar[0][0],noktalar[0][1]);noktalar.slice(1).forEach(p=>s.lineTo(p[0],p[1]));
  const g=new T.ExtrudeGeometry(s,{depth:kalin,bevelEnabled:true,bevelSize:.05,bevelThickness:.04,bevelSegments:1});g.rotateX(Math.PI/2);return g;}
function govdeGeo(){
  const profil=[[.02,-2.6],[.22,-2.42],[.46,-2.0],[.70,-1.3],[.86,-.4],[.90,.5],[.80,1.25],[.62,1.75],[.50,1.9]].map(p=>new T.Vector2(p[0],p[1]));
  const g=new T.LatheGeometry(profil,32);g.rotateX(Math.PI/2);tasi(g,0,0,0,0,0,0,1.08,.66,1);g.computeVertexNormals();return g;
}
const alevMal=new T.ShaderMaterial({uniforms:{t:U.t,guc:{value:0},ort:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:'uniform float t,guc;varying float u;void main(){u=uv.y;vec3 p=position;float k=1.0-uv.y;p.y*=1.0+guc*.55;p.y+=sin(t*47.0+position.x*9.0)*.09*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',
  fragmentShader:'uniform float guc,ort;varying float u;void main(){vec3 c=mix(mix(vec3(1.0,.35,.1),vec3(.2,.5,1.0),guc),vec3(1.0,.95,.75),pow(1.0-u,2.0));gl_FragColor=vec4(c,pow(1.0-u,1.8)*.62*ort);}'});
function arac(renk){
  const l=[],beyaz=0xf4f6fb,koyu=0x243352;
  l.push(boya(govdeGeo(),(x,y,z)=>{if(Math.abs(x)<.17&&y>.2)return renk;if(y<-.28)return 0x9fadc9;if(z>1.45&&z<1.62)return koyu;if(y>-.08&&y<.06&&z>-1.6)return renk;return beyaz;}));
  for(const k of[-1,1]){
    const w=kanatGeo([[k*.7,-.5],[k*2.35,.85],[k*2.35,1.45],[k*.7,1.15]],.09);tasi(w,0,-.04,0);l.push(boya(w,(x,y,z)=>Math.abs(x)>1.85?renk:(z<-.5+(Math.abs(x)-.7)*.82+.17?koyu:beyaz)));
    const pod=new T.CylinderGeometry(.30,.36,1.7,20,1);tasi(pod,k*1.42,-.1,.85,Math.PI/2);l.push(boya(pod,(x,y,z)=>z>1.3?koyu:(z<.35?renk:beyaz)));
    l.push(boya(tasi(new T.SphereGeometry(.30,18,10,0,6.29,0,Math.PI/2),k*1.42,-.1,0,-Math.PI/2),renk));
    l.push(boya(tasi(new T.TorusGeometry(.29,.07,8,20),k*1.42,-.1,1.72),0x55688f));
    l.push(boya(tasi(new T.CircleGeometry(.27,20),k*1.42,-.1,1.71),0x9ff3ff));
  }
  {const f=kanatGeo([[-.25,-.1],[.78,1.3],[1.08,1.3],[.9,-.1]],.09);f.rotateZ(Math.PI/2);tasi(f,.045,.38,.35);l.push(boya(f,(x,y)=>y>1.15?beyaz:renk));}
  l.push(boya(tasi(new T.CylinderGeometry(.46,.50,.22,24,1,true),0,0,1.98,Math.PI/2),0x55688f));
  l.push(boya(tasi(new T.CircleGeometry(.46,24),0,0,1.94),0x1b2740));
  l.push(boya(tasi(new T.TorusGeometry(.33,.05,8,28),0,0,2.02),0x8ff0ff));
  const g=new T.Group(),ic=new T.Group();g.add(ic);
  const govdeM=mal({parlak:.55,kenar:.35,sis:.15});ekle(birlestir(l),govdeM,ic);
  const kubbe=new T.SphereGeometry(.5,24,16);tasi(kubbe,0,.45,-.5,0,0,0,.94,.72,1.75);
  const camM=mal({parlak:1.1,kenar:.8,sis:.15});ekle(boya(kubbe,(x,y)=>karistir(0x081a38,0x2a78b8,(y-.4)*2.6)),camM,ic);
  g.mallar=[govdeM,camM];
  const m=alevMal.clone();m.uniforms.t=U.t;m.uniforms.guc={value:0};
  g.alevler=[];g.piriltilar=[];
  for(const[x,y,z,b]of[[0,0,2.0,1.25],[-1.42,-.1,1.74,.75],[1.42,-.1,1.74,.75]]){
    const c=new T.ConeGeometry(.3,1.7,16,1,true);c.translate(0,.85,0);const a=ekle(c,m,ic);a.position.set(x,y,z);a.rotation.x=Math.PI/2;a.scale.set(b,b,b);a.renderOrder=5;g.alevler.push(a);
    const pl=parilti(0xffa63d,1.1*b,ic,.5);pl.position.set(x,y,z+.12);g.piriltilar.push(pl);
  }
  g.ic=ic;g.alevM=m;
  const golge=ekle(new T.PlaneGeometry(6,7),new T.MeshBasicMaterial({map:leke([[0,'rgba(8,16,40,.55)'],[.55,'rgba(8,16,40,.3)'],[1,'rgba(8,16,40,0)']]),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
  golge.rotation.x=-Math.PI/2;g.golge=golge;scene.add(g);return g;
}
const ben=arac(0x0b8fe8);
const rakip=[['Turkuaz',0x10bfa8,-4,37.6],['Pembe',0xf0428f,4,36.6],['Altın',0xffa51f,0,35.2]].map((r,i)=>({ad:r[0],renk:'#'+r[1].toString(16).padStart(6,'0'),serit:r[2],taban:r[3],g:arac(r[1]),s:0,x:r[2],v:0,faz:i*2.1}));

/* ---------- gök balinası ---------- */
function balinaGeo(){
  const kesit=[[-12.2,.28,.22,.25],[-10.5,.55,.5,.2],[-8,1.15,1.05,.1],[-5,2.2,1.95,0],[-1.5,3.35,2.85,-.1],[2,3.85,3.3,-.15],[5,3.7,3.2,-.1],[7.5,3.05,2.6,0],[9.3,2.05,1.6,.15],[10.4,.9,.62,.25],[10.7,.02,.02,.25]];
  const egri=new T.CatmullRomCurve3(kesit.map(k=>new T.Vector3(k[1],k[2],k[0])),false,'catmullrom',.5),ofs=z=>{for(let i=1;i<kesit.length;i++)if(z<=kesit[i][0]){const a=kesit[i-1],b=kesit[i];return a[3]+(b[3]-a[3])*(z-a[0])/(b[0]-a[0]);}return .25;};
  const nz=90,na=56,pos=[],ind=[];
  for(let i=0;i<=nz;i++){const p=egri.getPoint(i/nz),o=ofs(p.z);
    for(let j=0;j<=na;j++){const a=j/na*6.28318,ca=Math.cos(a),sa=Math.sin(a);
      pos.push(ca*Math.max(.02,p.x),o+sa*Math.max(.02,p.y)*(sa<0?.92:1),p.z);}}
  for(let i=0;i<nz;i++)for(let j=0;j<na;j++){const a=i*(na+1)+j,b=a+1,c=a+na+1,d=c+1;ind.push(a,b,c,b,d,c);}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ind);g.computeVertexNormals();
  const govde=boya(g.toNonIndexed(),0xffffff);
  const yaprak=(ciz,kalin)=>{const s=new T.Shape();ciz(s);const e=new T.ExtrudeGeometry(s,{depth:kalin,bevelEnabled:true,bevelSize:.12,bevelThickness:.1,bevelSegments:2,curveSegments:18});e.rotateX(Math.PI/2);return e;};
  const kuyruk=yaprak(s=>{s.moveTo(0,-11.4);s.bezierCurveTo(1.5,-12.2,4.5,-12.2,7.4,-15.6);s.bezierCurveTo(4.6,-14.9,2,-15.2,0,-14.1);s.bezierCurveTo(-2,-15.2,-4.6,-14.9,-7.4,-15.6);s.bezierCurveTo(-4.5,-12.2,-1.5,-12.2,0,-11.4);},.22);
  tasi(kuyruk,0,.36,0);
  const parca=[govde,boya(kuyruk,0xffffff)];
  for(const k of[-1,1]){const f=yaprak(s=>{s.moveTo(k*2.8,3.6);s.bezierCurveTo(k*5.5,3.2,k*8.6,.2,k*10.2,-3.6);s.bezierCurveTo(k*7.6,-2.2,k*5,-.4,k*2.8,.8);s.lineTo(k*2.8,3.6);},.24);
    tasi(f,0,-1.25,0);parca.push(boya(f,0xffffff));}
  const sirt=new T.ConeGeometry(.55,1.9,12);tasi(sirt,0,2.45,-4.4,-.95,0,0,.35,1,1);parca.push(boya(sirt,0xffffff));
  return birlestir(parca);
}
const balMal=new T.ShaderMaterial({uniforms:Object.assign({faz:{value:0}},U),side:T.DoubleSide,
  vertexShader:`uniform float faz;varying vec3 p,n,w;
  void main(){p=position;vec3 q=position,m=normal;
   float a=clamp((7.0-q.z)/20.0,0.0,1.0);float g=.10+a*a*2.5;float f=faz+q.z*.27;
   float egim=cos(f)*.27*g-sin(f)*(a>0.0&&a<1.0?2.0*a*2.5/20.0:0.0);
   q.y+=sin(f)*g;
   float kanat=max(abs(position.x)-3.0,0.0);q.y+=sin(faz*.75)*kanat*.30*step(-3.8,position.z);
   m=normalize(vec3(m.x,m.y,m.z-egim*m.y));
   vec4 ww=modelMatrix*vec4(q,1.0);w=ww.xyz;n=normalize(mat3(modelMatrix)*m);gl_Position=projectionMatrix*viewMatrix*ww;}`,
  fragmentShader:GOK+`uniform float t,faz;varying vec3 p,n,w;
  float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
  float bant(float d,float y){return 1.0-smoothstep(y*.6,y,abs(d));}
  void main(){
   vec3 N=normalize(n);vec3 V=cameraPosition-w;float u=length(V);V/=u;if(dot(N,V)<0.0&&!gl_FrontFacing)N=-N;
   vec3 sirt=mix(vec3(.07,.16,.42),vec3(.13,.36,.68),smoothstep(3.0,-1.0,p.y));
   float karin=smoothstep(-.5,-1.4,p.y+sin(p.z*.35)*.25)*smoothstep(-9.0,-4.0,p.z)*(1.0-smoothstep(3.6,4.4,abs(p.x)));
   vec3 alt=vec3(.80,.90,1.0)*(1.0-bant(fract(p.x*1.55)-.5,.12)*.28*smoothstep(-2.0,1.0,p.z));
   vec3 c=mix(sirt,alt,karin);
   float govde=step(abs(p.x),4.0)*step(-11.5,p.z);
   float s1=bant(p.y-.55-sin(p.z*.24+1.0)*.45,.17)*smoothstep(8.6,7.0,p.z)*smoothstep(-11.0,-7.0,p.z);
   float s2=bant(p.y+.35-sin(p.z*.24+1.9)*.4,.11)*smoothstep(6.5,4.0,p.z)*smoothstep(-9.0,-6.0,p.z);
   float cizgi=max(s1,s2)*govde;
   float nokta=0.0;{vec2 q=vec2(p.x*1.5,p.z*1.1);vec2 i=floor(q),f=fract(q)-.5;if(h(i)>.86&&p.y>1.3&&govde>0.5)nokta=1.0-smoothstep(.10,.2,length(f));}
   float uc=smoothstep(7.5,9.8,abs(p.x));uc=max(uc,smoothstep(-14.2,-15.3,p.z));
   c=mix(c,vec3(.12,.86,.82),max(cizgi,uc*.85));
   float agiz=bant(p.y+.45-(p.z-8.0)*(p.z-8.0)*.035,.09)*smoothstep(3.8,5.0,p.z)*govde;
   c*=1.0-agiz*.55;
   vec3 L=normalize(vec3(.55,.68,.30));float d=smoothstep(-.35,.9,dot(N,L));
   vec3 renk=c*(mix(vec3(.45,.52,.78),vec3(.72,.86,1.05),N.y*.5+.5)+vec3(.58,.50,.38)*d);
   float fr=pow(1.0-max(dot(N,V),0.0),2.6);
   renk+=(vec3(.45,.75,1.0)*.5+vec3(1.0,.72,.45)*pow(max(dot(-V,gunes),0.0),2.0))*fr*.75;
   renk+=vec3(1.0)*pow(max(dot(N,normalize(L+V)),0.0),40.0)*.18;
   float nabiz=.75+.25*sin(t*2.0+p.z*.5);
   renk+=vec3(.05,.75,.70)*(cizgi*.45+nokta*.9)*nabiz;
   gl_FragColor=vec4(atmosfer(renk,-V,u,.85),1.0);}`});
const BALG=balinaGeo();
function balina(){
  const g=new T.Group(),m=balMal.clone();for(const k in U)m.uniforms[k]=U[k];m.uniforms.faz={value:0};
  const govde=ekle(BALG,m,g);govde.frustumCulled=false;
  g.gozler=[];
  for(const k of[-1,1]){const e=new T.Group();
    const top=ekle(boya(new T.SphereGeometry(.66,24,16),(x,y,z)=>karistir(0xffe27a,0xc97a00,Math.hypot(y,z)/.66*1.25-.2)),mal({isik:1,sis:.3}),e);top.scale.set(.6,1,1);
    const bebek=ekle(boya(new T.SphereGeometry(.28,14,10),0x2a1700),mal({isik:1,sis:.3}),e);bebek.position.set(k*.34,0,.14);bebek.scale.set(.6,1.15,.9);
    const isil=ekle(boya(new T.SphereGeometry(.09,8,6),0xffffff),mal({isik:1,sis:.3}),e);isil.position.set(k*.52,.22,.3);
    const kapak=ekle(boya(new T.TorusGeometry(.70,.10,8,32),0x0b1a48),mal({sis:.5,kenar:0}),e);kapak.rotation.y=Math.PI/2;kapak.position.x=k*.12;
    parilti(0xffc040,2.6,e,.55).position.x=k*.35;
    e.position.set(k*3.50,.12,6.3);e.k=k;g.add(e);g.gozler.push(e);}
  g.m=m;g.visible=false;scene.add(g);return g;
}
const buyuk=balina(), yavrular=[0,1,2].map(balina);

/* ---------- yapraklar: sabit havuz ---------- */
const YN=420;
const yapG=(()=>{const s=new T.Shape();s.moveTo(0,-.3);s.bezierCurveTo(.28,-.18,.3,.22,.09,.3);s.lineTo(0,.2);s.lineTo(-.09,.3);s.bezierCurveTo(-.3,.22,-.28,-.18,0,-.3);
  const g=new T.ShapeGeometry(s,5),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getX(i)*p.getX(i)*1.6+p.getY(i)*p.getY(i)*.5);g.computeVertexNormals();
  return boya(g,(x,y)=>karistir(0xff5fa8,0xffd9ec,(y+.3)*1.7));})();
const yapraklar=new T.InstancedMesh(yapG,mal({isik:.65,side:T.DoubleSide,sis:.6}),YN);yapraklar.frustumCulled=false;scene.add(yapraklar);
const YD=Array.from({length:YN},()=>({p:new T.Vector3(),v:new T.Vector3(),r:new T.Euler(),w:new T.Vector3(),omur:0,yas:0,b:1}));
const _m=new T.Matrix4(),_q=new T.Quaternion(),_o=new T.Vector3();
function yaprakAt(d,s,ilk){const uz=R(14,95);
  d.p.set(yol(s+uz)+R(-26,14),R(-6,1.5),-s-uz);d.v.set(R(.5,2.5),R(1.5,6),R(-1.2,1.2));d.w.set(R(-6,6),R(-6,6),R(-4,4));d.omur=R(3.5,6.5);d.yas=0;d.b=R(.9,1.8);}
function yapraklariOynat(dt,uret,s){
  for(let i=0;i<YN;i++){const d=YD[i];
    if(d.omur<=0&&uret>0){yaprakAt(d,s);uret--;}
    if(d.omur>0){d.yas+=dt;d.omur-=dt;d.v.y+=(-1.5-d.v.y*.55)*dt;d.p.addScaledVector(d.v,dt);d.p.x+=(2.6+Math.sin(U.t.value*1.7+i)*1.2)*dt;
      d.r.x+=d.w.x*dt;d.r.y+=d.w.y*dt;d.r.z+=d.w.z*dt;
      const yakin=cam.position.z-d.p.z;
      const b=d.b*clamp(d.yas*3,0,1)*clamp(d.omur*1.5,0,1)*clamp((yakin-10)/10,0,1);
      if(yakin<10)d.omur=0;
      _m.compose(d.p,_q.setFromEuler(d.r),_o.setScalar(b));
    }else _m.makeScale(0,0,0);
    yapraklar.setMatrixAt(i,_m);}
  yapraklar.instanceMatrix.needsUpdate=true;
}

/* ---------- kıvılcımlar (kapıdan geçiş, egzoz) ---------- */
const KV=Array.from({length:90},()=>{const s=parilti(0xffffff,1);s.visible=false;return{s,v:new T.Vector3(),omur:0,top:1,b:1};});
let kvi=0;
function kivilcim(x,y,z,vx,vy,vz,renk,b,omur){const k=KV[kvi=(kvi+1)%KV.length];k.s.position.set(x,y,z);k.v.set(vx,vy,vz);k.s.material.color.set(renk);k.b=b;k.omur=k.top=omur;k.s.visible=true;}

/* ---------- son işlem: parıltı + renk ---------- */
const sk=new T.OrthographicCamera(-1,1,1,-1,0,1),kare_=new T.Mesh(new T.PlaneGeometry(2,2)),sahne2=new T.Scene();sahne2.add(kare_);
const webgl2=ren.capabilities.isWebGL2;
const anaH=webgl2?new T.WebGLMultisampleRenderTarget(4,4):new T.WebGLRenderTarget(4,4);if(webgl2)anaH.samples=4;
const bH=[0,1,2,3].map(()=>new T.WebGLRenderTarget(4,4,{depthBuffer:false}));
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
const sm=(fs,u)=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:fs,depthTest:false,depthWrite:false});
const parlakM=sm('uniform sampler2D d;uniform vec2 px;varying vec2 v;void main(){vec3 c=vec3(0.0);for(int i=0;i<4;i++){vec2 o=vec2(mod(float(i),2.0)*2.0-1.0,floor(float(i)/2.0)*2.0-1.0)*px;vec3 k=texture2D(d,v+o).rgb;float m=max(k.r,max(k.g,k.b)),l=dot(k,vec3(.3,.6,.1));c+=k*(smoothstep(.93,1.0,l)*.55+smoothstep(.55,.9,m-min(k.r,min(k.g,k.b)))*.35*smoothstep(.85,1.0,m));}gl_FragColor=vec4(c*.25,1.0);}',{d:{value:null},px:{value:new T.Vector2()}});
const bulanM=sm('uniform sampler2D d;uniform vec2 px;varying vec2 v;void main(){vec3 c=texture2D(d,v).rgb*.227;c+=(texture2D(d,v+px*1.385).rgb+texture2D(d,v-px*1.385).rgb)*.316;c+=(texture2D(d,v+px*3.231).rgb+texture2D(d,v-px*3.231).rgb)*.070;gl_FragColor=vec4(c,1.0);}',{d:{value:null},px:{value:new T.Vector2()}});
const sonM=sm(`uniform sampler2D d,b,b2;varying vec2 v;uniform float turbo;
 float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
 void main(){
  vec2 m=v-.5;vec3 c=texture2D(d,v).rgb;
  if(turbo>0.01){float g=turbo*smoothstep(.08,.45,dot(m,m));vec3 a=c;for(int i=1;i<6;i++)a+=texture2D(d,v-m*float(i)*.012*turbo).rgb;c=mix(c,a/6.0,g);}
  c+=(texture2D(b,v).rgb*.45+texture2D(b2,v).rgb*.55)*.55*(vec3(1.0)-c*.6);
  float l=lum(c);
  c*=mix(vec3(1.0),vec3(.91,.96,1.10),1.0-smoothstep(.15,.62,l));
  c*=mix(vec3(1.0),vec3(1.055,1.01,.93),smoothstep(.45,.75,l)*(1.0-smoothstep(.82,.97,l)));
  c=mix(c,c*c*(3.0-2.0*c),.20);
  float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));
  c=mix(vec3(lum(c)),c,1.07+(1.0-(mx-mn))*.09);
  c*=1.0-dot(m,m)*(.30+turbo*.25);
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.0;
  gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);}`,{d:{value:anaH.texture},b:{value:bH[1].texture},b2:{value:bH[3].texture},turbo:{value:0}});
function boyut(){
  ren.setPixelRatio(oran);ren.setSize(innerWidth,innerHeight);
  const w=Math.round(innerWidth*oran),h=Math.round(innerHeight*oran);
  anaH.setSize(w,h);bH[0].setSize(w>>2,h>>2);bH[1].setSize(w>>2,h>>2);bH[2].setSize(w>>3,h>>3);bH[3].setSize(w>>3,h>>3);
  parlakM.uniforms.px.value.set(1/w,1/h);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
}
addEventListener('resize',boyut);boyut();
function gec(m,hedef){kare_.material=m;ren.setRenderTarget(hedef);ren.render(sahne2,sk);}
function bulan(kaynak,a,b,w,h){bulanM.uniforms.d.value=kaynak;bulanM.uniforms.px.value.set(1/w,0);gec(bulanM,a);bulanM.uniforms.d.value=a.texture;bulanM.uniforms.px.value.set(0,1/h);gec(bulanM,b);}
function ciz(){
  ren.setRenderTarget(anaH);ren.render(scene,cam);
  parlakM.uniforms.d.value=anaH.texture;gec(parlakM,bH[0]);
  bulan(bH[0].texture,bH[1],bH[0],bH[0].width,bH[0].height);
  /* bH[0] bulanık çeyrek; bH[3] daha geniş */
  bulan(bH[0].texture,bH[2],bH[3],bH[2].width,bH[2].height);
  sonM.uniforms.b.value=bH[0].texture;sonM.uniforms.turbo.value=turboK;gec(sonM,null);
}

/* ---------- ses ---------- */
let ac,motorOsc,motorKazanc,ruzgarKazanc,sesAcik=true;
function sesKur(){
  if(ac){ac.resume();return;}try{ac=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
  motorOsc=ac.createOscillator();motorOsc.type='sawtooth';const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=320;motorKazanc=ac.createGain();motorKazanc.gain.value=0;motorOsc.connect(f).connect(motorKazanc).connect(ac.destination);motorOsc.start();
  const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const n=ac.createBufferSource();n.buffer=b;n.loop=true;const f2=ac.createBiquadFilter();f2.type='bandpass';f2.frequency.value=700;f2.Q.value=.6;ruzgarKazanc=ac.createGain();ruzgarKazanc.gain.value=0;n.connect(f2).connect(ruzgarKazanc).connect(ac.destination);n.start();
}
function nota(f,sure=.2,g=.12,tip='sine',gec_=0,son){if(!ac||!sesAcik)return;const o=ac.createOscillator(),k=ac.createGain(),t=ac.currentTime+gec_;o.type=tip;o.frequency.setValueAtTime(f,t);if(son)o.frequency.exponentialRampToValueAtTime(son,t+sure);k.gain.setValueAtTime(.001,t);k.gain.exponentialRampToValueAtTime(g,t+Math.min(.08,sure/4));k.gain.exponentialRampToValueAtTime(.001,t+sure);o.connect(k).connect(ac.destination);o.start(t);o.stop(t+sure+.05);}

/* ---------- oyun ---------- */
const tus={};
for(const id of['sol','sag','turbo']){const b=$(id);
  b.addEventListener('pointerdown',e=>{e.preventDefault();sesKur();tus[id]=1;b.classList.add('basili');try{b.setPointerCapture(e.pointerId);}catch(_){}});
  for(const o of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(o,()=>{tus[id]=0;b.classList.remove('basili');});}
const TUS={ArrowLeft:'sol',ArrowRight:'sag',Space:'turbo',ArrowUp:'turbo'};
addEventListener('keydown',e=>{if(TUS[e.code]){sesKur();tus[TUS[e.code]]=1;}});addEventListener('keyup',e=>{if(TUS[e.code])tus[TUS[e.code]]=0;});
addEventListener('contextmenu',e=>e.preventDefault());
$('ses').onclick=()=>{sesKur();sesAcik=!sesAcik;$('ses').textContent=sesAcik?'🔊':'🔇';};

let gazT,koruma,sars,carpma,s,x,vx,enerji,kapi,puan,bitti,zaman,turboK,balT,hiz,sonSayi,mesajT,hazir=false,sure,basT=0;
function basla(){
  s=0;x=0;vx=0;enerji=1;kapi=0;puan=0;bitti=false;zaman=-3.4;turboK=0;balT=-6;hiz=0;sonSayi=9;mesajT=0;sure=0;
  gazT=0;koruma=0;sars=0;carpma=0;engeller.forEach(e=>{e.vurdu=false;e.ucus=0;e.g.visible=true;e.g.rotation.x=0;e.x=e.x0;});pedler.forEach(e=>e.alindi=false);
  rakip.forEach((r,i)=>{r.s=[9,6,13][i];r.x=r.serit;r.v=0;});
  YD.forEach(d=>d.omur=0);KV.forEach(k=>{k.omur=0;k.s.visible=false;});
  $('bitis').classList.remove('acik');document.body.classList.remove('son');$('bildiri').textContent='';
}
basla();
$('tekrar').onclick=()=>{sesKur();basla();};
function bildir(y,renk){const e=$('bildiri');e.textContent=y;e.style.color=renk;e.classList.remove('pat');void e.offsetWidth;e.classList.add('pat');mesajT=1.3;}
const yonAt=q=>Math.atan((yol(q+4)-yol(q-4))/8);
let egimY=0;
function adim(dt){
  U.t.value+=dt;
  if(hazir)zaman+=dt;
  const git=hazir&&zaman>0;
  if(hazir&&zaman<0){const n=Math.ceil(-zaman);if(n<=3&&n!==sonSayi){sonSayi=n;nota(440,.25,.14,'triangle');}}
  else if(git&&sonSayi>0){sonSayi=0;nota(880,.5,.16,'triangle');}
  gazT=Math.max(0,gazT-dt);koruma=Math.max(0,koruma-dt);sars=Math.max(0,sars-dt*2.5);
  const kendi=git&&!bitti&&tus.turbo&&enerji>.01, turbo=kendi||git&&!bitti&&gazT>0;
  enerji=clamp(enerji+(gazT>0?.045:kendi?-.34:.045)*dt,0,1);
  turboK=clamp(turboK+(turbo?dt/.5:-dt/.9),0,1);
  const tk=turbo?turboK:yumusak(turboK);
  cam.fov=65+15*tk;cam.updateProjectionMatrix();
  const hedefHiz=!git?0:bitti?18:41+turboK*27;
  hiz+=(hedefHiz-hiz)*Math.min(1,dt*(hedefHiz>hiz?2.6:1.4));
  s=Math.min(BOY+600,s+hiz*dt);if(git&&!bitti)sure+=dt;
  /* direksiyon */
  const yon=!git||bitti?0:((tus.sag||0)-(tus.sol||0));
  vx+=(yon*14.5-vx)*Math.min(1,dt*11);x+=vx*dt;
  if(Math.abs(x)>4.6){x=clamp(x,-4.6,4.6);vx*=-.2;}
  /* rakipler */
  rakip.forEach((r,i)=>{
    const fark=s-r.s, lastik=clamp(fark*.45,-6,21);
    const h=!git?0:r.taban+11+Math.sin(U.t.value*.43+r.faz)*2.2+lastik;
    r.v+=(h-r.v)*Math.min(1,dt*1.6);r.s+=r.v*dt;
    let hedefX=clamp(r.serit+Math.sin(r.s*.017+r.faz)*1.6,-4.4,4.4),hizli=1.2;
    const on=engeller.find(e=>e.s>r.s-1&&e.s<r.s+22);
    if(on){const sira=engeller.filter(e=>e.s===on.s),bos=SERIT.filter(l=>sira.every(e=>Math.abs(e.x-l)>2.4));
      if(bos.length){hedefX=bos.reduce((a,b)=>Math.abs(b-r.x)<Math.abs(a-r.x)?b:a);hizli=6;}}
    r.x+=(hedefX-r.x)*Math.min(1,dt*hizli);
    /* çarpışma: yan yana itiş */
    const ds=r.s-s,dx=r.x-x;
    if(Math.abs(ds)<4&&Math.abs(dx)<3.4){const it=(3.4-Math.abs(dx))*(dx>=0?1:-1);x=clamp(x-it*dt*3,-4.6,4.6);r.x=clamp(r.x+it*dt*3,-4.8,4.8);}
  });
  for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){const a=rakip[i],b=rakip[j];if(Math.abs(a.s-b.s)<4&&Math.abs(a.x-b.x)<3.4){const it=(a.x>b.x?1:-1)*dt*3;a.x=clamp(a.x+it,-4.8,4.8);b.x=clamp(b.x-it,-4.8,4.8);}}
  const yerlestir=(g,q,yx,faz,yatis,guc)=>{
    const a=yonAt(q),px=yol(q)+yx;
    g.position.set(px,1.55+Math.sin(U.t.value*2.4+faz)*.13,-q);g.rotation.y=-a;g.ic.rotation.z=yatis;g.ic.rotation.y=yatis*.25;
    g.alevM.uniforms.guc.value=guc;
    g.golge.position.set(px,.04,-q);g.golge.rotation.z=a;
  };
  yerlestir(ben,s,x,0,-vx*.028+Math.sin(U.t.value*1.7)*.012,turboK);
  rakip.forEach(r=>{yerlestir(r.g,r.s,r.x,r.faz,Math.cos(r.s*.017+r.faz)*-.08,0);
    const o=clamp((r.s-s+4)/3,0,1);r.g.mallar.forEach(m=>{m.uniforms.ort.value=o;if(m.transparent!==(o<1)){m.transparent=o<1;}});
    r.g.alevM.uniforms.ort.value=o;r.g.piriltilar.forEach(q=>q.material.opacity=.5*o);r.g.visible=o>0.02;r.g.golge.visible=o>.02;r.g.golge.material.opacity=o;});
  if(turbo&&Math.random()<dt*40)kivilcim(ben.position.x+(Math.random()-.5),1.5,ben.position.z+3.6,(Math.random()-.5)*2,(Math.random()-.5)*2,-hiz*.35,0x7fd8ff,.3,.25);
  /* engeller */
  for(const e of engeller){
    const ds=e.s-s; e.g.visible=ds>-14&&ds<300;
    if(e.ucus>0){e.ucus+=dt;e.g.position.y+=dt*(16-e.ucus*24);e.g.position.x+=dt*(e.x>x?16:-16);e.g.rotation.x-=dt*9;if(e.ucus>.9)e.g.visible=false;continue;}
    if(e.hareket)e.x=clamp(e.x0+Math.sin(U.t.value*1.7+e.faz)*1.5,-4.2,4.2);
    e.g.position.x=yol(e.s)+e.x;
    if(e.mayin){e.g.position.y=1.5+Math.sin(U.t.value*3+e.faz)*.15;e.g.rotation.y+=dt*1.6;}
    if(git&&!bitti&&koruma<=0&&Math.abs(ds)<1.9&&Math.abs(e.x-x)<(e.mayin?2.0:2.25)){
      e.ucus=.001;koruma=.9;sars=1;hiz*=.4;gazT=0;turboK=0;carpma++;
      for(let k=0;k<34;k++)kivilcim(yol(e.s)+e.x,1.6,-e.s,R(-12,12),R(-4,12),R(-30,-8),k%2?0xff5a1f:0xffe07a,R(.5,1.3),R(.3,.7));
      bildir('ÇARPTIN!','#ff8a80');nota(160,.35,.2,'sawtooth',0,45);if(navigator.vibrate&&!TEST)try{navigator.vibrate(120)}catch(e_){}
    }
  }
  for(const e of pedler){const ds=e.s-s;e.g.visible=ds>-10&&ds<300;
    if(git&&!bitti&&!e.alindi&&Math.abs(ds)<2.5&&Math.abs(e.x-x)<2.2){e.alindi=true;gazT=1.2;bildir('TAM GAZ!','#8ff6ff');nota(330,.5,.14,'square',0,990);}}
  if(turboK>.3&&Math.random()<dt*70){const y=R(-1,1)<0?-1:1;kivilcim(yol(s+26)+y*R(6,11),R(1,7),-s-R(22,34),0,0,hiz*.4,0xdff6ff,R(.2,.45),.35);}

  /* kamera: araç alt ortada */
  egimY=yonAt(s+4);
  const fx=Math.sin(egimY),fz=-Math.cos(egimY),bx=ben.position.x;
  cam.position.set(bx-fx*11.5,6.1,-s-fz*11.5);cam.up.set(0,1,0);cam.lookAt(bx+fx*12,2.7,-s+fz*12);
  if(sars>0){cam.position.x+=R(-.45,.45)*sars;cam.position.y+=R(-.35,.35)*sars;}
  ben.visible=!(koruma>0&&Math.floor(koruma*14)%2);
  gokM.position.copy(cam.position);su.position.set(cam.position.x,-30,cam.position.z);
  yuzenler.forEach(y=>y.g.position.y=y.y+Math.sin(U.t.value*.5+y.f)*.8);
  /* kapılar */
  if(!bitti&&kapi<KN&&s>=(kapi+1)*KS){
    const kx=yol((kapi+1)*KS);
    if(Math.abs(x)<3.9){puan++;enerji=Math.min(1,enerji+.1);
      for(let k=0;k<26;k++){const a=k/26*6.283;kivilcim(kx+Math.cos(a)*6.6,3+Math.sin(a)*6.6,-(kapi+1)*KS-6,Math.cos(a)*7,Math.sin(a)*7,-hiz*.75,k%2?0xffe07a:0xffffff,1.5,.55);}
      nota(880,.25,.12,'sine');nota(1320,.3,.09,'sine',.07);if(puan%5===0)bildir(puan+' KAPI!','#ffe07a');}
    else{bildir('KAÇTI','#ffd0d0');nota(220,.3,.1,'square',0,150);}
    kapi++;
  }
  kapilar.forEach((k,i)=>{const sirada=i===kapi&&i<KN;k.geometry=sirada||i===KN-1&&kapi>=KN-1?G_SIRA:G_UZAK;k.material=sirada?kapiAltin:kapiUzak;k.visible=i>=kapi&&i<KN&&(i-kapi)<14;
    k.scale.setScalar(sirada?1+Math.sin(U.t.value*5)*.018:1);});
  if(kapi<KN){kapiHalo.visible=true;kapiHalo.position.copy(kapilar[kapi].position);kapiHalo.position.y+=6.9;kapiHalo.material.opacity=.3+Math.sin(U.t.value*5)*.12;}else kapiHalo.visible=false;
  if(git&&!bitti&&kapi>=KN){
    bitti=true;const y=1+rakip.filter(r=>r.s>s).length;
    $('bBas').textContent=y===1?'🏆 BİRİNCİ!':y+'. OLDUN';$('bildiri').textContent='';mesajT=0;document.body.classList.add('son');
    $('bAlt').textContent=`İsabet ${puan}/${KN}  •  Çarpma ${carpma}  •  Süre ${Math.floor(sure/60)}:${String(Math.floor(sure%60)).padStart(2,'0')}`;
    setTimeout(()=>$('bitis').classList.add('acik'),TEST?0:700);[523,659,784,1047].forEach((f,i)=>nota(f,.45,.14,'triangle',i*.13));
  }
  /* balina: önce gölge, 2 sn sonra kendisi */
  if(git)balT+=dt;if(balT>30)balT=-4;
  const k=balT-2;
  if(balT>=0&&balT<18){
    const gx=yol(s+105)-80+balT*12;
    U.balGolge.value.set(gx,-s-105,0,clamp(balT/1.6,0,1)*clamp((13-balT)/2,0,1));
    if(balT-dt<0){nota(130,2.2,.1,'sine',.3,85);nota(196,1.8,.06,'sine',1.1,130);}
  }else U.balGolge.value.w=0;
  [buyuk,...yavrular].forEach((b,i)=>{
    const j=i?k-2.2-i*.8:k;b.visible=k>0&&j>0&&j<17&&balT<22;if(!b.visible)return;
    const olc=i?[0,1.05,.85,.95][i]:3.5;b.scale.setScalar(olc);
    const ileri=132-j*3.2+(i?[0,6,20,-2][i]:0);
    b.position.set(yol(s+105)-165+j*(i?20.5:19)+(i?[0,16,4,-4][i]:0),28+(i?[0,-6,12,-10][i]:0)+Math.sin(j*.55+i)*2.2,-s-ileri);
    b.rotation.set(0,Math.PI/2-.42,Math.cos(j*.55+i)*.05,'YXZ');
    const faz=U.t.value*(i?3.6:1.9)+i*1.7;b.m.uniforms.faz.value=faz;
    b.gozler.forEach(e=>e.position.y=.12+Math.sin(faz+6.3*.27)*(.10+Math.pow(clamp((7-6.3)/20,0,1),2)*2.5));
  });
  yapraklariOynat(dt,balT>1.6&&balT<11?Math.ceil(dt*110):0,s);
  KV.forEach(q=>{if(q.omur<=0)return;q.omur-=dt;q.s.position.addScaledVector(q.v,dt);const t=clamp(q.omur/q.top,0,1);q.s.scale.setScalar(q.b*(.4+t*.6));q.s.material.opacity=t;if(q.omur<=0||q.s.position.z>cam.position.z-6){q.omur=0;q.s.visible=false;}});
  /* arayüz */
  const sirali=[{ad:'SEN',s,renk:'#0b8fe8'},...rakip].sort((a,b)=>b.s-a.s);
  const yer=sirali.findIndex(r=>r.ad==='SEN')+1;
  if($('yer').textContent!==String(yer))$('yer').textContent=yer;
  const html=sirali.map(r=>`<li class="${r.ad==='SEN'?'ben':''}"><i style="background:${r.renk}"></i>${r.ad}</li>`).join('');
  if($('liste')._h!==html)$('liste').innerHTML=$('liste')._h=html;
  $('kapiYazi').textContent=`KAPI ${kapi}/${KN}`;$('dolu').style.width=(kapi/KN*100)+'%';
  $('hizS').textContent=Math.round(hiz*5);
  $('turbo').style.setProperty('--e',enerji*360+'deg');
  $('sayac').textContent=hazir&&zaman<0&&zaman>-3?Math.ceil(-zaman):git&&zaman<.9?'BAŞLA!':'';
  if(mesajT>0){mesajT-=dt;if(mesajT<=0)$('bildiri').textContent='';}
  if(ac&&motorOsc){const c=sesAcik&&!bitti?1:0;motorOsc.frequency.setTargetAtTime(48+hiz*1.5,ac.currentTime,.1);motorKazanc.gain.setTargetAtTime(c*(git?.035:.012),ac.currentTime,.1);ruzgarKazanc.gain.setTargetAtTime(c*(hiz/60)*.05+c*turboK*.05,ac.currentTime,.15);}
}

/* ---------- açılış (EMIRWIA) ---------- */
{
  const e=$('intro'),sem=['☁️','🌸','✨','🌸','🐋','🌸'];
  for(let k=0;k<30;k++){const i=document.createElement('i');i.textContent=sem[k%6];i.style.cssText=`top:${R(0,94)}%;font-size:${R(14,40)}px;animation-duration:${R(2.4,4.8)}s;animation-delay:${-R(0,4.8)}s`;e.append(i);}
  let d=false;const kapat=()=>{if(d)return;d=true;e.style.opacity=0;e.style.pointerEvents='none';hazir=true;setTimeout(()=>e.remove(),700);};
  if(TEST){e.remove();hazir=true;}else{setTimeout(kapat,3600);e.addEventListener('pointerdown',()=>{sesKur();kapat();});}
}

/* ---------- döngü; yavaş cihazda çözünürlük düşer ---------- */
let once=0,yavas=0,say=0;
function dongu(t){
  const ham=once?(t-once)/1000:0.016;once=t;const dt=Math.min(.05,ham);
  adim(dt);ciz();
  if(hazir&&!document.hidden){say++;yavas+=ham;if(say>=60){const ort=yavas/say;if(ort>.028&&oran>.8){oran=Math.max(.8,oran-.25);boyut();}say=0;yavas=0;}}
  requestAnimationFrame(dongu);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){for(const k in tus)tus[k]=0;if(ac)ac.suspend();}else{once=0;if(ac)ac.resume();}});
if(!TEST)requestAnimationFrame(dongu);
window.oyun={adim,ciz,basla,tus,ren,al:()=>({s,x,kapi,puan,carpma,gazT,engel:engeller.map(e=>[e.s,e.x,e.ucus>0?1:0]),ped:pedler.length,bitti,balT,fov:cam.fov,zaman,enerji,hiz,rakip:rakip.map(r=>r.s)}),ayar:o=>{if('balT'in o)balT=o.balT;if('s'in o){s=o.s;kapi=Math.floor(s/KS);rakip.forEach((r,i)=>r.s=s+[9,22,15][i]);}if('zaman'in o)zaman=o.zaman;if('hiz'in o)hiz=o.hiz;},sahne:{ben,buyuk,cam}};
