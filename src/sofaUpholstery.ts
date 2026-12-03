import * as T from 'three';

const tileSize = 256;
const tau = Math.PI * 2;
const {floor, sin, cos, pow, hypot, exp} = Math;
const saturate = (value: number) => Math.min(1, Math.max(0, value));
const wrap = (value: number, period: number) => (value % period + period) % period;

function random(x: number, y: number, salt: number) {
  let bits = Math.imul(x + salt * 61, 374761393) + Math.imul(y - salt * 17, 668265263);
  bits = Math.imul(bits ^ (bits >>> 13), 1274126177);
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296;
}

function noise(u: number, v: number, width: number, height: number, salt: number) {
  const x = u * width;
  const y = v * height;
  const i = floor(x), j = floor(y);
  const a = x - i, b = y - j;
  const top = T.MathUtils.lerp(random(wrap(i,width),wrap(j,height),salt),random(wrap(i+1,width),wrap(j,height),salt),a*a*(3-2*a));
  const bottom = T.MathUtils.lerp(random(wrap(i,width),wrap(j+1,height),salt),random(wrap(i+1,width),wrap(j+1,height),salt),a*a*(3-2*a));
  return T.MathUtils.lerp(top,bottom,b*b*(3-2*b));
}

function woven(u: number, v: number, salt: number, twill: boolean) {
  const count = twill ? 16 : 12;
  const warp = u * count + (noise(u,v,10,8,salt)-.5)*.24;
  const weft = v * count + (noise(u,v,8,11,salt+2)-.5)*.24;
  const column = floor(warp), row = floor(weft);
  const crossing = twill ? wrap(column-row,4)<2 : wrap(column+row,2)===0;
  const threadA = pow(Math.max(0, sin(Math.PI * (warp-column))), .87);
  const threadB = pow(Math.max(0, sin(Math.PI * (weft-row))), .95);
  const along = crossing ? weft : warp;
  const across = crossing ? warp : weft;
  const upper = (crossing ? threadA : threadB) * (.78+.22*sin(Math.PI*(along-floor(along))));
  const lower = (crossing ? threadB : threadA) * .59;
  const threadTint = random(wrap(column,count),wrap(row,count),salt+3);
  const fibers = sin(tau * (across * 3 + .14 * along)) * .055 + .12 * (noise(u,v,85,81,salt+4)-.5);
  const relief = Math.max(upper,lower) + fibers;
  const color = .73 + relief*.31 + (threadTint-.5)*.09 + (noise(u,v,8,8,salt+7)-.5)*.14;
  return [color,relief];
}

function irregular(u: number, v: number, salt: number, leather: boolean) {
  const count = leather ? 18 : 13;
  const x = u*count, y = v*count;
  const column = floor(x), row = floor(y);
  let nearest = 5, next = 5, turn = 0, dx = 0, dy = 0;
  for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) {
    const cellX = wrap(column+i,count), cellY = wrap(row+j,count);
    const a = x-column-i-.5-(random(cellX,cellY,salt)-.5)*.77;
    const b = y-row-j-.5-(random(cellX,cellY,salt+1)-.5)*.77;
    const distance = a*a + b*b;
    if(distance<nearest){
      next=nearest;nearest=distance;dx=a;dy=b;turn=random(cellX,cellY,salt+2);
    }else if(distance<next){next=distance;}
  }
  const fine = noise(u,v,89,87,salt+5)-.5;
  const border = Math.sqrt(next)-Math.sqrt(nearest);
  if(leather){
    const pebble = T.MathUtils.smoothstep(border,.015,.29);
    const wrinkles = noise(u,v,30,27,salt+4)-.5;
    return [.92+.14*pebble + .10*wrinkles+.07*fine, .3+.56*pebble+.12*wrinkles+.08*fine];
  }
  const angle = tau*turn;
  const a = dx*cos(angle)+dy*sin(angle);
  const b = -dx*sin(angle)+dy*cos(angle);
  const distance = hypot(a*.84,b*1.12);
  const loop = exp(-pow((distance-.24)/.16,2)) * (.78+.22*sin(angle+4*b));
  const roll = exp(-nearest*4)*.31;
  const relief = loop*.68 + roll + fine*.15;
  return [.72+.29*relief+.10*(turn-.5)+.10*fine,relief];
}

function velvet(u: number, v: number) {
  const pile = noise(u,v,78,20,5)-.5;
  const direction = noise(u,v,19,6,17)-.5;
  const broad = noise(u,v,7,10,19)-.5;
  return [.93+pile*.15+direction*.22+broad*.26, .5+pile*.39+direction*.27];
}

const profiles = [
  {period:3.75, relief:.0072, sheen:.56, sheenRoughness:.84},
  {period:2.9, relief:.004, sheen:.95, sheenRoughness:.67},
  {period:3.55, relief:.0105, sheen:.46, sheenRoughness:.88},
  {period:3.2, relief:.0041, sheen:0, sheenRoughness:.7},
  {period:3.15, relief:.0065, sheen:.47, sheenRoughness:.82},
];

export function makeUpholstery(anisotropy: number) {
  const maps = profiles.map((_, index) => {
    const bytes = new Uint8Array(tileSize*tileSize*4);
    for(let y=0;y<tileSize;y++) for(let x=0;x<tileSize;x++){
      const u=(x+.5)/tileSize,v=(y+.5)/tileSize;
      const [color,height] = index===1 ? velvet(u,v)
        : index===2 || index===3 ? irregular(u,v,index*7,index===3)
        : woven(u,v,index*7,index===4);
      const offset=(y*tileSize+x)*4;
      bytes[offset]=Math.round(128*Math.min(1.95,color));
      bytes[offset+1]=Math.round(255*saturate(height));
      bytes[offset+2]=0;
      bytes[offset+3]=255;
    }
    const texture=new T.DataTexture(bytes,tileSize,tileSize);
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.magFilter=T.LinearFilter;
    texture.minFilter=T.LinearMipmapLinearFilter;
    texture.generateMipmaps=true;
    texture.anisotropy=anisotropy;
    texture.needsUpdate=true;
    return texture;
  });
  const map={value:maps[0]};
  const period={value:profiles[0].period};
  const relief={value:profiles[0].relief};

  function bind(material: T.MeshPhysicalMaterial) {
    material.customProgramCacheKey = () => 'd102-upholstery';
    material.onBeforeCompile = shader => {
      shader.uniforms.upholsteryMap=map;
      shader.uniforms.upholsteryPeriod=period;
      shader.uniforms.upholsteryRelief=relief;
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>', `#include <common>
          varying vec3 vUpholsteryPoint;
          varying vec3 vUpholsteryNormal;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vUpholsteryPoint = position;
          vUpholsteryNormal = normal;`);
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vUpholsteryPoint;
          varying vec3 vUpholsteryNormal;
          uniform sampler2D upholsteryMap;
          uniform float upholsteryPeriod;
          uniform float upholsteryRelief;

          vec3 upholsteryBump(vec3 eyePosition, vec3 baseNormal, vec2 slope, float direction) {
            vec3 dx = dFdx(eyePosition);
            vec3 dy = dFdy(eyePosition);
            vec3 tangentX = cross(dy, baseNormal);
            vec3 tangentY = cross(baseNormal, dx);
            float determinant = dot(dx, tangentX) * direction;
            vec3 gradient = sign(determinant) * (slope.x * tangentX + slope.y * tangentY);
            return normalize(max(abs(determinant), 0.0000001) * baseNormal - gradient);
          }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec3 fabricPoint = vUpholsteryPoint * upholsteryPeriod;
          vec3 weight = pow(abs(normalize(vUpholsteryNormal)), vec3(6.0));
          weight /= dot(weight, vec3(1.0));
          vec2 fabric = weight.x * texture2D(upholsteryMap, fabricPoint.zy).rg
                      + weight.y * texture2D(upholsteryMap, fabricPoint.xz).rg
                      + weight.z * texture2D(upholsteryMap, fabricPoint.xy).rg;
          diffuseColor.rgb *= fabric.r * (255.0 / 128.0);
          float clothVisibility = 1.0;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec2 fabricSlope = vec2(dFdx(fabric.g), dFdy(fabric.g));
          normal = upholsteryBump(-vViewPosition, normal, fabricSlope * upholsteryRelief * clothVisibility, faceDirection);`);
    };
  }

  return {
    bind,
    select(index: number, material: T.MeshPhysicalMaterial) {
      const profile=profiles[index];
      map.value=maps[index];
      period.value=profile.period;
      relief.value=profile.relief;
      material.sheen=profile.sheen;
      material.sheenRoughness=profile.sheenRoughness;
      material.sheenColor.copy(material.color).lerp(new T.Color('#efe0cc'),index===1?.14:.24);
    },
    dispose() {maps.forEach(texture=>texture.dispose());},
  };
}
