import * as T from "three";
import { rifle } from "./models.js";
const N=4096,PAD=14;let S=3090;
const V3=(x,y,z)=>new T.Vector3(x,y,z);
const views={right:[V3(0,0,-1),V3(0,1,0),V3(1,0,0)],left:[V3(0,0,1),V3(0,1,0),V3(-1,0,0)],top:[V3(0,0,-1),V3(-1,0,0),V3(0,1,0)],bottom:[V3(0,0,-1),V3(1,0,0),V3(0,-1,0)],front:[V3(0,-1,0),V3(-1,0,0),V3(0,0,-1)],back:[V3(0,-1,0),V3(1,0,0),V3(0,0,1)]};
let r;const rr=()=>{if(!r){r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1)}return r};
function subset(geo,ids){const g=new T.BufferGeometry();for(const [k,a] of Object.entries(geo.attributes)){const n=a.itemSize,arr=new Float32Array(ids.length*n);ids.forEach((v,i)=>{for(let d=0;d<n;d++)arr[i*n+d]=a.getComponent(v,d)});g.setAttribute(k,new T.BufferAttribute(arr,n))}return g}
export function plan(v){
  const g=new T.Group(),gun=rifle(g,v);gun.magazine.userData.isMag=true;gun.setSkin(window.__def?{name:"Default",mask:0}:{name:"Gold Prestige",mask:15});gun.update({});g.updateMatrixWorld(true);
  const ms=[];g.traverseVisible(o=>{if(o.isMesh)ms.push(o)});
  const box=new T.Box3().setFromObject(gun.magazine);const isl={};const tris=[];
  ms.forEach((m,mi)=>{let inMag=false;for(let q=m;q;q=q.parent)if(q===gun.magazine)inMag=true;
    const geo=m.geometry,ix=geo.index,n=ix?ix.count:geo.attributes.position.count,p=geo.attributes.position;
    const a=V3(),b=V3(),c=V3();
    for(let i=0;i<n;i+=3){const id=[0,1,2].map(d=>ix?ix.getX(i+d):i+d);[a,b,c].forEach((q,d)=>q.fromBufferAttribute(p,id[d]).applyMatrix4(m.matrixWorld));
      const nn=b.clone().sub(a).cross(c.clone().sub(a)).normalize();const ax=[Math.abs(nn.x)*1.15,Math.abs(nn.y),Math.abs(nn.z)];const k=ax.indexOf(Math.max(...ax));
      let view=k==0?(nn.x>0?"right":"left"):k==1?(nn.y>0?"top":"bottom"):(nn.z>0?"back":"front");
      const cz=(a.z+b.z+c.z)/3,cy=(a.y+b.y+c.y)/3;let part="";
      if(k==2)part=inMag?"mag":cz>.13&&cz<.31?"stock":(cy<-.1&&cz>-.05)?"grip":"body";
      const key=view+part;(isl[key]??={view,min:[1e9,1e9],max:[-1e9,-1e9],parts:new Map()});const I=isl[key];if(!I.parts.has(mi))I.parts.set(mi,[]);I.parts.get(mi).push(...id);
      const [U,W]=views[view];for(const q of [a,b,c]){const u=q.dot(U),w=q.dot(W);I.min[0]=Math.min(I.min[0],u);I.min[1]=Math.min(I.min[1],w);I.max[0]=Math.max(I.max[0],u);I.max[1]=Math.max(I.max[1],w)}}});
  return {g,ms,isl}}
export function layout(isl){
  // Pixels per metre: the largest scale at which every island fits.
  for(S=3090*4;;S*=.99){if(S<3090*1.005&&S>3090*.995)S=3090;if((isl.right.max[0]-isl.right.min[0])*S<=N-124&&pack(isl)<=N-60)return pack(isl)}}
function pack(isl){const order=["right","top","left","bottom"];let y=PAD;const place=k=>{const I=isl[k];I.pw=Math.ceil((I.max[0]-I.min[0])*S);I.ph=Math.ceil((I.max[1]-I.min[1])*S)};Object.keys(isl).forEach(place);
  for(const k of order){const I=isl[k];I.x=Math.round((N-I.pw)/2);I.y=y+30;y=I.y+I.ph+PAD}
  let x=PAD,rowh=0;y+=30;for(const k of Object.keys(isl).filter(k=>!order.includes(k)).sort((a,b)=>isl[b].ph-isl[a].ph)){const I=isl[k];if(x+I.pw+PAD>N){x=PAD;y+=rowh+44;rowh=0}I.x=x;I.y=y;x+=I.pw+40;rowh=Math.max(rowh,I.ph)}
  return y+rowh}
export function sheet(v,mode){const {ms,isl}=plan(v);const end=layout(isl);const R=rr();R.setSize(N,N,false);R.autoClear=false;R.setClearColor(mode=="part"?0:mode=="zone"?0x0000ff:mode=="edge"?0xffffff:mode=="grid"?0x15191c:0x22282c,1);R.setScissorTest(false);R.setViewport(0,0,N,N);R.clear();R.setScissorTest(true);
  for(const I of Object.values(isl)){const s=new T.Scene();s.add(new T.AmbientLight(0xffffff,3.6));
    for(const [mi,ids] of I.parts){const m=ms[mi],geo=subset(m.geometry,ids);if(mode=="zone"||mode=="part"){const z=geo.attributes.paintZone,c=new Float32Array(ids.length*3),q=V3(),pos=geo.attributes.position;let mg=false;for(let u=m;u;u=u.parent)if(u.userData.isMag)mg=true;for(let i=0;i<ids.length;i+=3){let y=0,zz=0,lo=9;for(let d=0;d<3;d++){q.fromBufferAttribute(pos,i+d).applyMatrix4(m.matrixWorld);y+=q.y/3;zz+=q.z/3;lo=Math.min(lo,q.y)}for(let d=0;d<3;d++){const w=z?[z.getX(i+d),z.getY(i+d),z.getZ(i+d),z.getW(i+d)]:[0,0,0,0],on=w.some(Boolean);if(mode=="zone")c[3*(i+d)+(on?1:0)]=1;else{let k=on?w.findIndex(Boolean):mg?3:v!=1&&(y<-.12||lo<-.165)&&zz>-.03&&zz<.14?4:5;if(v!=1&&k==0&&zz<.16&&y<-.05)k=4;c[3*(i+d)+0]=(k&1)?1:0;c[3*(i+d)+1]=(k&2)?1:0;c[3*(i+d)+2]=(k&4)?1:0;if(k==0)c[3*(i+d)]=c[3*(i+d)+1]=c[3*(i+d)+2]=1}}}geo.setAttribute("color",new T.BufferAttribute(c,3))}const q=new T.Mesh(geo,(mode=="zone"||mode=="part")?new T.MeshBasicMaterial({vertexColors:true,side:2}):mode=="edge"?new T.MeshBasicMaterial({color:0xffffff,side:2,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}):mode=="grid"?new T.MeshBasicMaterial({color:0x59636a,side:2,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}):m.material);q.matrixAutoUpdate=false;q.matrix.copy(m.matrixWorld);s.add(q);
      if(mode=="edge"){const l=new T.LineSegments(new T.EdgesGeometry(geo,25),new T.LineBasicMaterial({color:0}));l.matrixAutoUpdate=false;l.matrix.copy(m.matrixWorld);s.add(l)}
      if(mode=="grid"){const l=new T.LineSegments(new T.WireframeGeometry(geo),new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.55}));l.matrixAutoUpdate=false;l.matrix.copy(m.matrixWorld);s.add(l)}}
    const [U,W,B]=views[I.view],w=I.pw/S,h=I.ph/S;const cam=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,20);const c=V3().addScaledVector(U,(I.min[0]+w/2)).addScaledVector(W,I.min[1]+h/2).addScaledVector(B,6);
    cam.matrixAutoUpdate=false;cam.matrix.makeBasis(U,W,B).setPosition(c);cam.updateMatrixWorld(true);
    R.setViewport(I.x,N-I.y-I.ph,I.pw,I.ph);R.setScissor(I.x,N-I.y-I.ph,I.pw,I.ph);R.clearDepth();R.render(s,cam)}
  R.setScissorTest(false);
  return {scale:S,u:R.domElement.toDataURL("image/png"),end,isl:Object.fromEntries(Object.entries(isl).map(([k,I])=>[k,{x:I.x,y:I.y,w:I.pw,h:I.ph,min:I.min}]))}}
export async function wear(v,url,yaw=.55){const {ms,isl}=plan(v);layout(isl);const map=await new T.TextureLoader().loadAsync(url);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;const s=new T.Scene(),g=new T.Group();s.background=new T.Color(0x20262a);s.add(g);
  for(const I of Object.values(isl)){const [U,W]=views[I.view];for(const [mi,ids] of I.parts){const m=ms[mi],geo=subset(m.geometry,ids),p=geo.attributes.position,uv=new Float32Array(p.count*2),q=V3();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);uv[2*i]=(I.x+(q.dot(U)-I.min[0])*S)/N;uv[2*i+1]=1-(I.y+I.ph-(q.dot(W)-I.min[1])*S)/N}geo.setAttribute("uv",new T.BufferAttribute(uv,2));const k=new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:.5,metalness:.25,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));k.matrixAutoUpdate=false;k.matrix.copy(m.matrixWorld);g.add(k);const o=new T.Mesh(geo,m.material);o.matrixAutoUpdate=false;o.matrix.copy(m.matrixWorld);g.add(o)}}
  s.add(new T.HemisphereLight(0xffffff,0x778088,3));const d=new T.DirectionalLight(0xffffff,2.5);d.position.set(4,5,2);s.add(d);
  const R=rr();R.autoClear=true;R.setSize(1800,900,false);R.setViewport(0,0,1800,900);const cam=new T.OrthographicCamera(-.72,.72,.36,-.36,.01,20);const c=new T.Box3().setFromObject(g).getCenter(V3());cam.position.set(c.x+5*Math.cos(yaw),c.y+1.6,c.z-5*Math.sin(yaw));cam.lookAt(c);R.render(s,cam);return R.domElement.toDataURL("image/png")}

export const wear2=async(v,url)=>[await wear(v,url,.12),await wear(v,url,.75),await wear(v,url,Math.PI-.5)];
