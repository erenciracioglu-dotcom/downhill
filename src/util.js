import * as THREE from 'three';
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export const angd=(a,b)=>{let d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;};
export function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
export function hash2(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;}
const NT=new Float32Array(65536);{const r=rng(1337);for(let i=0;i<65536;i++)NT[i]=r();}
export function noise(x,y){const xi=Math.floor(x),yi=Math.floor(y);let fx=x-xi,fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
 const x0=xi&255,x1=(xi+1)&255,y0=(yi&255)<<8,y1=((yi+1)&255)<<8;
 const a=NT[y0+x0],b=NT[y0+x1],c=NT[y1+x0],d=NT[y1+x1];return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy;}
export const col=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b];};

// ---- tileable noise texture (R low fbm, G mid fbm, B grain, A cellular)
export function noiseTexture(n=512){
 const d=new Uint8Array(n*n*4),r=rng(99);
 const per=(p)=>{const g=new Float32Array(p*p);for(let i=0;i<p*p;i++)g[i]=r();return(u,v)=>{const x=u*p,y=v*p;let xi=Math.floor(x),yi=Math.floor(y);let fx=x-xi,fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);const x1=(xi+1)%p,y1=(yi+1)%p;xi%=p;yi%=p;const a=g[yi*p+xi],b=g[yi*p+x1],c=g[y1*p+xi],e=g[y1*p+x1];return a+(b-a)*fx+(c-a)*fy+(a-b-c+e)*fx*fy;};};
 const A=[4,8,16,32,64].map(per),B=[16,32,64,128,256].map(per);
 const cp=22,cx=new Float32Array(cp*cp*2);for(let i=0;i<cx.length;i++)cx[i]=r();
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=i/n,v=j/n;let a=0,b=0,w=.5,wa=0;
  for(let k=0;k<5;k++){a+=A[k](u,v)*w;b+=B[k](u,v)*w;wa+=w;w*=.55;}a/=wa;b/=wa;
  const gx=u*cp,gy=v*cp,ix=Math.floor(gx),iy=Math.floor(gy);let m1=9;
  for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const q=((iy+y+cp)%cp*cp+(ix+x+cp)%cp)*2;const dx=ix+x+cx[q]-gx,dy=iy+y+cx[q+1]-gy;const q2=dx*dx+dy*dy;if(q2<m1)m1=q2;}
  const o=(j*n+i)*4;d[o]=clamp((a-.5)*1.9+.5)*255;d[o+1]=clamp((b-.5)*1.9+.5)*255;d[o+2]=clamp((B[4](u,v)*.6+r()*.4-.5)*1.2+.5)*255;d[o+3]=clamp(Math.sqrt(m1))*255;}
 const t=new THREE.DataTexture(d,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;}

// ---- SDF primitives + surface nets
export const V=(x,y,z)=>[x,y,z];
export function cap(a,b,ra,rb,c,k=0){return{a,b,ra,rb,c,k};}         // tapered capsule
export function ell(p,r,c,k=0){return{e:1,p,r,c,k};}
function pd(q,x,y,z){
 if(q.e){const dx=(x-q.p[0])/q.r[0],dy=(y-q.p[1])/q.r[1],dz=(z-q.p[2])/q.r[2];const l=Math.sqrt(dx*dx+dy*dy+dz*dz);return(l-1)*Math.min(q.r[0],q.r[1],q.r[2]);}
 const bx=q.b[0]-q.a[0],by=q.b[1]-q.a[1],bz=q.b[2]-q.a[2],px=x-q.a[0],py=y-q.a[1],pz=z-q.a[2];
 const L=bx*bx+by*by+bz*bz;let h=L>0?(px*bx+py*by+pz*bz)/L:0;h=h<0?0:h>1?1:h;
 const ex=px-bx*h,ey=py-by*h,ez=pz-bz*h;return Math.sqrt(ex*ex+ey*ey+ez*ez)-(q.ra+(q.rb-q.ra)*h);}
export function sdfMesh(prims,res,{disp=null,pad=.04,rough=.7}={}){
 let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
 for(const q of prims){const ps=q.e?[[q.p,q.r]]:[[q.a,[q.ra,q.ra,q.ra]],[q.b,[q.rb,q.rb,q.rb]]];for(const[p,r]of ps)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]-r[i]-pad);hi[i]=Math.max(hi[i],p[i]+r[i]+pad);}}
 const nx=Math.ceil((hi[0]-lo[0])/res)+1,ny=Math.ceil((hi[1]-lo[1])/res)+1,nz=Math.ceil((hi[2]-lo[2])/res)+1;
 const f=(x,y,z)=>{let d=1e9;for(let i=0;i<prims.length;i++){const q=prims[i],e=pd(q,x,y,z),k=q.k;if(k>0){const h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25;}else if(e<d)d=e;}return disp?d+disp(x,y,z):d;};
 const g=new Float32Array(nx*ny*nz);let o=0;
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)g[o++]=f(lo[0]+i*res,lo[1]+j*res,lo[2]+k*res);
 const id=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[];const X=1,Y=nx,Z=nx*ny;
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const b=i+j*Y+k*Z;let m=0;const c=[g[b],g[b+X],g[b+Y],g[b+X+Y],g[b+Z],g[b+X+Z],g[b+Y+Z],g[b+X+Y+Z]];
  for(let q=0;q<8;q++)if(c[q]<0)m|=1<<q;if(m===0||m===255)continue;let sx=0,sy=0,sz=0,n=0;
  const ed=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for(const[a,e]of ed){if((c[a]<0)!==(c[e]<0)){const t=c[a]/(c[a]-c[e]);sx+=(a&1)+((e&1)-(a&1))*t;sy+=((a>>1)&1)+(((e>>1)&1)-((a>>1)&1))*t;sz+=(a>>2)+((e>>2)-(a>>2))*t;n++;}}
  id[b]=P.length/3;P.push(lo[0]+(i+sx/n)*res,lo[1]+(j+sy/n)*res,lo[2]+(k+sz/n)*res);}
 const quad=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c);};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const b=i+j*Y+k*Z,s=g[b]<0;
  if(s!==(g[b+X]<0))quad(id[b-Y-Z],id[b-Z],id[b],id[b-Y],s);
  if(s!==(g[b+Y]<0))quad(id[b-X-Z],id[b-X],id[b],id[b-Z],s);
  if(s!==(g[b+Z]<0))quad(id[b-X-Y],id[b-Y],id[b],id[b-X],s);}
 const n=P.length/3,N=new Float32Array(n*3),C=new Float32Array(n*4),e=res*.7;
 for(let v=0;v<n;v++){const x=P[v*3],y=P[v*3+1],z=P[v*3+2];let a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e);const l=Math.hypot(a,b,c)||1;N.set([a/l,b/l,c/l],v*3);
  let bd=1e9,bq=prims[0];for(const q of prims){const d=pd(q,x,y,z);if(d<bd){bd=d;bq=q;}}C.set([...bq.c,bq.rough??rough],v*4);}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(N,3));G.setAttribute('aCol',new THREE.BufferAttribute(C,4));G.setIndex(I);return G;}
export function paint(g,c,rough=.6){g=g.index?g:g;const n=g.attributes.position.count,a=new Float32Array(n*4);for(let i=0;i<n;i++)a.set([...c,rough],i*4);g.setAttribute('aCol',new THREE.BufferAttribute(a,4));g.deleteAttribute('uv');return g;}
export function merge(list){const P=[],N=[],C=[],I=[];let o=0;for(const g of list){const p=g.attributes.position,n=g.attributes.normal,c=g.attributes.aCol;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(c.getX(i),c.getY(i),c.getZ(i),c.getW(i));}
  if(g.index)for(let i=0;i<g.index.count;i++)I.push(g.index.getX(i)+o);else for(let i=0;i<p.count;i++)I.push(i+o);o+=p.count;}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));G.setAttribute('aCol',new THREE.Float32BufferAttribute(C,4));G.setIndex(I);return G;}
export function rod(a,b,r,c,rough=.4,seg=10,r2=r){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),g=new THREE.CylinderGeometry(r2,r,d.length(),seg,1);g.translate(0,d.length()/2,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...a);return paint(g,c,rough);}
export function tube(pts,r,c,rough=.4,seg=40,rs=10){return paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),seg,r,rs),c,rough);}

// aygıt: dokunmatik kumanda ve telefon için hafif görüntü (?touch, ?lo, ?hq ile zorlanır)
export const DEV=(()=>{if(typeof matchMedia==='undefined')return{touch:false,lo:false};const q=new URLSearchParams(location.search),t=q.has('touch')||(matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches);return{touch:t,lo:(t||q.has('lo'))&&!q.has('hq')};})();
