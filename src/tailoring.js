import * as T from "three";
import { fabric } from "./art.js";

// A single tube follows the bent arm. Both segments share the elbow rings,
// so no cut face is exposed as the hands move from rest to an aiming pose.
export function sleeveMesh(parent,side){
 const steps=24;
 // Segment position, width, depth, shading at the seam.
 const profile=[
 [-.26,.012,.014,.85],[-.23,.049,.054,.98],[-.15,.077,.081,1.05],
 [-.04,.091,.098,1.04],[.13,.098,.101,1],[.28,.094,.096,1],
 [.322,.092,.094,1],[.329,.093,.095,1],[.407,.088,.09,1],[.414,.086,.089,.84],[.435,.085,.088,.82],[.46,.083,.086,.95],[.56,.077,.082,1],
 [.64,.073,.077,.85],[.69,.079,.081,1.04],[.72,.076,.078,.99],
 [.76,.069,.07,.78],[.8,.077,.08,1.05],[.84,.076,.079,1],
 [.9,.069,.074,.94],[.96,.066,.071,1],[1,.068,.071,.96],
 [1.06,.07,.072,1],[1.14,.073,.075,1],[1.24,.072,.076,1],
 [1.36,.068,.07,.97],[1.44,.061,.064,.91],[1.49,.066,.07,1.03],
 [1.54,.063,.065,.97],[1.57,.056,.058,.8],[1.61,.059,.06,.93],
 [1.66,.054,.055,.86],[1.72,.049,.051,.77],[1.76,.04,.04,.7]
 ];
 const indices=[],colors=[],uv=[],rings=[];
 const base=new T.Color(0x45675f), gold=new T.Color(0xe4ac52), piping=new T.Color(0x233d3a);
 for(const [j,[t,w,d,light]] of profile.entries()){
   const ring=[];
   const tint=t>=.329&&t<=.407?gold:t>=.414&&t<=.435?piping:base;
   for(let i=0;i<steps;i++){
     const a=i/steps*Math.PI*2;
     const c=Math.cos(a),s=Math.sin(a);
     const fold=.004*Math.sin(3*a+9*t)+.002*Math.cos(6*a-5*t);
     ring.push([(w+fold)*c,(d+fold)*s,Math.sin(a+7*t)*.008]);
     const edge=i===6||i===18?.83:1;
     const shade=light*edge*(1+.055*Math.sin(a*3+9*t));
     colors.push(tint.r*shade,tint.g*shade,tint.b*shade);
     uv.push(i/steps,t*.58);
     if(j){
       const k=(j-1)*steps+i,n=(j-1)*steps+(i+1)%steps;
       indices.push(k,n,k+steps,n,n+steps,k+steps);
     }
   }
   rings.push(ring);
 }
 const geometry=new T.BufferGeometry();
 const position=new T.BufferAttribute(new Float32Array(colors.length),3).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute("position",position);
 geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
 geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
 geometry.setIndex(indices);
 const mesh=new T.Mesh(geometry,fabric);
 mesh.castShadow=mesh.receiveShadow=true;
 mesh.frustumCulled=false;
 parent.add(mesh);
 const center=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),tangent=new T.Vector3(),xAxis=new T.Vector3(),zAxis=new T.Vector3();
 return (shoulder,elbow,wrist)=>{
   a.subVectors(elbow,shoulder).normalize();
   b.subVectors(wrist,elbow).normalize();
   xAxis.set(side,0,0);
   let k=0;
   for(const [j,[t]] of profile.entries()){
     const mix=T.MathUtils.smoothstep(t,.72,1.26);
     tangent.lerpVectors(a,b,mix).normalize();
     zAxis.crossVectors(tangent,xAxis).normalize();
     xAxis.crossVectors(zAxis,tangent).normalize();
     if(t<=1)center.lerpVectors(shoulder,elbow,t);
     else center.lerpVectors(elbow,wrist,t-1);
     if(t<0)center.x+=t*.175*side;
     for(const [u,v,h] of rings[j]){
       position.setXYZ(k++,center.x+xAxis.x*u+zAxis.x*v+tangent.x*h,
        center.y+xAxis.y*u+zAxis.y*v+tangent.y*h,
        center.z+xAxis.z*u+zAxis.z*v+tangent.z*h);
     }
   }
   position.needsUpdate=true;
   geometry.computeVertexNormals();
 };
}

// Shape diagonal tension folds into the garment instead of stacking bands.
export function drape(mesh,regions){
 const geo=mesh.geometry,p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(x,z);
   let offset=0;
   for(const [level,slope,amplitude,span] of regions){
     const u=(y-level-slope*Math.sin(a+.7)-.006*Math.sin(2*a))/span;
     offset+=amplitude*(Math.exp(-u*u)-.64*Math.exp(-((u-1.42)**2)));
   }
   p.setXYZ(i,x+Math.sin(a)*offset,y,z+Math.cos(a)*offset);
 }
 geo.computeVertexNormals();
}

// Padded canvas panels with a soft rectangular cross-section and a stitched lip.
export function panel(parent,color,x,y,z,w,h,d){
 const rings=[[-.5,.72],[-.47,.9],[-.39,.98],[-.24,1],[0,1.02],[.2,1],[.36,.98],[.455,.91],[.49,.78],[.5,.59]];
 const vertices=[],indices=[],n=32;
 const rounded=v=>Math.sign(v)*Math.pow(Math.abs(v),.55);
 rings.forEach(([height,scale],j)=>{
   for(let i=0;i<n;i++){
     const a=i*2*Math.PI/n;
     const bulge=scale*(1+.018*Math.sin(5*a+11*height));
     vertices.push(x+w*.5*rounded(Math.sin(a))*bulge,y+h*height,z+d*.5*rounded(Math.cos(a))*bulge);
     if(j){
      const k=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
      indices.push(k,b,k+n,b,b+n,k+n);
     }
   }
 });
 const last=(rings.length-1)*n;
 for(let j=1;j<n-1;j++)indices.push(0,j+1,j,last,last+j,last+j+1);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const shape=new T.Mesh(geometry,new T.MeshLambertMaterial({color}));
 parent.add(shape);
 return shape;
}
