import * as T from "three";

// Periodic noise at several scales. The blue channel stores individual
// pebble profiles so the colour and grazing light follow the same relief.
function mineralMap() {
  const size = 512;
  let seed = 719;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pixels = new Uint8ClampedArray(size * size * 4);
  const relief = new Float32Array(size * size);
  const fine = new Float32Array(size * size);
  for (let cells = 4; cells <= 256; cells *= 2) {
    const grid = Float32Array.from(
      { length: cells * cells },
      () => random() - 0.5,
    );
    const amp = (4 / cells) ** 0.57;
    for (let y = 0; y < size; y++) {
      const row = (y * cells) / size,
        j = Math.floor(row);
      const a = j * cells,
        b = ((j + 1) % cells) * cells;
      const v = T.MathUtils.smoothstep(row - j, 0, 1);
      for (let x = 0; x < size; x++) {
        const col = (x * cells) / size,
          i = Math.floor(col),
          k = (i + 1) % cells;
        const u = T.MathUtils.smoothstep(col - i, 0, 1);
        const low = grid[a + i] * (1 - u) + grid[a + k] * u;
        const high = grid[b + i] * (1 - u) + grid[b + k] * u;
        const value = (low * (1 - v) + high * v) * amp;
        relief[y * size + x] += value;
        if (cells >= 32) fine[y * size + x] += value;
      }
    }
  }
  for (let i = 0; i < relief.length; i++) {
    pixels[4 * i] = 128 + relief[i] * 176;
    pixels[4 * i + 1] = 128 + fine[i] * 510;
    pixels[4 * i + 3] = random() * 255;
  }
  for (let i = 0; i < 3900; i++) {
    const x = random() * size,
      y = random() * size;
    const r = 1.1 + random() ** 4 * 6,
      tilt = random() - 0.5,
      strength = 90 + 165 * random();
    for (let j = Math.floor(y - r); j <= y + r; j++)
      for (let k = Math.floor(x - r * 1.5); k <= x + r * 1.5; k++) {
        const d =
          ((k - x + tilt * (j - y)) ** 2 + 1.74 * (j - y) ** 2) / (r * r);
        const index =
          4 * (((j + size) % size) * size + ((k + size) % size)) + 2;
        if (d < 1)
          pixels[index] = Math.max(pixels[index], strength * (1 - d * d));
      }
  }
  const map = new T.DataTexture(new Uint8Array(pixels.buffer), size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
const grain = mineralMap();

export const finish = {
  steel: 0,
  siding: 1,
  wood: 2,
  stone: 3,
  concrete: 4,
  glass: 5,
  bark: 6,
  boards: 7,
  canvas: 8,
};

// Surface gradient in view space, with height in metres. Only the lighting
// normal moves, keeping collisions, silhouettes and shadow coordinates intact.
const relief = `
 vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition);
 vec3 a=cross(dy,normal), b=cross(normal,dx);
 float det=dot(dx,a);
 vec3 slope=(dFdx(height)*a+dFdy(height)*b)*sign(det)/max(abs(det),1.e-9);
 normal=normalize(normal-slope/(1.+length(slope)*1.6));
`;

function applySurface(material, code, ground = false) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grainMap = { value: grain };
    const varyings =
      "varying vec3 site; varying vec3 axis; flat varying float surface;\n";
    shader.vertexShader =
      varyings +
      (ground ? "" : "attribute float finishId;\n") +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      site=(modelMatrix*vec4(position,1.)).xyz;
      axis=normal;
      surface=${ground ? "0." : "finishId"};`,
      );
    shader.fragmentShader =
      varyings +
      "uniform sampler2D grainMap;\n" +
      shader.fragmentShader
        .replace("#include <normal_fragment_maps>", code + relief)
        .replace(
          "#include <opaque_fragment>",
          `
        vec3 viewDir=normalize(vViewPosition);
        vec3 reflection=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
        float fresnel=pow(1.-saturate(dot(viewDir,normal)),3.);
        float sky=smoothstep(-.16,.65,reflection.y);
        #ifdef OUTPOST_DAY
          sky*=outpostDay;
        #endif
        outgoingLight+=shine*(.025+.26*fresnel)*sky*vec3(.69,.85,1.);
        if(surface==5.){
          float horizon=smoothstep(.06,.17,reflection.y+.32*(texture2D(grainMap,reflection.xz*3.).r-.5));
          outgoingLight+=vec3(.24,.43,.65)*(.052+.35*fresnel+.26*horizon+.21*sky);
        }
        #include <opaque_fragment>`,
        );
  };
  material.customProgramCacheKey = () => (ground ? "ground" : "structures");
  return material;
}

export const scenery = applySurface(
  new T.MeshLambertMaterial({ vertexColors: true }),
  `
 vec3 n=abs(normalize(axis));
 vec2 uv=n.y>.74?site.xz:vec2(n.x>n.z?site.z:site.x,site.y);
 vec4 patina=texture2D(grainMap,uv*.46);
 vec4 micro=texture2D(grainMap,uv*1.38);
 float wear=patina.r-.5, pits=patina.g-.5;
 float height=surface==5.?0.:.00036*micro.g;
 float shine=.59;
 vec3 tint=vec3(1.);
 if(surface==3.){
    vec3 w=n*n*n*n;
    w/=dot(w,vec3(1.));
    vec4 stone=texture2D(grainMap,site.xy*.51)*w.z+
               texture2D(grainMap,site.zy*.51)*w.x+
               texture2D(grainMap,site.xz*.51)*w.y;
    float seam=abs(stone.r-.42+.13*(stone.g-.5));
    float crack=1.-smoothstep(.0,.047,seam);
    float moss=smoothstep(.49,.81,stone.r+.24*stone.g+.28*axis.y-.17);
    tint=mix(vec3(.86,.95,1.08),vec3(1.27,1.1,.94),stone.r);
    tint=mix(tint,vec3(.62,.79,.34),moss*.83);
    tint*=.59+.42*stone.g+.46*stone.r-.26*crack+.14*(stone.a-.5);
    height=.021*stone.r+.003*stone.g-.0018*crack;
    shine=.13;
 }else if(surface==8.){
    vec2 weave=uv*90.;
    float threads=sin(weave.x*6.283)*sin(weave.y*6.283);
    threads*=1.-smoothstep(.15,.55,length(fwidth(weave)));
    tint*=.95+.19*wear+.15*pits+.12*threads;
    height=.00046*micro.g+.00014*threads;
    shine=.04;
 }else if(surface==2.||surface>=6.){
    if(surface==7.)uv=uv.yx;
    vec2 wood=uv*vec2(2.9,.37);
    wood.x+=.12*wear+.035*pits;
    vec4 fibre=texture2D(grainMap,wood);
    float ring=wood.x*26.+fibre.r*2.4;
    float lines=sin(ring*6.283)*(1.-smoothstep(.12,.6,fwidth(ring)));
    float cut=smoothstep(.63,.91,fibre.g);
    float bark=surface==6.?1.:0.;
    tint*=.55+.53*fibre.r+.39*fibre.g+.12*lines-.31*cut+.17*wear;
    tint=mix(tint,tint*vec3(.55,.53,.47),bark*cut);
    height=(.0016+bark*.006)*(fibre.r+.43*fibre.g-.25*cut+.09*lines);
    shine=.09;
 }else if(surface==4.){
    tint*=.93+.47*wear+.46*pits+.19*(micro.a-.5)-.38*micro.b;
    height=.003*patina.g-.001*micro.b;
    shine=.14;
    if(n.y>.9){
      vec2 seam=abs(fract(uv/2.)-.5);
      float joint=1.-smoothstep(.001,.0035+fwidth(uv.x)*.18,min(seam.x,seam.y));
      tint*=1.-.52*joint;
    }
 }else{
    float streak=texture2D(grainMap,uv*vec2(2.1,.14)).g;
    float oxide=smoothstep(.77,1.12,patina.r+.38*pits+.21*streak);
    tint*=.97+.19*wear+.22*pits+.14*(streak-.5)+.12*(micro.a-.5);
    tint=mix(tint,vec3(1.1,.58,.32),oxide*.73);
    if(surface==1.){
      float phase=uv.x*4.88;
      float aa=1.-smoothstep(.18,.65,fwidth(phase));
      float rib=abs(fract(phase)-.5);
      float fold=smoothstep(.31,.40,rib);
      height+=aa*fold*.006;
      tint*=1.+aa*(.09*fold-.34*smoothstep(.417,.5,rib));
      tint*=1.-.33*smoothstep(3.54,4.42,site.y);
    }
 }
 float dust=1.-smoothstep(.0,.66,site.y+wear*.29);
 tint*=1.-dust*(1.-abs(axis.y))*.51;
 diffuseColor.rgb*=max(tint,vec3(.19));
`,
);

export function soil(map) {
  return applySurface(
    new T.MeshLambertMaterial({ map }),
    `
    vec2 p=site.xz;
    vec4 broad=texture2D(grainMap,p*.084);
    vec4 soil=texture2D(grainMap,p*.39+broad.r*.032);
    vec4 grit=texture2D(grainMap,p*1.18);
    float grass=smoothstep(-.026,.028,diffuseColor.g-diffuseColor.r);
    float cluster=smoothstep(.21,.72,broad.g+.37*(soil.r-.5));
    float pebble=soil.b*cluster+.58*grit.b;
    float height=.013*pebble+.007*soil.g+.002*grit.g+.026*broad.g;
    float shine=.04;
    float light=.98+.32*(broad.r-.5)+.29*(soil.r-.5)+.29*(grit.g-.5)+.19*(grit.a-.5);
    diffuseColor.rgb*=light*mix(vec3(1.,.98,.96),vec3(.68,.87,.7),grass);
    diffuseColor.rgb*=1.+pebble*(1.9*broad.r-.72)-.21*soil.g;
    diffuseColor.rgb+=vec3(.088,.08,.063)*pebble;
  `,
    true,
  );
}

export function camouflage(shader) {
  shader.uniforms.grainMap = { value: grain };
  shader.vertexShader =
    "attribute float printMask; varying float coverage;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n coverage=printMask;",
    );
  shader.fragmentShader =
    "uniform sampler2D grainMap; varying float coverage;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
    vec4 printMap=texture2D(grainMap,vMapUv);
    float dyeMask=printMap.r+.18*(printMap.g-.5);
    vec3 printColor=mix(vec3(.48,.54,.56),vec3(1.09),smoothstep(.29,.335,dyeMask));
    printColor=mix(printColor,vec3(1.74,1.46,1.1),smoothstep(.60,.64,dyeMask));
    printColor=mix(printColor,vec3(.42,.52,.45),smoothstep(.76,.88,printMap.g));
    diffuseColor.rgb*=mix(vec3(1.),printColor,coverage);
    `,
    );
}
