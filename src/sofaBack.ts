import * as T from 'three';

const dimensions = new T.Vector3(3.44, 1.27, .77);
const radius = .31;
const eyeX = .46;
const eyeY = .18;
const eyeWidth = .105;
const eyeHeight = .145;
const smileHalfWidth = .145;
const smileBottom = -.135;
const smileCurve = 2.45;

export function makeBackGeometry(low: boolean) {
  const box = new T.BoxGeometry(dimensions.x, dimensions.y, dimensions.z, low ? 118 : 156, low ? 58 : 78, 8);
  const position = box.getAttribute('position');
  const normal = box.getAttribute('normal');
  const p = new T.Vector3();
  const inner = new T.Vector3();
  const n = new T.Vector3();
  const deformed = new T.Vector3();
  const along = new T.Vector3();
  const across = new T.Vector3();
  const tangent = new T.Vector3();
  const bitangent = new T.Vector3();
  const vertical = new T.Vector3(0, 1, 0);
  const horizontal = new T.Vector3(1, 0, 0);
  const innerExtent = dimensions.clone().multiplyScalar(.5).addScalar(-radius);
  const minimum = innerExtent.clone().negate();

  function shape(point: T.Vector3, result: T.Vector3) {
    const {x, y, z} = point;
    const seam = Math.exp(-Math.pow(x / .115, 2));
    const acrossBack = T.MathUtils.smoothstep(z, -.19, .29);
    const seamVisibility = T.MathUtils.smoothstep(y, .025, .32) + .42 * T.MathUtils.smoothstep(-y, .29, .55);
    const eye = Math.hypot((Math.abs(x) - eyeX) / eyeWidth, (y - eyeY) / eyeHeight);
    const curveX = Math.min(Math.abs(x), smileHalfWidth);
    const smile = Math.hypot(Math.abs(x) - curveX, y - smileBottom - smileCurve * curveX * curveX);
    const dent = .029 * (1 - T.MathUtils.smoothstep(eye, .53, 1.45));
    const groove = .013 * (1 - T.MathUtils.smoothstep(smile, .009, .041));
    const crease = .07 * seam * (seamVisibility * .92 + .08);
    const topNotch = .115 * seam * T.MathUtils.smoothstep(y, .23, .62);
    result.set(x, y - topNotch, z - acrossBack * (dent + groove + crease));
  }

  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    inner.copy(p).clamp(minimum, innerExtent);
    n.subVectors(p, inner).normalize();
    p.copy(inner).addScaledVector(n, radius);
    tangent.crossVectors(Math.abs(n.y) > .95 ? horizontal : vertical, n).normalize();
    bitangent.crossVectors(n, tangent);
    shape(p, deformed);
    shape(along.copy(p).addScaledVector(tangent, .001), along);
    shape(across.copy(p).addScaledVector(bitangent, .001), across);
    n.crossVectors(along.sub(deformed), across.sub(deformed)).normalize();
    position.setXYZ(i, deformed.x, deformed.y, deformed.z);
    normal.setXYZ(i, n.x, n.y, n.z);
  }

  return box;
}

export function paintBackFace(material: T.MeshPhysicalMaterial, gaze: T.Vector2, blink: {value: number}) {
  const applyUpholstery = material.onBeforeCompile;
  material.customProgramCacheKey = () => 'd102-inset-upholstery-face';
  material.onBeforeCompile = (shader, renderer) => {
    applyUpholstery.call(material, shader, renderer);
    shader.uniforms.faceGaze = {value: gaze};
    shader.uniforms.faceBlink = blink;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSofaBack;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSofaBack = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSofaBack;\nuniform vec2 faceGaze;\nuniform float faceBlink;')
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 face = vSofaBack.xy;
        float front = smoothstep(0.23, 0.3, vSofaBack.z);
        vec2 eyePosition = face - vec2(sign(face.x) * ${eyeX}, ${eyeY});
        vec2 eyeScale = vec2(${eyeWidth}, ${eyeHeight});
        float eye = length(eyePosition / eyeScale);
        float socket = (1.0 - smoothstep(0.74, 1.43, eye)) * front;
        vec2 openEye = eyePosition / (eyeScale * vec2(0.89, mix(0.9, 0.12, faceBlink)));
        float lid = length(openEye);
        float eyeInk = (1.0 - smoothstep(0.91, 1.0, lid)) * front;
        vec2 highlightAt = vec2(-0.027, 0.044) + faceGaze;
        float highlight = (1.0 - smoothstep(0.48, 1.0, length((eyePosition - highlightAt) / vec2(0.018, 0.022)))) * eyeInk;
        float curveX = clamp(face.x, -${smileHalfWidth}, ${smileHalfWidth});
        float smile = length(face - vec2(curveX, ${smileBottom} + ${smileCurve} * curveX * curveX));
        float mouth = (1.0 - smoothstep(0.013, 0.023, smile)) * front;
        clothVisibility = 1.0 - max(eyeInk, mouth);
        diffuseColor.rgb *= 1.0 - socket * 0.44;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.024, 0.014, 0.008), max(eyeInk, mouth * 0.94));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.69, 0.49, 0.31), highlight * 0.79);
      `);
  };
}
