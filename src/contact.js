import * as T from "three";

// Compare opposite samples at matching distances. On a continuous plane
// their slopes cancel. A nearby surface on just one side darkens the joint.
const fragmentShader = `
  uniform sampler2D frame, depthMap;
  uniform vec2 pixel, clip;
  uniform float focus;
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

  void main(){
    vec3 color=texture2D(frame,coord).rgb;
    float z=distanceAt(coord);
    if(z<40.)color*=1.-contact(z)*vec3(1.,.92,.8);
    // Warm highlights, blue skylight in the shadows, gentle corner falloff.
    float luma=dot(color,vec3(.2126,.7152,.0722));
    color=mix(vec3(luma),color,1.08);
    color*=mix(vec3(.97,1.015,1.06),vec3(1.09,1.04,.97),smoothstep(.04,.52,luma));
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
  return function render(quality) {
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
  };
}
