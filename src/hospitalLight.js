import { interiors, lamps, lit } from "./hospitalPlan.js";

// Lamplight of the hospital, written into every lit material like the lamps of
// the bunker. It costs no draw calls and adds no lights to the scene. Fragments
// outside the hospital leave at the first line.
const f = (n) => Number(n).toFixed(3);
const vec = (...v) => "vec" + v.length + "(" + v.map(f).join(",") + ")";

const lamp = ({ at, color, power, reach, normal }) => {
  const call = `sum+=duskLamp(p,n,${vec(...at)},${f(reach)})*${vec(...color.map((c) => c * power))};`;
  if (!normal) return call;
  // The wall the lamp hangs on is up to 1.2 m behind it.
  const [x, z] = normal;
  const side = x ? `(p.x-(${f(at[0])}))*${f(x)}` : `(p.z-(${f(at[2])}))*${f(z)}`;
  return `if(${side}>-1.25)` + call;
};

const room = ({ x, z, w, d, top, door, power, at, canvas }) => `{
    vec2 q=p.xz-${vec(x, z)};
    if(p.y<${f(top)}&&abs(q.x)<${f(w / 2)}&&abs(q.y)<${f(d / 2)}){
      vec3 to=${vec(...at)}-p;
      float s=dot(to,to);
      sum*=${canvas ? ".72" : ".55"};
      sum+=${vec(power, power * 0.66, power * 0.33)}*(${canvas ? ".62+.38" : ".4+.6"}*max(0.,dot(n,to)*inversesqrt(s+.01)))/(1.+.045*s);
    }else{
      // A fan of light on the ground in front of the open door.
      float out_=q.y-${f(d / 2)};
      if(out_>0.&&out_<9.&&p.y<3.2){
        float fan=1.-smoothstep(${f(door * 0.75)},${f(door * 1.15)},abs(q.x)/(1.+.16*out_));
        sum+=${vec(power * 0.9, power * 0.58, power * 0.27)}*fan*pow(1.-out_/9.,2.)*(.35+.65*max(0.,n.y*.6-n.z*.5));
      }
    }
  }`;

export const hospitalLight = `
vec3 duskLamp(vec3 p,vec3 n,vec3 at,float reach){
  vec3 to=at-p;
  float s=dot(to,to), k=1.-s/(reach*reach);
  if(k<=0.)return vec3(0.);
  return vec3(k*k*(.28+.72*max(0.,dot(n,to)*inversesqrt(s+.01)))/(1.+.16*s));
}
// Adds the lamps to the light of the sky. Rooms keep about half of the sky.
vec3 hospitalLamps(vec3 p,vec3 viewNormal,vec3 sky){
  vec3 sum=sky;
  if(p.x<${f(lit.west)}||p.x>${f(lit.east)}||p.z<${f(lit.north)}||p.z>${f(lit.south)}||p.y>9.)return sum;
  vec3 n=(vec4(viewNormal,0.)*viewMatrix).xyz;
  ${lamps.map(lamp).join("\n  ")}
  ${interiors.map(room).join("\n  ")}
  return sum;
}
`;
