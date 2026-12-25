import * as T from "three";

// Light that spills over bright lamps, signs and the sun, and rays of the low
// sun between trees and roofs. Everything runs at a quarter of the resolution
// or less.
const steps = 4;
const pass = (uniforms, fragmentShader) =>
  new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: "varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader,
  });

export function glowPass(renderer, camera, sun) {
  const make = () => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false });
  const down = Array.from({ length: steps }, make),
    up = Array.from({ length: steps - 1 }, make);
  const bright = pass(
    { frame: { value: null }, depthMap: { value: null }, pixel: { value: new T.Vector2() }, sunAt: { value: new T.Vector3() }, aspect: { value: 1 } },
    `uniform sampler2D frame, depthMap; uniform vec2 pixel; uniform vec3 sunAt; uniform float aspect;
varying vec2 coord;
vec3 over(vec2 uv){
  vec3 c=min(texture2D(frame,uv).rgb,vec3(6.));
  float l=max(c.r,max(c.g,c.b));
  float k=smoothstep(.9,1.6,l);
  return c*k/(1.+.35*l);
}
void main(){
  vec3 sum=.25*(over(coord+pixel)+over(coord-pixel)+over(coord+vec2(pixel.x,-pixel.y))+over(coord+vec2(-pixel.x,pixel.y)));
  if(sunAt.z>.005){
    // Follow the way to the sun and count how much open sky lies on it.
    vec2 way=(sunAt.xy-coord)/22.;
    vec2 at=coord+way*fract(52.983*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec3 rays=vec3(0.);
    float fade=1.;
    for(int i=0;i<22;i++){
      vec2 inside=step(vec2(0.),at)*step(at,vec2(1.));
      vec2 off=(at-sunAt.xy)*vec2(aspect,1.);
      float open=step(.99999,texture2D(depthMap,at).r)*inside.x*inside.y;
      rays+=open*fade*exp(-9.*dot(off,off))*vec3(1.,.63,.34);
      fade*=.955;
      at+=way;
    }
    vec2 far=(coord-sunAt.xy)*vec2(aspect,1.);
    sum+=rays*sunAt.z*.05*exp(-1.6*dot(far,far));
  }
  gl_FragColor=vec4(sum,1.);
}`,
  );
  const shrink = pass(
    { frame: { value: null }, pixel: { value: new T.Vector2() } },
    `uniform sampler2D frame; uniform vec2 pixel; varying vec2 coord;
void main(){
  vec3 c=texture2D(frame,coord).rgb*4.;
  c+=texture2D(frame,coord+pixel).rgb+texture2D(frame,coord-pixel).rgb;
  c+=texture2D(frame,coord+vec2(pixel.x,-pixel.y)).rgb+texture2D(frame,coord+vec2(-pixel.x,pixel.y)).rgb;
  gl_FragColor=vec4(c/8.,1.);
}`,
  );
  const grow = pass(
    { frame: { value: null }, base: { value: null }, pixel: { value: new T.Vector2() } },
    `uniform sampler2D frame, base; uniform vec2 pixel; varying vec2 coord;
void main(){
  vec3 c=2.*(texture2D(frame,coord+vec2(pixel.x,0.)).rgb+texture2D(frame,coord-vec2(pixel.x,0.)).rgb
    +texture2D(frame,coord+vec2(0.,pixel.y)).rgb+texture2D(frame,coord-vec2(0.,pixel.y)).rgb);
  c+=texture2D(frame,coord+pixel).rgb+texture2D(frame,coord-pixel).rgb
    +texture2D(frame,coord+vec2(pixel.x,-pixel.y)).rgb+texture2D(frame,coord+vec2(-pixel.x,pixel.y)).rgb;
  gl_FragColor=vec4(.62*texture2D(base,coord).rgb+.85*c/12.,1.);
}`,
  );
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), bright),
    ortho = new T.OrthographicCamera();
  quad.frustumCulled = false;
  const draw = (material, target) => {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quad, ortho);
  };
  const ahead = new T.Vector3(),
    at = new T.Vector3();
  return (source, width, height) => {
    down.forEach((t, i) => {
      const w = Math.max(1, width >> (i + 2)),
        h = Math.max(1, height >> (i + 2));
      t.setSize(w, h);
      up[i]?.setSize(w, h);
    });
    const u = bright.uniforms;
    u.frame.value = source.texture;
    u.depthMap.value = source.depthTexture;
    u.pixel.value.set(1 / width, 1 / height);
    u.aspect.value = width / height;
    const facing = camera.getWorldDirection(ahead).dot(sun);
    at.copy(camera.position).addScaledVector(sun, 100).project(camera);
    u.sunAt.value.set(at.x / 2 + 0.5, at.y / 2 + 0.5, T.MathUtils.smoothstep(facing, 0.35, 0.8));
    draw(bright, down[0]);
    for (let i = 1; i < steps; i++) {
      shrink.uniforms.frame.value = down[i - 1].texture;
      shrink.uniforms.pixel.value.set(1 / down[i - 1].width, 1 / down[i - 1].height);
      draw(shrink, down[i]);
    }
    let last = down[steps - 1];
    for (let i = steps - 2; i >= 0; i--) {
      grow.uniforms.frame.value = last.texture;
      grow.uniforms.base.value = down[i].texture;
      grow.uniforms.pixel.value.set(1 / last.width, 1 / last.height);
      draw(grow, up[i]);
      last = up[i];
    }
    return last.texture;
  };
}
