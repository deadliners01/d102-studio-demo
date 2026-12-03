import { useEffect, useRef } from 'react';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { swatches } from './content';

type Props = { material: number; reset: number; onReady: (available: boolean) => void; onAngle: (angle: number) => void };
const initial = -.32;

function createTexture(index:number, colorMap=false) {
  const size=128;
  const bytes=new Uint8Array(size*size*4);
  let seed=843;
  function noise(){seed=(Math.imul(seed,1664525)+1013904223)|0; return (seed>>>0)/4294967296;}
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const weave=18*Math.cos(Math.PI*x/2)*Math.cos(Math.PI*y/2);
    const loop=33*Math.sin(x*1.57+2*Math.cos(y*1.57))*Math.cos(y*1.57);
    const nap=9*Math.sin(x*.785+y*1.57);
    const pattern=index===2 ? loop : index===1 ? nap : index===3 ? 5*Math.sin(x*.39+Math.cos(y*.39)) : weave;
    const grain=pattern+(noise()-.5)*(index===3 ? 36 : 52);
    const value=Math.round(colorMap ? 221+grain*.57 : 150+grain);
    const i=(y*size+x)*4;
    bytes[i]=value;bytes[i+1]=value;bytes[i+2]=value;bytes[i+3]=255;
  }
  const texture=new T.DataTexture(bytes,size,size);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(index===2?2:3,index===2?2:3);
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

export default function Sofa(props:Props){
  const mount=useRef<HTMLDivElement>(null);
  const latest=useRef(props);
  latest.current=props;
  useEffect(()=>{
    const host=mount.current!;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const low=matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency || 8)<=4;
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{alpha:true,antialias:!low,powerPreference:'low-power'});
    if(!context){latest.current.onReady(false);return;}
    let renderer:T.WebGLRenderer;
    try{renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:!low});}
    catch{latest.current.onReady(false);return;}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,low?1.35:1.75));
    renderer.setClearColor(0,0);
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.08;
    renderer.shadowMap.enabled=!low;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    host.append(canvas);
    const scene=new T.Scene();
    const camera=new T.PerspectiveCamera(33,1,.1,80);
    const ambient=new T.HemisphereLight('#fff1dd','#49362b',1.64);
    scene.add(ambient);
    const key=new T.DirectionalLight('#fff2dd',3.05);
    key.position.set(-4,7,5); key.castShadow=!low;
    key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4});
    key.shadow.bias=-.00034;
    key.shadow.normalBias=.036;
    scene.add(key);
    const rim=new T.DirectionalLight('#e7c49c',1.58);
    rim.position.set(3,3,-4);scene.add(rim);
    const fill=new T.DirectionalLight('#ded9d1',.62);fill.position.set(5,2,4);scene.add(fill);
    const group=new T.Group();scene.add(group);
    const textures=swatches.map((_,i)=>createTexture(i));
    const colorMaps=swatches.map((_,i)=>createTexture(i,true));
    const cloth=new T.MeshPhysicalMaterial({color:'#b5926d',roughness:.92,map:colorMaps[0],bumpMap:textures[0],bumpScale:.043,sheen:0.65,sheenColor:new T.Color('#d7ba97'),sheenRoughness:.85});
    const trim=new T.MeshStandardMaterial({color:'#977658',roughness:.95});
    const wood=new T.MeshStandardMaterial({color:'#37251b',roughness:.64});
    const dark=new T.MeshPhysicalMaterial({color:'#1e1510',roughness:.25,clearcoat:1});
    const glint=new T.MeshBasicMaterial({color:'#fff4d9'});
    function block(w:number,h:number,d:number,r:number,x:number,y:number,z:number,mat:T.Material=cloth, parent=group){
      const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,low?3:5,r),mat);
      o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
    }
    function ball(w:number,h:number,d:number,x:number,y:number,z:number,mat:T.Material,parent=group){
      const mesh=new T.Mesh(new T.SphereGeometry(1,low?16:24,16),mat);
      mesh.scale.set(w,h,d);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
    }
    block(4.5,.51,1.94,.23,0,.42,0);
    block(4.26,.15,1.8,.07,0,.23,.015,trim);
    block(4.38,1.38,.54,.24,0,1.04,-.73).rotation.x=-.055;
    const face=new T.Group();group.add(face);
    const eyes:T.Mesh[]=[]; const highlights:T.Mesh[]=[];
    for(const side of [-1,1]){
      const arm=block(.76,1.16,1.93,.36,side*1.94,.75,.03);
      arm.rotation.z=-side*.065;
      block(1.59,.48,1.63,.222,side*.80,.746,.26).rotation.x=.023;
      const back=block(1.72,1.27,.77,.36,side*.862,1.3,-.48);
      back.rotation.x=-.125;back.rotation.y=side*.035;
      for(const depth of [-.65,.65]) block(.34,.235,.31,.095,side*1.66,.127,depth,wood);
      eyes.push(ball(.105,.157,.058,side*.46,1.51,-.015,dark,face));
      highlights.push(ball(.031,.039,.017,side*.46-.026,1.552,.039,glint,face));
    }
    const smile=new T.QuadraticBezierCurve3(new T.Vector3(-.121,1.24,-.012),new T.Vector3(0,1.106,.02),new T.Vector3(.121,1.24,-.012));
    face.add(new T.Mesh(new T.TubeGeometry(smile,20,.022,8,false),dark));
    const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
    const ctx=shadowCanvas.getContext('2d')!;
    const gradient=ctx.createRadialGradient(64,64,5,64,64,63);
    gradient.addColorStop(0,'rgba(8,5,3,.78)');gradient.addColorStop(.52,'rgba(8,5,3,.51)');gradient.addColorStop(1,'rgba(8,5,3,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
    const shadowTexture=new T.CanvasTexture(shadowCanvas);
    const shadow=new T.Mesh(new T.PlaneGeometry(6.7,3.8),new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;shadow.position.y=.006;scene.add(shadow);
    if(!low){
      const ground=new T.Mesh(new T.PlaneGeometry(18,18),new T.ShadowMaterial({opacity:.25}));
      ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
    }
    let angle=initial, velocity=0, pointer:number|null=null, lastX=0, distance=0, lastMove=0;
    let lookX=0,lookY=0,tap=0,reset=-1,material=-1,sentAngle=-1;
    let available=true, visible=true, frame=0,last=0,ready=false;
    const resize=()=>{
      const {clientWidth:w,clientHeight:h}=host;
      if(!w||!h)return;
      renderer.setSize(w,h,false);camera.aspect=w/h;
      camera.position.set(0,2.25,Math.max(7.7,9.05/camera.aspect));
      camera.lookAt(0,.98,0);camera.updateProjectionMatrix();
    };
    const observer=new ResizeObserver(resize);observer.observe(host);resize();
    const visibility=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;});visibility.observe(host);
    const onDown=(e:PointerEvent)=>{
      if(pointer!==null || e.button!==0)return;
      pointer=e.pointerId;lastX=e.clientX;distance=0;velocity=0;lastMove=performance.now();host.setPointerCapture(e.pointerId);
    };
    const onMove=(e:PointerEvent)=>{
      if(pointer!==e.pointerId)return;
      const dx=e.clientX-lastX;lastX=e.clientX;distance+=Math.abs(dx);
      const now=performance.now();angle+=dx*.011;
      velocity=T.MathUtils.clamp(dx*.011/Math.max(12,now-lastMove)*16.67,-.29,.29);lastMove=now;
    };
    const onUp=(e:PointerEvent)=>{
      if(pointer!==e.pointerId)return;
      pointer=null;
      if(e.type==='pointercancel'||performance.now()-lastMove>100)velocity=0;
      if(e.type==='pointerup'&&distance<5){tap=performance.now();velocity=0;}
    };
    const onLook=(e:PointerEvent)=>{
      if(e.pointerType!=='mouse')return;
      const rect=host.getBoundingClientRect();
      lookX=T.MathUtils.clamp((e.clientX-rect.left-rect.width/2)/rect.width,-1,1);
      lookY=T.MathUtils.clamp((e.clientY-rect.top-rect.height/2)/rect.height,-1,1);
    };
    const onKey=(e:KeyboardEvent)=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();angle+=(e.key==='ArrowRight'?1:-1)*.27;}
      if(e.key==='Enter'||e.key===' '){e.preventDefault();tap=performance.now();}
    };
    const onLost=(e:Event)=>{e.preventDefault();available=false;latest.current.onReady(false);};
    host.addEventListener('pointerdown',onDown);host.addEventListener('pointermove',onMove);
    host.addEventListener('pointerup',onUp);host.addEventListener('pointercancel',onUp);
    host.addEventListener('keydown',onKey);window.addEventListener('pointermove',onLook);
    canvas.addEventListener('webglcontextlost',onLost);
    function draw(now:number){
      if(!available)return;
      frame=requestAnimationFrame(draw);
      const d=Math.min(2,(now-last)/16.67 || 1);last=now;
      if(!visible)return;
      const current=latest.current;
      if(reset!==current.reset){reset=current.reset;angle=initial;velocity=0;}
      if(material!==current.material){
        material=current.material;
        const s=swatches[material];
        cloth.color.set(s.surface);cloth.roughness=s.roughness;cloth.map=colorMaps[material];cloth.bumpMap=textures[material];cloth.bumpScale=s.bump;
        cloth.sheen=material===3?.08:.59;cloth.needsUpdate=true;
        trim.color.set(s.surface).multiplyScalar(.69);
      }
      if(pointer===null&&!reduced.matches){angle+=velocity*d;velocity*=Math.pow(.914,d);}
      const idle=!reduced.matches&&pointer===null ? Math.sin(now*.0014)*.036 : 0;
      group.rotation.y=angle+idle;
      shadow.rotation.z=angle;
      const bounce=!reduced.matches&&tap ? Math.max(0,1-(now-tap)/480)*Math.sin((now-tap)*.013) : 0;
      group.scale.set(1+.018*bounce,1-.095*bounce,1+.018*bounce);
      const blink=!reduced.matches&&now%5200>5040 ? Math.sin((now%5200-5040)/160*Math.PI) : 0;
      face.scale.y=1-.075*blink;
      highlights.forEach((glint,i)=>{
        const eye=eyes[i];
        const horizontal=reduced.matches?0:lookX;
        const vertical=reduced.matches?0:lookY;
        eye.position.x=T.MathUtils.lerp(eye.position.x,(i===0?-.46:.46)+horizontal*.047,.13);
        eye.position.y=T.MathUtils.lerp(eye.position.y,1.51-vertical*.032,.13);
        glint.position.x=eye.position.x-.026+horizontal*.025;
        glint.position.y=eye.position.y+.042-vertical*.025;
      });
      const value=((Math.round((angle-initial)*180/Math.PI)%360)+360)%360;
      if(value!==sentAngle){sentAngle=value;current.onAngle(value);}
      renderer.render(scene,camera);
      if(!ready){ready=true;current.onReady(true);}
    }
    frame=requestAnimationFrame(draw);
    return ()=>{
      cancelAnimationFrame(frame);observer.disconnect();visibility.disconnect();
      host.removeEventListener('pointerdown',onDown);host.removeEventListener('pointermove',onMove);
      host.removeEventListener('pointerup',onUp);host.removeEventListener('pointercancel',onUp);
      host.removeEventListener('keydown',onKey);window.removeEventListener('pointermove',onLook);
      canvas.removeEventListener('webglcontextlost',onLost);canvas.remove();
      scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}});
      [...textures,...colorMaps].forEach(t=>t.dispose());shadowTexture.dispose();renderer.dispose();
    };
  },[]);
  return <div ref={mount} className="sofa-canvas" tabIndex={0} role="group" aria-label="Трёхмерный диван. Перетаскивайте или используйте клавиши со стрелками." />;
}
