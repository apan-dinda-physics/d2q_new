/* D2Q website: live 3D scenes (WebGL2, no dependencies).
   Usage: <div class="viz" data-kind="wigner|collision|memory|engine|bloch|lattice|density|chain|band"></div>
   inside a positioned container with a height. */
(function(){

var VIZ_LABELS={
  wigner:'Three-dimensional Wigner function of a cat state. Two positive peaks and a rippled negative region between them, which flattens as the environment destroys coherence.',
  collision:'A system sphere above a stream of ancilla spheres. Each ancilla turns amber after it collides with the system and stays linked to it.',
  memory:'A helix along a time axis whose radius shrinks, vanishes and grows back, compared with a grey helix that simply decays.',
  engine:'A two-level system between a hot bath above and a cold bath below, its level spacing widening and narrowing through an engine cycle.',
  bloch:'A Bloch sphere with a state vector spiralling inward to a steady state inside the sphere.',
  lattice:'A lattice of coupled spins, with an excitation travelling across it.',
  chain:'A chain of coupled spins driven at one end. Waves of precession travel along it while each site leaks small quanta into its surroundings.',
  band:'A three-dimensional energy band of electrons in a crystal lattice, with the amber Fermi surface rising and falling through it.',
  density:'A 4 by 4 bar chart of a density matrix. Blue diagonal bars are populations; amber off-diagonal bars are coherences that decay and return.'
};
var VIZ_CAM={wigner:{d:14,p:0.5,ty:-0.3},collision:{d:11,p:0.3,ty:0},memory:{d:9.5,p:0.32,ty:0},engine:{d:10,p:0.26,ty:0},bloch:{d:5.3,p:0.36,ty:0},lattice:{d:9.6,p:0.8,ty:0},density:{d:11,p:0.6,ty:0.6},chain:{d:11.5,p:0.42,ty:0.6,yaw:0.12},band:{d:15.5,p:0.62,ty:-0.4,yaw:0.6}};
var IND=[.18,.247,.58],AMB=[.78,.51,.04],INK=[.094,.125,.18],GRY=[.45,.49,.55],PALE=[.64,.68,.74];
function m4mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;}
function m4persp(f,as,n,fa){const t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/as;o[5]=t;o[10]=(fa+n)/(n-fa);o[11]=-1;o[14]=2*fa*n/(n-fa);return o;}
function m4look(e,c,u){const z=norm([e[0]-c[0],e[1]-c[1],e[2]-c[2]]),x=norm(cross(u,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]);}
function norm(v){const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function mix3(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
function rnd(i){const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);}
var GLSL_W='float W(vec2 q){float a=uA;float g1=exp(-2.*((q.x-a)*(q.x-a)+q.y*q.y));float g2=exp(-2.*((q.x+a)*(q.x+a)+q.y*q.y));float gi=exp(-2.*dot(q,q))*cos(4.*a*q.y);return (g1+g2+2.*uC*gi)/(2.+2.*uC*exp(-2.*a*a));}';
var SH={
 line:['#version 300 es\nin vec3 p;in vec4 c;uniform mat4 uM;out vec4 vc;void main(){vc=c;gl_Position=uM*vec4(p,1.);}',
  '#version 300 es\nprecision highp float;in vec4 vc;out vec4 o;void main(){o=vec4(vc.rgb*vc.a,vc.a);}'],
 pt:['#version 300 es\nin vec3 p;in vec4 c;in float s;uniform mat4 uM;uniform float uPx;out vec4 vc;void main(){vc=c;gl_Position=uM*vec4(p,1.);gl_PointSize=clamp(s*uPx/gl_Position.w,1.,250.);}',
  '#version 300 es\nprecision highp float;in vec4 vc;out vec4 o;void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);if(r>1.)discard;vec3 n=vec3(d.x,-d.y,sqrt(1.-r));float l=.62+.38*max(dot(n,normalize(vec3(-.45,.6,.65))),0.)+.18*pow(max(dot(n,normalize(vec3(-.3,.5,.8))),0.),24.);float a=vc.a*(1.-smoothstep(.86,1.,r));o=vec4(min(vc.rgb*l,1.)*a,a);}'],
 mesh:['#version 300 es\nin vec3 p;in vec3 n;in vec4 c;uniform mat4 uM;out vec4 vc;out vec3 vn;void main(){vc=c;vn=n;gl_Position=uM*vec4(p,1.);}',
  '#version 300 es\nprecision highp float;in vec4 vc;in vec3 vn;out vec4 o;void main(){float l=.58+.42*max(dot(normalize(vn),normalize(vec3(-.4,.9,.5))),0.);o=vec4(vc.rgb*l*vc.a,vc.a);}'],
 surf:['#version 300 es\nin vec2 g;uniform mat4 uM;uniform float uA,uC,uR,uH,uRot,uFade;out float vW;out vec2 vQ;out vec3 vN;out vec3 vP;'+GLSL_W.replace('float W','float W0')+'float F(vec2 q){float c=cos(uRot),s=sin(uRot);return W0(vec2(c*q.x+s*q.y,-s*q.x+c*q.y))*uFade;}void main(){vec2 q=g*uR;float w=F(q);float e=.03;float dx=(F(q+vec2(e,0.))-w)/e*uH,dz=(F(q+vec2(0.,e))-w)/e*uH;vN=normalize(vec3(-dx,1.,-dz));vW=w;vQ=q;vP=vec3(q.x,w*uH,q.y);gl_Position=uM*vec4(vP,1.);}',
  '#version 300 es\nprecision highp float;in float vW;in vec2 vQ;in vec3 vN;in vec3 vP;uniform vec3 uEye;uniform float uR;out vec4 o;void main(){vec3 n=normalize(vN);float dif=.62+.4*max(dot(n,normalize(vec3(-.4,1.,.35))),0.);vec3 V=normalize(uEye-vP);float sp=pow(max(dot(n,normalize(V+normalize(vec3(-.4,1.,.35)))),0.),40.)*.25;vec3 b=mix(vec3(.9,.915,.91),vec3(.18,.247,.58),clamp(vW*1.7,0.,1.));b=mix(b,vec3(.78,.51,.04),clamp(-vW*2.6,0.,1.));vec3 col=b*dif+sp;float v=vW*16.;float d=abs(fract(v)-.5)/max(fwidth(v),1e-4);float l=(1.-smoothstep(.5,1.5,d))*smoothstep(.15,.4,abs(v));col=mix(col,vW>0.?vec3(.1,.15,.38):vec3(.5,.3,0.),l*.55);vec2 gq=vQ*2.;vec2 gd=abs(fract(gq)-.5)/max(fwidth(gq),vec2(1e-4));col=mix(col,vec3(.5,.53,.58),(1.-smoothstep(.5,1.5,min(gd.x,gd.y)))*.22);float m=max(abs(vQ.x),abs(vQ.y))/uR;float a=1.-smoothstep(.82,1.,m);o=vec4(col*a,a);}']
};
class Viz {
  constructor(p){ this.props=p; const k=this.kind(); this.yaw=VIZ_CAM[k].yaw!=null?VIZ_CAM[k].yaw:(k==='wigner'?0.75:0.55); this.pitch=VIZ_CAM[k].p; this.t=0; this.phase=0.4; this.prepAt=0; this.fade=1; this.lastCoh=0; this.visible=true; this.drag=null; }
  kind(){ const k=this.props.kind; return VIZ_CAM[k]?k:'wigner'; }
  destroy(){ this.dead=true; if(this.raf) cancelAnimationFrame(this.raf); if(this.io) this.io.disconnect(); }
  prepare(){ this.prepAt=performance.now(); this.didReset=false; }
  mk(vs,fs,layout){
    const gl=this.gl; const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x;};
    const p=gl.createProgram(); gl.attachShader(p,sh(gl.VERTEX_SHADER,vs)); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs)); gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) return null;
    const P={p,vao:gl.createVertexArray(),buf:gl.createBuffer(),u:{}};
    ['uM','uPx','uA','uC','uR','uH','uRot','uFade','uEye'].forEach(n=>P.u[n]=gl.getUniformLocation(p,n));
    gl.bindVertexArray(P.vao); gl.bindBuffer(gl.ARRAY_BUFFER,P.buf);
    let stride=0; layout.forEach(l=>stride+=l[1]); let off=0;
    layout.forEach(l=>{const loc=gl.getAttribLocation(p,l[0]); if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,l[1],gl.FLOAT,false,stride*4,off*4);} off+=l[1];});
    P.stride=stride; gl.bindVertexArray(null); return P;
  }
  initGL(cv){
    const gl=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true}); if(!gl) return; this.gl=gl;
    this.P={line:this.mk(SH.line[0],SH.line[1],[['p',3],['c',4]]),pt:this.mk(SH.pt[0],SH.pt[1],[['p',3],['c',4],['s',1]]),mesh:this.mk(SH.mesh[0],SH.mesh[1],[['p',3],['n',3],['c',4]])};
    if(this.kind()==='wigner'){
      const S=this.mk(SH.surf[0],SH.surf[1],[['g',2]]); this.P.surf=S;
      if(S){ const N=140,g=[],ix=[]; for(let j=0;j<N;j++)for(let i=0;i<N;i++)g.push(i/(N-1)*2-1,j/(N-1)*2-1);
        for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const a=j*N+i;ix.push(a,a+1,a+N,a+1,a+N+1,a+N);}
        gl.bindVertexArray(S.vao); gl.bindBuffer(gl.ARRAY_BUFFER,S.buf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g),gl.STATIC_DRAW);
        S.ib=gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,S.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW); S.n=ix.length; gl.bindVertexArray(null); }
    }
    this.reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(this.reduce) this.t=this.kind()==='wigner'?1.5:3;
    this.io=new IntersectionObserver(es=>{this.visible=es[0].isIntersecting;}); this.io.observe(cv);
    this.last=performance.now(); const loop=(now)=>{ if(this.dead) return; if(this.visible) this.frame(now); else this.last=now; this.raf=requestAnimationFrame(loop); }; this.raf=requestAnimationFrame(loop);
  }
  draw(P,arr,mode){ if(!P||!arr.length) return; const gl=this.gl; gl.useProgram(P.p); gl.bindVertexArray(P.vao); gl.bindBuffer(gl.ARRAY_BUFFER,P.buf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.DYNAMIC_DRAW); gl.uniformMatrix4fv(P.u.uM,false,this.M); if(P.u.uPx) gl.uniform1f(P.u.uPx,this.px); gl.drawArrays(mode,0,arr.length/P.stride); }
  frame(now){
    const gl=this.gl,cv=gl.canvas,k=this.kind(),cam=VIZ_CAM[k];
    const dt=Math.min(0.05,(now-this.last)/1000); this.last=now;
    if(!this.reduce){ this.t+=dt; this.phase+=dt*0.2; if(!this.drag) this.yaw+=dt*0.07; }
    const d=Math.min(window.devicePixelRatio||1,2),W=Math.max(1,Math.round(cv.clientWidth*d)),H=Math.max(1,Math.round(cv.clientHeight*d));
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
    gl.viewport(0,0,W,H); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const fov=0.52,asp=W/H; let dist=cam.d; if(asp<1) dist*=1/Math.max(asp,0.55);
    const eye=[dist*Math.cos(this.pitch)*Math.sin(this.yaw),cam.ty+dist*Math.sin(this.pitch),dist*Math.cos(this.pitch)*Math.cos(this.yaw)];
    this.eye=eye; this.M=m4mul(m4persp(fov,asp,0.1,100),m4look(eye,[0,cam.ty,0],[0,1,0])); this.px=H/(2*Math.tan(fov/2));
    const L=[],Pt=[],Ms=[]; this['s_'+k](now,L,Pt,Ms);
    this.draw(this.P.mesh,Ms,gl.TRIANGLES);
    gl.depthMask(false); this.draw(this.P.line,L,gl.LINES); gl.depthMask(true);
    this.draw(this.P.pt,Pt,gl.POINTS);
  }
  ln(L,a,b,c,al,c2,al2){ L.push(a[0],a[1],a[2],c[0],c[1],c[2],al,b[0],b[1],b[2],(c2||c)[0],(c2||c)[1],(c2||c)[2],al2==null?al:al2); }
  poly(L,pts,c,al){ for(let i=0;i<pts.length-1;i++) this.ln(L,pts[i],pts[i+1],c,typeof al==='function'?al(i):al); }
  ring(L,cx,cy,cz,r,c,al,plane){ const p=[]; for(let i=0;i<=72;i++){const a=i/72*Math.PI*2,u=r*Math.cos(a),v=r*Math.sin(a); p.push(plane==='yz'?[cx,cy+u,cz+v]:[cx+u,cy,cz+v]);} this.poly(L,p,c,al); }
  pt(Pt,p,c,al,s){ Pt.push(p[0],p[1],p[2],c[0],c[1],c[2],al,s); }
  box(Ms,x,z,w,h,c){ const a=w/2,y0=0,y1=Math.max(h,0.002); const f=(n,q)=>{[0,1,2,0,2,3].forEach(i=>Ms.push(q[i][0],q[i][1],q[i][2],n[0],n[1],n[2],c[0],c[1],c[2],1));};
    f([0,1,0],[[x-a,y1,z-a],[x+a,y1,z-a],[x+a,y1,z+a],[x-a,y1,z+a]]); f([0,0,1],[[x-a,y0,z+a],[x+a,y0,z+a],[x+a,y1,z+a],[x-a,y1,z+a]]); f([0,0,-1],[[x-a,y0,z-a],[x-a,y1,z-a],[x+a,y1,z-a],[x+a,y0,z-a]]);
    f([1,0,0],[[x+a,y0,z-a],[x+a,y1,z-a],[x+a,y1,z+a],[x+a,y0,z+a]]); f([-1,0,0],[[x-a,y0,z-a],[x-a,y0,z+a],[x-a,y1,z+a],[x-a,y1,z-a]]); }

  s_wigner(now,L){
    const g=this.props.gamma??0.04, gl=this.gl, S=this.P.surf;
    if(this.prepAt){ const p=(now-this.prepAt)/900; if(p<0.5) this.fade=1-2*p; else { if(!this.didReset){this.t=0;this.didReset=true;} this.fade=Math.min(1,2*p-1); if(p>=1) this.prepAt=0; } }
    const kt=g*this.t,a0=1.65,a=a0*Math.exp(-kt/2),c=Math.exp(-2*a0*a0*(1-Math.exp(-kt)));
    if(kt>1.1&&!this.prepAt&&!this.reduce) this.prepare();
    if(this.props.onCoh && now-this.lastCoh>150){ this.lastCoh=now; this.props.onCoh(Math.round(c*100)/100); }
    const R=3.6,y0=-1.55;
    for(let i=-6;i<=6;i++){ const v=i*0.5; this.ln(L,[v,y0,-R],[v,y0,R],GRY,i===0?.45:.16); this.ln(L,[-R,y0,v],[R,y0,v],GRY,i===0?.45:.16); }
    this.draw(this.P.line,L,gl.LINES); L.length=0;
    if(S){ gl.useProgram(S.p); gl.bindVertexArray(S.vao); gl.uniformMatrix4fv(S.u.uM,false,this.M); gl.uniform1f(S.u.uA,a); gl.uniform1f(S.u.uC,c); gl.uniform1f(S.u.uR,R); gl.uniform1f(S.u.uH,3.0); gl.uniform1f(S.u.uRot,this.phase); gl.uniform1f(S.u.uFade,this.fade); gl.uniform3f(S.u.uEye,this.eye[0],this.eye[1],this.eye[2]); gl.drawElements(gl.TRIANGLES,S.n,gl.UNSIGNED_SHORT,0); }
  }
  s_collision(now,L,Pt){
    const t=this.t,sp=0.9,off=(t*0.5)%sp,sys=[0,1.1,0];
    const path=x=>[x,-0.8,x*x*0.11-0.9]; const track=[]; for(let x=-5.4;x<=5.4;x+=0.2) track.push(path(x));
    this.poly(L,track,GRY,i=>.22*(1-Math.abs(i/27-1)));
    let near=9;
    for(let k=-7;k<=6;k++){ const x=k*sp+off,p=path(x),fadeA=Math.max(0,Math.min(1,(5.4-Math.abs(x))/1.2)); if(fadeA<=0) continue; near=Math.min(near,Math.abs(x));
      const done=x>0.05; this.pt(Pt,p,done?AMB:PALE,fadeA,0.42);
      if(Math.abs(x)<0.45) this.ln(L,sys,p,INK,.9*(1-Math.abs(x)/0.45));
      else if(done&&x<3.4) this.ln(L,sys,p,AMB,.5*(1-x/3.4)*fadeA); }
    this.pt(Pt,sys,IND,1,0.8+0.1*Math.exp(-near*5));
    this.ring(L,0,1.1,0,0.7,IND,.25);
  }
  s_memory(now,L,Pt){
    const t=this.t,N=720,T=8,x0=-3.4,x1=3.4,X=s=>x0+(x1-x0)*s/T,sh=-t*1.1;
    const env=s=>1.25*Math.exp(-0.28*s)*Math.abs(Math.cos(0.85*s)),mk=e=>{const p=[];for(let i=0;i<=N;i++){const s=i/N*T,r=e(s),an=5*s+sh;p.push([X(s),r*Math.cos(an),r*Math.sin(an)]);}return p;};
    this.ln(L,[x0-0.4,0,0],[x1+0.4,0,0],GRY,.5);
    this.poly(L,mk(s=>1.25*Math.exp(-0.55*s)),GRY,.3);
    mk(env).forEach((q,i)=>{ if(i%1===0) this.pt(Pt,q,IND,1,0.055); });
    [Math.PI/0.85,2*Math.PI/0.85].forEach(s=>this.ring(L,X(s),0,0,env(s),AMB,.8,'yz'));
    const sn=(t*0.9)%T,an=5*sn+sh,r=env(sn); this.pt(Pt,[X(sn),r*Math.cos(an),r*Math.sin(an)],IND,1,0.2);
  }
  s_engine(now,L,Pt){
    const t=this.t,s=(t%8)/8,lerp=(a,b,u)=>a+(b-a)*(0.5-0.5*Math.cos(Math.PI*u));
    const gap=s<.25?1.5:s<.5?lerp(1.5,0.6,(s-.25)/.25):s<.75?0.6:lerp(0.6,1.5,(s-.75)/.25);
    const sq=(y,c,al)=>{const R=2.3;this.poly(L,[[-R,y,-R],[R,y,-R],[R,y,R],[-R,y,R],[-R,y,-R]],c,al);};
    sq(1.55,AMB,.55); sq(-1.55,IND,.55);
    for(let i=0;i<70;i++){ const bx=(rnd(i)*2-1)*2.1,bz=(rnd(i+99)*2-1)*2.1,by=1.75+rnd(i+7)*0.5;
      this.pt(Pt,[bx+0.07*Math.sin(t*9+i),by+0.07*Math.cos(t*11+i*1.3),bz+0.07*Math.sin(t*10+i*2.1)],AMB,.85,0.11);
      this.pt(Pt,[bx+0.02*Math.sin(t*1.6+i),-by+0.02*Math.cos(t*1.3+i),bz],IND,.85,0.11); }
    this.ring(L,0,gap/2,0,1,INK,.6); this.ring(L,0,-gap/2,0,1,INK,.6);
    const up=s>=0.08&&s<0.58,an=t*1.4,q=[Math.cos(an),up?gap/2:-gap/2,Math.sin(an)];
    this.pt(Pt,q,up?AMB:IND,1,0.3);
    if(s<.25) for(let i=0;i<8;i++){const a=i/8*Math.PI*2;this.ln(L,[Math.cos(a),gap/2,Math.sin(a)],[Math.cos(a)*1.4,1.55,Math.sin(a)*1.4],AMB,.35);}
    if(s>=.5&&s<.75) for(let i=0;i<8;i++){const a=i/8*Math.PI*2;this.ln(L,[Math.cos(a),-gap/2,Math.sin(a)],[Math.cos(a)*1.4,-1.55,Math.sin(a)*1.4],IND,.35);}
  }
  s_bloch(now,L,Pt){
    for(let i=0;i<6;i++){ const ph=i/6*Math.PI,p=[]; for(let j=0;j<=72;j++){const a=j/72*Math.PI*2;p.push([Math.sin(a)*Math.cos(ph),Math.cos(a),Math.sin(a)*Math.sin(ph)]);} this.poly(L,p,GRY,.2); }
    [-0.5,0,0.5].forEach(y=>this.ring(L,0,y,0,Math.sqrt(1-y*y),GRY,y===0?.45:.2));
    this.ln(L,[-1.3,0,0],[1.3,0,0],GRY,.45); this.ln(L,[0,-1.3,0],[0,1.3,0],GRY,.45); this.ln(L,[0,0,-1.3],[0,0,1.3],GRY,.45);
    const th=0.3*Math.PI,zs=-0.55,tau=Math.min(this.t%13,10.5);
    const r=s=>{const rho=Math.sin(th)*Math.exp(-s/3),z=zs+(Math.cos(th)-zs)*Math.exp(-s/2.6);return [rho*Math.cos(2.4*s),z,rho*Math.sin(2.4*s)];};
    for(let i=0;i<=260;i++) this.pt(Pt,r(tau*i/260),IND,.3+.7*i/260,0.035);
    const cur=r(tau); this.ln(L,[0,0,0],cur,INK,.9); this.pt(Pt,cur,IND,1,0.13); this.pt(Pt,[0,zs,0],AMB,1,0.11); this.pt(Pt,[0,0,0],INK,1,0.05);
  }
  s_lattice(now,L,Pt){
    const t=this.t,n=7,sp=0.85,o=(n-1)/2,cx=1.7*Math.cos(t*0.45),cz=1.7*Math.sin(t*0.45);
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){ const x=(i-o)*sp,z=(j-o)*sp;
      if(i<n-1) this.ln(L,[x,0,z],[x+sp,0,z],GRY,.25); if(j<n-1) this.ln(L,[x,0,z],[x,0,z+sp],GRY,.25);
      const am=Math.exp(-((x-cx)**2+(z-cz)**2)/1.1),tl=0.22+1.0*am,ph=t*2.2-(i+j)*0.55,dir=[Math.sin(tl)*Math.cos(ph),Math.cos(tl),Math.sin(tl)*Math.sin(ph)];
      const col=mix3(IND,AMB,Math.min(1,am*1.3)),tip=[x+0.62*dir[0],0.62*dir[1],z+0.62*dir[2]];
      this.ln(L,[x,0,z],tip,col,.95); this.pt(Pt,tip,col,1,0.1); this.pt(Pt,[x,0,z],INK,1,0.07); }
  }
  s_density(now,L,Pt,Ms){
    const tau=this.t%14,c=tau<11?Math.exp(-tau/2.8):Math.exp(-11/2.8)+(1-Math.exp(-11/2.8))*(0.5-0.5*Math.cos(Math.PI*(tau-11)/3));
    let a=[.62,.36,.3,.63]; const nn=Math.hypot(...a); a=a.map(v=>v/nn);
    for(let i=0;i<=4;i++){ this.ln(L,[i-2,0,-2],[i-2,0,2],GRY,.3); this.ln(L,[-2,0,i-2],[2,0,i-2],GRY,.3); }
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){ const h=4*a[i]*a[j]*(i===j?1:c); this.box(Ms,i-1.5,j-1.5,0.62,h,i===j?IND:AMB); }
  }
  s_chain(now,L,Pt){
    const t=this.t,n=11,x0=-4;
    for(let i=0;i<n;i++){ const x=x0+i*0.8;
      if(i<n-1) this.ln(L,[x,0,0],[x+0.8,0,0],GRY,.4);
      const env=Math.exp(-i/6),tl=0.25+0.95*env*(0.65+0.35*Math.sin(t*1.3-i*0.7)),ph=t*2.4-i*0.9;
      const dir=[Math.sin(tl)*Math.cos(ph)*0.6,Math.cos(tl),Math.sin(tl)*Math.sin(ph)],col=mix3(IND,AMB,Math.max(0,env*1.2-0.2));
      const tip=[x+1.05*dir[0],1.05*dir[1],1.05*dir[2]]; this.ln(L,[x,0,0],tip,col,.95); this.pt(Pt,tip,col,1,0.17); this.pt(Pt,[x,0,0],INK,1,0.09);
      for(let j=0;j<3;j++){ const q=(t*0.45+rnd(i*7+j))%1; const dx=(rnd(i*13+j)-0.5)*0.5,dz=(rnd(i*17+j)-0.5)*0.5;
        this.pt(Pt,[x+dx*q,0.5+q*2.0,dz*q],IND,(1-q)*0.55,0.08); } }
    const w=[]; for(let i=0;i<=60;i++){ const xx=-6.2+i*(1.9/60); w.push([xx,0.35*Math.sin(xx*6-t*5),0]); } this.poly(L,w,AMB,.9);
    this.pt(Pt,[x0,0,0],AMB,1,0.16);
  }
  s_band(now,L,Pt){
    const t=this.t,N=26,M=48,S=1.15,Hs=0.85,E=(a,b)=>-(Math.cos(a)+Math.cos(b)),mu=0.55*Math.sin(t*0.35);
    for(let i=0;i<=N;i++){ const a=-Math.PI+2*Math.PI*i/N,pa=[],pb=[];
      for(let j=0;j<=M;j++){ const b=-Math.PI+2*Math.PI*j/M; pa.push([a*S,E(a,b)*Hs,b*S]); pb.push([b*S,E(b,a)*Hs,a*S]); }
            for(let k=0;k<M;k++){ const e=(pa[k][1]/Hs+2)/4; this.ln(L,pa[k],pa[k+1],mix3(IND,PALE,e),.55); const e2=(pb[k][1]/Hs+2)/4; this.ln(L,pb[k],pb[k+1],mix3(IND,PALE,e2),.55); } }
    const G=140; for(let i=0;i<G;i++)for(let j=0;j<G;j++){ const a=-Math.PI+2*Math.PI*(i+0.5)/G,b=-Math.PI+2*Math.PI*(j+0.5)/G,e=E(a,b); if(Math.abs(e-mu)<0.045) this.pt(Pt,[a*S,e*Hs+0.01,b*S],AMB,1,0.06); }
    const R=Math.PI*S; this.poly(L,[[-R,-2.1,-R],[R,-2.1,-R],[R,-2.1,R],[-R,-2.1,R],[-R,-2.1,-R]],GRY,.35);
  }
  mount(host){
    const cv=document.createElement('canvas');
    cv.setAttribute('role','img'); cv.setAttribute('aria-label',VIZ_LABELS[this.kind()]);
    cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab;touch-action:pan-y';
    host.appendChild(cv); this.cv=cv;
    cv.addEventListener('pointerdown',e=>{ this.drag={x:e.clientX,y:e.clientY}; try{cv.setPointerCapture(e.pointerId);}catch(_){} cv.style.cursor='grabbing'; });
    cv.addEventListener('pointermove',e=>{ if(!this.drag) return; this.yaw-=(e.clientX-this.drag.x)*0.008; this.pitch=Math.max(0.05,Math.min(1.35,this.pitch+(e.clientY-this.drag.y)*0.006)); this.drag={x:e.clientX,y:e.clientY}; });
    const up=()=>{ this.drag=null; cv.style.cursor='grab'; }; cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
    this.initGL(cv); return this;
  }
}

window.Viz=Viz;
function boot(){ document.querySelectorAll('.viz[data-kind]').forEach(el=>{ if(el._viz) return; el._viz=new Viz({kind:el.dataset.kind}).mount(el); }); document.dispatchEvent(new Event('viz:ready')); }
if(document.readyState==='complete') boot(); else document.addEventListener('DOMContentLoaded',boot);
})();
