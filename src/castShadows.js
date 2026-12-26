import * as T from "three";

// Sun shadows of characters beyond the close cascade. The wide sun map holds
// only the static world, so a second small map follows the player and draws
// nothing but the people. A low sun needs far less height than width.
export const reach = 46;
const height = 18,
  depth = 140,
  layer = 3;

const map = { value: null },
  matrix = { value: new T.Matrix4() },
  // On or off, then the size of a texel.
  state = { value: new T.Vector3() };
export const castUniforms = { castMap: map, castMatrix: matrix, castState: state };
export const castLight = `
uniform highp sampler2DShadow castMap;
uniform mat4 castMatrix;
uniform vec3 castState;
float castShade(vec3 p){
  if(castState.x<.5)return 1.;
  vec3 at=(castMatrix*vec4(p,1.)).xyz;
  vec2 rim=min(at.xy,1.-at.xy);
  if(rim.x<=0.||rim.y<=0.||at.z>=1.)return 1.;
  at.z-=.0007;
  vec2 t=castState.yz*.8;
  float open=.25*(texture(castMap,at+vec3(t.x,t.y*.4,0.))+texture(castMap,at+vec3(-t.x,-t.y*.4,0.))
    +texture(castMap,at+vec3(-t.x*.4,t.y,0.))+texture(castMap,at+vec3(t.x*.4,-t.y,0.)));
  return mix(1.,open,smoothstep(0.,.06,min(rim.x,rim.y)));
}
`;

// A person and the shadow that a low sun draws behind them, as one ball.
// Uneven ground makes the shadow longer than on a floor.
const ball = new T.Sphere(new T.Vector3(), 7);
export const shadowInView = (at, axis, frustum) =>
  frustum.intersectsSphere((ball.center.copy(at).addScaledVector(axis, -4), ball));

export function castShadows(renderer) {
  const camera = new T.OrthographicCamera(-reach, reach, height, -height, 1, depth);
  camera.layers.set(layer);
  // Lists the characters without taking them out of the game scene.
  const people = new T.Scene();
  people.matrixAutoUpdate = people.matrixWorldAutoUpdate = false;
  people.overrideMaterial = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide, fog: false });
  let target,
    turn = 0;
  const bias = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const right = new T.Vector3(),
    up = new T.Vector3(),
    at = new T.Vector3(),
    frustum = new T.Frustum(),
    seen = new T.Matrix4();
  function size(width) {
    if (target?.width === width) return;
    target?.dispose();
    target?.depthTexture.dispose();
    const shade = new T.DepthTexture(width, width / 2);
    shade.compareFunction = T.LessEqualCompare;
    shade.minFilter = shade.magFilter = T.LinearFilter;
    target = new T.WebGLRenderTarget(width, width / 2, { depthTexture: shade });
    map.value = shade;
    state.value.set(0, 1 / width, 2 / width);
    draw();
  }
  function draw() {
    const { autoClear } = renderer;
    const before = renderer.getRenderTarget();
    const { needsUpdate } = renderer.shadowMap;
    renderer.shadowMap.needsUpdate = false;
    renderer.autoClear = true;
    renderer.setRenderTarget(target);
    renderer.render(people, camera);
    renderer.setRenderTarget(before);
    renderer.autoClear = autoClear;
    renderer.shadowMap.needsUpdate = needsUpdate;
  }
  // Clothes and weapons change, so each root is looked through now and then.
  const mark = (root) => root.traverse((node) => node.castShadow && node.layers.enable(layer));
  size(2048);
  return {
    quality: (q) => size(q >= 1 ? 2048 : 1024),
    off() {
      state.value.x = 0;
    },
    // `all` draws everyone once, near or far, so that no shader is built later.
    // `view` is the camera of the player: a shadow nobody sees is not drawn.
    draw(movers, pos, axis, all = false, view = null) {
      if (all) movers.forEach(mark);
      else mark(movers[turn++ % movers.length]);
      if (view && !all) {
        view.updateMatrixWorld();
        frustum.setFromProjectionMatrix(seen.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse));
        people.children = movers.filter((root) => shadowInView(root.position, axis, frustum));
      } else people.children = movers;
      camera.position.copy(axis).multiplyScalar(depth / 2).add(pos);
      camera.lookAt(pos);
      camera.updateMatrixWorld();
      // Move in whole texels, or the edges crawl while the player walks.
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      up.setFromMatrixColumn(camera.matrixWorld, 1);
      at.copy(camera.position);
      const u = (2 * reach) / target.width,
        v = (2 * height) / target.height;
      camera.position
        .addScaledVector(right, Math.round(at.dot(right) / u) * u - at.dot(right))
        .addScaledVector(up, Math.round(at.dot(up) / v) * v - at.dot(up));
      const wide = all ? 8 : 1;
      Object.assign(camera, { left: -reach * wide, right: reach * wide, top: height * wide, bottom: -height * wide });
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      matrix.value.copy(bias).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
      state.value.x = 1;
      draw();
    },
  };
}
