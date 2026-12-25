import * as T from "three";
import { haze, hazeFor } from "./mood.js";

// Compare opposite samples at matching distances. On a continuous plane
// their slopes cancel. A nearby surface on just one side darkens the joint.
const fragmentShader = `
  uniform sampler2D frame, depthMap;
  uniform vec2 pixel, clip;
  uniform float focus, dusk;
  // Suppression: soft corner blur, colour drain and a one-sided smear.
  uniform float fringe, smear, drain;
  uniform vec2 smearDir;
  varying vec2 coord;

  float distanceAt(vec2 uv){
    float d=texture2D(depthMap,uv).r;
    return clip.x*clip.y/mix(clip.y,clip.x,d);
  }
  float slope(float delta,float span){
    return delta*inversesqrt(delta*delta+span*span)
      *(1.-smoothstep(.16,.58,abs(delta)));
  }
  float contact(float z){
    float scale=focus/z;
    float radius=clamp(.19*scale,2.,23.);
    vec2 dir=vec2(.8,.6);
    float sum=0.;
    for(int i=0;i<8;i++){
      float r=(float(i)+1.)*.125*radius;
      vec2 offset=round(dir*r);
      float span=max(1.,length(offset))/scale;
      float left=z-distanceAt(coord-offset*pixel);
      float right=z-distanceAt(coord+offset*pixel);
      sum+=max(0.,slope(left,span)+slope(right,span)-.075);
      dir=mat2(.362,.932,-.932,.362)*dir;
    }
    return min(.53,sum*.105)*(1.-smoothstep(20.,40.,z));
  }

  // The same comparison over about a metre. It rounds off corners, the feet of
  // walls and the ground under crates and vehicles.
  float corner(float z){
    float scale=focus/z;
    float radius=clamp(.95*scale,5.,95.);
    float turn=6.283*fract(52.983*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec2 dir=vec2(cos(turn),sin(turn));
    float sum=0.;
    for(int i=0;i<6;i++){
      vec2 offset=dir*(float(i)+.7)*.16*radius;
      float span=length(offset)/scale;
      float left=z-distanceAt(coord-offset*pixel);
      float right=z-distanceAt(coord+offset*pixel);
      float rise=left*inversesqrt(left*left+span*span)*(1.-smoothstep(.6,1.7,abs(left)))
        +right*inversesqrt(right*right+span*span)*(1.-smoothstep(.6,1.7,abs(right)));
      sum+=max(0.,rise-.12);
      dir=mat2(.362,.932,-.932,.362)*dir;
    }
    return min(.42,sum*.1)*(1.-smoothstep(24.,46.,z));
  }

  void main(){
    vec3 color=texture2D(frame,coord).rgb;
    vec2 p=coord-.5;
    if(smear>.01){
      float w=smear*smoothstep(.04,.46,dot(p,smearDir));
      if(w>.01){
        vec3 sum=color;
        for(int i=1;i<6;i++)sum+=texture2D(frame,coord-p*(float(i)*.016*w)).rgb;
        color=mix(color,sum/6.,min(1.,w*1.4));
      }
    }
    // Soft blur creeping in from the corners (named fringe for the uniform).
    if(fringe>.01){
      float w=fringe*smoothstep(.1,.42,dot(p,p)*1.6);
      if(w>.01){
        vec2 r=pixel*(1.5+4.5*w);
        vec3 soft=texture2D(frame,coord+vec2(r.x,r.y)).rgb
          +texture2D(frame,coord+vec2(-r.x,r.y)).rgb
          +texture2D(frame,coord+vec2(r.x,-r.y)).rgb
          +texture2D(frame,coord+vec2(-r.x,-r.y)).rgb
          +texture2D(frame,coord+vec2(2.*r.x,0.)).rgb
          +texture2D(frame,coord-vec2(2.*r.x,0.)).rgb
          +texture2D(frame,coord+vec2(0.,2.*r.y)).rgb
          +texture2D(frame,coord-vec2(0.,2.*r.y)).rgb;
        color=mix(color,soft/8.,min(1.,w*1.3));
      }
    }
    if(drain>.005)color=mix(color,vec3(dot(color,vec3(.2126,.7152,.0722))),drain);
    float z=distanceAt(coord);
    if(z<40.)color*=1.-contact(z)*vec3(1.,.92,.8);
    if(dusk>0.&&z<46.)color*=1.-dusk*corner(z)*vec3(1.,.94,.84);
    // Warm highlights, blue skylight in the shadows, gentle corner falloff.
    float luma=dot(color,vec3(.2126,.7152,.0722));
    color=mix(vec3(luma),color,1.08);
    color*=mix(vec3(.97,1.015,1.06),vec3(1.09,1.04,.97),smoothstep(.04,.52,luma));
    if(dusk>0.){
      // One palette: teal grey shade, amber light and less poisonous greens.
      float green=max(0.,color.g-max(color.r,color.b));
      color.g-=.42*dusk*green;
      color.r+=.16*dusk*green;
      color*=mix(vec3(1.),mix(vec3(.93,1.,1.1),vec3(1.06,1.,.92),smoothstep(.02,.4,luma)),dusk);
    }
    vec2 q=coord-.5;
    color*=1.045-.41*dot(q,q);
    gl_FragColor=vec4(max(color,vec3(0.)),1.);
    #include <colorspace_fragment>
  }
`;

export function contactPass(renderer, scene, camera) {
  const size = new T.Vector2();
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    colorSpace: T.SRGBColorSpace,
    samples: Math.min(4, renderer.capabilities.maxSamples),
  });
  const uniforms = {
    frame: { value: target.texture },
    depthMap: { value: target.depthTexture },
    clip: { value: new T.Vector2(camera.near, camera.far) },
    pixel: { value: new T.Vector2() },
    focus: { value: 1 },
    dusk: { value: 0 },
    fringe: { value: 0 },
    smear: { value: 0 },
    drain: { value: 0 },
    smearDir: { value: new T.Vector2(0, 1) },
  };
  const screen = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 coord;
    void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader,
    }),
  );
  screen.frustumCulled = false;
  const ortho = new T.OrthographicCamera();
  function render(quality) {
    hazeFor(quality < 1);
    uniforms.dusk.value = haze.amount;
    if (quality < 1) {
      target.setSize(1, 1);
      renderer.render(scene, camera);
      return;
    }
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x, size.y);
    uniforms.pixel.value.set(1 / size.x, 1 / size.y);
    uniforms.focus.value = size.y * 0.5 * camera.projectionMatrix.elements[5];
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    // Include both passes in the development counters.
    renderer.info.autoReset = false;
    renderer.render(screen, ortho);
    renderer.info.autoReset = true;
  }
  // Compile every material in the scene, hidden pools and spare gear
  // included, with the same output settings as the frame. Otherwise each
  // program is built the first time its object is seen: the first kill,
  // spark or turn towards a new building stalls a frame for tens of ms.
  render.warm = (quality) => {
    renderer.setRenderTarget(quality < 1 ? null : target);
    const ready = renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
    const textures = new Set();
    scene.traverse((node) => {
      for (const material of [node.material ?? []].flat()) {
        for (const value of Object.values(material))
          if (value?.isTexture) textures.add(value);
        for (const u of Object.values(material.uniforms ?? {}))
          if (u.value?.isTexture) textures.add(u.value);
      }
    });
    // Upload textures now instead of on their first draw.
    for (const texture of textures)
      if (!texture.isRenderTargetTexture) renderer.initTexture(texture);
    // Never hold the loading screen on a driver that does not answer.
    return Promise.race([
      ready,
      new Promise((resolve) => setTimeout(resolve, 6000)),
    ]);
  };
  // Screen-space suppression treatment, set each frame by the game.
  render.suppress = (fringe, smear, dx, dy, drain = 0) => {
    uniforms.drain.value = drain;
    uniforms.fringe.value = fringe;
    uniforms.smear.value = smear;
    uniforms.smearDir.value.set(dx, dy);
  };
  return render;
}
