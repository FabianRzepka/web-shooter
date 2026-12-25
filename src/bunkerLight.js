import { back, clear, corridor, east, entrance, front, lamps, rooms, service, west } from "./bunkerPlan.js";

// Light inside the bunker, written into every lit material. The sun and the sky
// fade out behind the entrances and the emergency lamps take over. Constants
// cost no draw calls, and the number of lights in the scene stays the same.
const f = (n) => Number(n).toFixed(3);
const vec = (...v) => "vec" + v.length + "(" + v.map(f).join(",") + ")";
const inRoom = ({ x0, x1, z0, z1 }) =>
  `p.x>${f(x0)}&&p.x<${f(x1)}&&p.z>${f(z0)}&&p.z<${f(z1)}`;

export const bunkerLight = `
float bunkerDay(vec3 p){
  if(p.x<${f(west)}||p.x>${f(east + 0.4)}||p.z<${f(front - 0.1)}||p.z>${f(back)}||p.y>${f(clear + 0.15)})return 1.;
  float inside=smoothstep(${f(front - 0.1)},${f(front + 0.6)},p.z)*(1.-smoothstep(${f(east - 0.3)},${f(east + 0.4)},p.x));
  float open=0.;
  if(p.z>${f(corridor.north)}){
    if(p.z<${f(corridor.south)})open=1.-smoothstep(.3,6.,distance(p.xz,${vec(east, service.z)}));
  }else if(${inRoom(rooms[1])})open=1.-smoothstep(.5,8.,distance(p.xz,${vec(entrance.x, front)}));
  return 1.-inside*(1.-.62*open*open);
}
vec3 bunkerLamp(vec3 p,vec3 n,vec3 at,vec3 tone){
  vec3 to=at-p;
  float d=dot(to,to);
  return tone*(.36+.64*max(0.,dot(n,to)*inversesqrt(d+.01)))/(1.+.2*d);
}
vec3 bunkerLamps(vec3 p,vec3 n){
  vec3 sum=vec3(.2,.27,.27)*(.8+.2*n.y);
  ${rooms
    .map(
      (room) =>
        `if(${inRoom(room)}){${lamps
          .filter((l) => l.room === room.id)
          .map(({ at, color, power }) => `sum+=bunkerLamp(p,n,${vec(...at)},${vec(...color.map((c) => c * power))});`)
          .join("")}}`,
    )
    .join("else ")}
  return sum;
}
`;
