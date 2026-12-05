modules["scene3d.js"]=(()=>{
// Orthographic instrument viewer for the meshes exported by blender/build.py.
// Local model bases, parent transforms and angles stay in Blender's native XYZ frame.
const {drawOverlay}=modules["overlays.js"];
const {opticalSurface, projectedColor, normalReflectance, drawScreenRule}=modules["optical-surfaces.js"];
const {photoUrl}=modules["catalog-photo.js"];
const {readMesh}=modules["mesh-source.js"];

let smoothRendering=false;
try{smoothRendering=localStorage.getItem('physlab-smooth')==='1';}catch{}
function usesSmoothRendering(){return smoothRendering;}
function setSmoothRendering(enabled){
  smoothRendering=Boolean(enabled);
  try{localStorage.setItem('physlab-smooth',smoothRendering?'1':'0');}catch{}
}

const CAMERA = unit([3, -8, 3.2]);
const RIGHT = unit([-CAMERA[1], CAMERA[0], 0]);
const UP = cross(CAMERA, RIGHT);
const LIGHT = unit([-.64,-.70,1.55]);
const FILL = unit([.78,-.15,.69]);
const LIGHT_RIGHT = unit([-LIGHT[1],LIGHT[0],0]);
const LIGHT_UP = cross(LIGHT,LIGHT_RIGHT);
const DEG = Math.PI / 180;
const INITIAL_AZ = Math.atan2(CAMERA[1], CAMERA[0]);
const INITIAL_EL = Math.asin(CAMERA[2]);
const SHADOW_SIZE = 384;
const GPU_SHADOW_SIZE = 1024;
const MIN_ZOOM = .55;
const MAX_ZOOM = 8;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// Moving-coil needles and tactile mechanical switches get real second-order damping during parameter changes.
const NEEDLE_NODES = new Set([
  'Ohm needle assembly','CapNeedle','WireNeedle','EmfVolt','EmfAmp','Galvanometer','TransformNeedle','IvVolt','IvAmp','needle'
]);
const SWITCH_NODES = new Set(['Ohm test selector','CapLever','Dial','Ohm zero control','SensorDial','RelayArmature']);

function dot(a,b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
function cross(a,b) { return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
function unit(a) { const d=Math.hypot(...a)||1;return a.map(n=>n/d); }
function coord(v) { return {x:v[0],y:v[1],z:v[2]}; }
function assign(o,v) { o.x=v[0];o.y=v[1];o.z=v[2]; }
function multiply(a,b,out=new Float32Array(16)) {
  for(let i=0;i<4;i++) for(let j=0;j<4;j++) out[i*4+j]=a[j]*b[i*4]+a[4+j]*b[4*i+1]+a[8+j]*b[4*i+2]+a[12+j]*b[4*i+3];
  return out;
}
function transform(m,x,y,z) { return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]]; }
function compose(n,out=new Float32Array(16)) {
  const {position:p,rotation:r,scale:s}=n;
  const cx=Math.cos(r.x),sx=Math.sin(r.x),cy=Math.cos(r.y),sy=Math.sin(r.y),cz=Math.cos(r.z),sz=Math.sin(r.z);
  out[0]=cz*cy*s.x;out[1]=sz*cy*s.x;out[2]=-sy*s.x;out[3]=0;
  out[4]=(cz*sy*sx-sz*cx)*s.y;out[5]=(sz*sy*sx+cz*cx)*s.y;out[6]=cy*sx*s.y;out[7]=0;
  out[8]=(cz*sy*cx+sz*sx)*s.z;out[9]=(sz*sy*cx-cz*sx)*s.z;out[10]=cy*cx*s.z;out[11]=0;
  out[12]=p.x;out[13]=p.y;out[14]=p.z;out[15]=1;
  return out;
}
function normals(m,out=new Float32Array(9)) {
  const x0=m[0],x1=m[1],x2=m[2], y0=m[4],y1=m[5],y2=m[6], z0=m[8],z1=m[9],z2=m[10];
  const a0=y1*z2-y2*z1, a1=y2*z0-y0*z2, a2=y0*z1-y1*z0;
  const b0=z1*x2-z2*x1, b1=z2*x0-z0*x2, b2=z0*x1-z1*x0;
  const c0=x1*y2-x2*y1, c1=x2*y0-x0*y2, c2=x0*y1-x1*y0;
  const sign=(x0*a0+x1*a1+x2*a2)<0?-1:1;
  out[0]=a0*sign;out[1]=a1*sign;out[2]=a2*sign;
  out[3]=b0*sign;out[4]=b1*sign;out[5]=b2*sign;
  out[6]=c0*sign;out[7]=c1*sign;out[8]=c2*sign;
  return out;
}
function bytes(base64) {
  if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(base64).buffer;
  const text=atob(base64),result=new Uint8Array(text.length);
  for(let j=0;j<text.length;j++) result[j]=text.charCodeAt(j);
  return result.buffer;
}
function unpack(g) {
  const packed=new Uint16Array(bytes(g.p)),normal=new Int8Array(bytes(g.n));
  const vertices=new Float32Array(packed.length*2);
  for(let i=0;i<packed.length;i++){
    const k=i%3,d=Math.floor(i/3)*6+k;
    vertices[d]=g.min[k]+packed[i]*g.size[k]/65535;
    vertices[d+3]=normal[i]/127;
  }
  return {center:g.min.map((v,i)=>v+g.size[i]/2),min:g.min,size:g.size,vertices,indices:g.wide?new Uint32Array(bytes(g.i)):new Uint16Array(bytes(g.i))};
}

// Classify physically self-luminous optical, incandescent, and indicator elements.
// thermal: true -> blackbody incandescent core (warm white-gold at high radiance); false -> pure spectral chroma.
function emissiveProfile(name) {
  if (name==='IvHotWire'||name==='SensorHotWire') return {gain:2.4, minLuma:.36, thermal:true, bloom:1.25};
  if (name==='IvFilament'||name==='SensorFilament') return {gain:1.65, minLuma:.42, thermal:true, bloom:0.95};
  if (name==='heater') return {gain:1.5, minLuma:.28, thermal:true, bloom:0.95};
  if (name==='incidentRay'||name==='reflectedRay'||name==='transmittedRay'||name==='exitRay') return {gain:0.95, minLuma:.14, thermal:false, bloom:1.05};
  if (name.startsWith('photonRay')) return {gain:0.95, minLuma:.16, thermal:false, bloom:0.95};
  if (name.startsWith('CapLED')||name==='RelayFlag') return {gain:1.05, minLuma:.44, thermal:false, bloom:0.85};
  if (name.startsWith('electron')) return {gain:1.15, minLuma:.25, thermal:false, bloom:0.95};
  if (name.startsWith('nucleus')) return {gain:0.65, minLuma:.52, thermal:false, bloom:0.45};
  return null;
}

function emissiveStrength(node, mat) {
  const prof = node.emissiveProfile;
  if (!prof) return 0;
  const luma = 0.2126 * mat[0] + 0.7152 * mat[1] + 0.0722 * mat[2];
  if (luma <= prof.minLuma) return 0;
  const norm = clamp((luma - prof.minLuma) / Math.max(0.15, 1 - prof.minLuma), 0, 1);
  const strength = prof.gain * Math.pow(norm, 0.72);
  return prof.thermal ? -strength : strength;
}

function loadModel(raw) {
  const nodes=Object.create(null);
  for(const spec of raw.nodes) {
    const profile = emissiveProfile(spec.name), surface = opticalSurface(spec.name);
    nodes[spec.name]={
      spec,position:coord(spec.pos),rotation:coord(spec.rot),scale:coord(spec.scl),
      visible:true,color:null,emissiveProfile:profile,surface,mutableAppearance:Boolean(profile || surface === 'screen')
    };
  }
  const order=[];
  const visit=n=>{if(n.ordered)return; if(n.spec.parent&&nodes[n.spec.parent])visit(nodes[n.spec.parent]); n.ordered=true;order.push(n);};
  Object.values(nodes).forEach(visit);
  const symbolic=order.filter(n=>n.spec.name==='beam'||/^(molecule|electron|photonRay)\d+$/.test(n.spec.name));
  const screenGraduations=order.filter(n=>n.spec.name.startsWith('Half millimeter graduation')).sort((a,b)=>a.spec.pos[0]-b.spec.pos[0]);
  const refractors=order.filter(n=>['Parallel glass slab','Semicircular glass'].includes(n.spec.name));
  const damped=order.filter(n=>NEEDLE_NODES.has(n.spec.name)||SWITCH_NODES.has(n.spec.name));
  const b=raw.bounds;
  const defaultCenter=[0,1,2].map(i=>(RIGHT[i]*(b[0][0]+b[0][1])+UP[i]*(b[1][0]+b[1][1])+CAMERA[i]*(b[2][0]+b[2][1]))/2);
  const model={nodes,order,symbolic,refractors,screenGraduations,damped,defaultCenter,geometry:raw.geometry.map(unpack),materials:raw.materials,bounds:raw.bounds,appearance:0,revision:0,batchRevision:0,minZ:Infinity};
  model.drawLists={solid:[],glass:[]};
  for(const node of order){
    node.parentNode=node.spec.parent?nodes[node.spec.parent]||null:null;
    node.renderParts=node.spec.parts.map(([index,material])=>({
      node,index,material,mat:null,display:null,emit:0,distance:0
    }));
  }
  poseModel(model,{},{},null);
  const extents=model.extents={
    low:[Infinity,Infinity,Infinity],high:[-Infinity,-Infinity,-Infinity],
    lightLow:[Infinity,Infinity,Infinity],lightHigh:[-Infinity,-Infinity,-Infinity]
  };
  for(const n of order){
    if(!n.spec.parts.length)continue;
    const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
    for(const [index] of n.spec.parts){
      const g=model.geometry[index];
      for(let a=0;a<3;a++){low[a]=Math.min(low[a],g.min[a]);high[a]=Math.max(high[a],g.min[a]+g.size[a]);}
    }
    n.bounds={center:low.map((v,i)=>(v+high[i])/2),half:low.map((v,i)=>(high[i]-v)/2)};
    n.castsShadow=n.spec.parts.some(([,material])=>model.materials[material][3]>=.65);
  }
  for(const node of order)for(const [index] of node.spec.parts){
    const g=model.geometry[index];
    for(let i=0;i<8;i++){
      const pt=transform(node.world,g.min[0]+(i&1)*g.size[0],g.min[1]+((i>>1)&1)*g.size[1],g.min[2]+((i>>2)&1)*g.size[2]);
      includeCorner(extents,pt);
    }
  }
  model.minZ=Number.isFinite(extents.low[2])?extents.low[2]:0;
  model.shadow=createShadowMap(extents);
  return model;
}

function poseModel(model,params,sample,pose,damping,dt,showSymbols=true) {
  for(const n of model.order){
    assign(n.position,n.spec.pos);assign(n.rotation,n.spec.rot);assign(n.scale,n.spec.scl);
    n.visible=true;n.color=null;
  }
  if(pose)pose(model.nodes,params,sample);
  if(!showSymbols)for(const node of model.symbolic)node.visible=false;
  let appearanceChanged=false;
  for(const node of model.refractors){
    const reflectance=normalReflectance(params.index??1.5);
    if(node.reflectance!==reflectance){node.reflectance=reflectance;appearanceChanged=true;}
  }

  // Optional physical second-order damping for moving-coil needles & mechanical levers when scrubbing interactively.
  let dampingActive = false;
  if (damping && damping.enabled) {
    const h = clamp(dt || 0.016, 0.001, 0.05);
    for (const n of model.damped) {
      const isNeedle = NEEDLE_NODES.has(n.spec.name);
      const axis = n.spec.name === 'Ohm test selector' || n.spec.name === 'CapLever' ? 'z' : 'y';
      const target = n.rotation[axis];
      let st = damping.state.get(n.spec.name);
      if (!st) {
        st = {value: target, velocity: 0};
        damping.state.set(n.spec.name, st);
      } else if (damping.instant) {
        st.value = target; st.velocity = 0;
      } else {
        // Underdamped moving-coil galvanometer (zeta=0.72, wn=26) vs critically damped rotary switch (zeta=1.0, wn=32)
        const wn = isNeedle ? 26 : 34;
        const zeta = isNeedle ? 0.72 : 1.0;
        const steps = 2;
        const sub = h / steps;
        for (let k = 0; k < steps; k++) {
          const disp = st.value - target;
          const acc = -wn * wn * disp - 2 * zeta * wn * st.velocity;
          st.velocity += acc * sub;
          st.value += st.velocity * sub;
        }
        if (Math.abs(st.value - target) < 0.00025 && Math.abs(st.velocity) < 0.002) {
          st.value = target; st.velocity = 0;
        } else {
          dampingActive = true;
        }
      }
      n.rotation[axis] = st.value;
    }
  }

  let changed=false;
  for(const n of model.order){
    const parent=n.parentNode,p=n.position,r=n.rotation,s=n.scale;
    const values=n.localValues??=new Float64Array(9).fill(NaN);
    const localChanged=values[0]!==p.x||values[1]!==p.y||values[2]!==p.z||values[3]!==r.x||values[4]!==r.y||values[5]!==r.z||values[6]!==s.x||values[7]!==s.y||values[8]!==s.z;
    const oldShown=n.shown,oldTint=n.tint;
    n.shown=n.visible&&(!parent||parent.shown);n.tint=n.color||(parent&&parent.tint)||null;
    if(oldTint!==n.tint){
      appearanceChanged=true;
      if(model.shadow&&!n.mutableAppearance){n.mutableAppearance=true;model.batchRevision++;}
    }
    if(localChanged||!n.world||n.parentVersion!==parent?.worldVersion){
      if(localChanged){
        values[0]=p.x;values[1]=p.y;values[2]=p.z;values[3]=r.x;values[4]=r.y;values[5]=r.z;values[6]=s.x;values[7]=s.y;values[8]=s.z;
        n.local=compose(n,n.local);
      }
      if(parent){
        if(!n.world||n.world===n.local)n.world=new Float32Array(16);
        multiply(parent.world,n.local,n.world);
      } else {
        n.world=n.local;
      }
      n.normal=normals(n.world,n.normal);n.worldVersion=(n.worldVersion||0)+1;n.parentVersion=parent?.worldVersion;
      changed=true;
      if(model.shadow&&!n.dynamic){n.dynamic=true;model.shadow.rebuild=true;model.batchRevision++;}
    }
    if(oldShown!==n.shown){
      changed=true;
      if(model.shadow&&!n.dynamic){n.dynamic=true;model.shadow.rebuild=true;model.batchRevision++;}
    }
  }
  if(appearanceChanged)model.appearance++;
  if(changed)model.revision++;
  return dampingActive;
}

function cameraFrame(model,w,h,settings,closeDistance=null) {
  const az=INITIAL_AZ+settings.azimuth*DEG,el=INITIAL_EL+settings.elevation*DEG;
  const eye=[Math.cos(az)*Math.cos(el), Math.sin(az)*Math.cos(el), Math.sin(el)];
  const right=[-Math.sin(az),Math.cos(az),0],up=cross(eye,right);
  const bounds=model.bounds;
  const center=settings.focus||model.defaultCenter;
  const cx=dot(center,right), cy=dot(center,up);
  const scale=settings.zoom*Math.min(w*.84/Math.max(.1,bounds[0][1]-bounds[0][0]),h*.83/Math.max(.1,bounds[1][1]-bounds[1][0]));
  const centerX=w*(.5+settings.panX),centerY=h*(.5+settings.panY);
  const p=world=>[centerX+(dot(world,right)-cx)*scale,centerY-(dot(world,up)-cy)*scale];
  const sx=2*scale/w,sy=2*scale/h, near=1/Math.max(16,model.shadow.span*3);
  const view=new Float32Array([
    right[0]*sx,up[0]*sy,-eye[0]*near,0,right[1]*sx,up[1]*sy,-eye[1]*near,0,right[2]*sx,up[2]*sy,-eye[2]*near,0,
    2*centerX/w-1-cx*sx,1-2*centerY/h-cy*sy,dot(center,eye)*near,1
  ]);
  const nearDepth=closeDistance==null?Infinity:dot(center,eye)+closeDistance;
  if(closeDistance!=null)view[14]+=closeDistance*near-1;
  return {p,scale,view,eye,nearDepth,zoom:settings.zoom,key:[w,h,az,el,scale,centerX,centerY,...center].join(',')};
}

// Exact world and light-space extrema suffice for static batching and shadow fitting.
function includeCorner(extents,p){
  const {low,high,lightLow,lightHigh}=extents;
  const x=p[0]-p[2]*LIGHT[0]/LIGHT[2],y=p[1]-p[2]*LIGHT[1]/LIGHT[2];
  for(let axis=0;axis<3;axis++){
    const v=axis===0?LIGHT_RIGHT:axis===1?LIGHT_UP:LIGHT;
    const corner=dot(p,v),floor=x*v[0]+y*v[1];
    low[axis]=Math.min(low[axis],p[axis]);high[axis]=Math.max(high[axis],p[axis]);
    lightLow[axis]=Math.min(lightLow[axis],corner,floor);
    lightHigh[axis]=Math.max(lightHigh[axis],corner,floor);
  }
}
function createShadowMap({lightLow:minimum,lightHigh:maximum}){
  const span=Math.max(maximum[0]-minimum[0],maximum[1]-minimum[1],.8)*1.18+.42;
  const range=maximum[2]-minimum[2]+1.8;
  const offsets=[.5-(minimum[0]+maximum[0])/(2*span),.5-(minimum[1]+maximum[1])/(2*span),(.85-minimum[2])/range];
  const matrix=new Float32Array([
    LIGHT_RIGHT[0]/span,LIGHT_UP[0]/span,LIGHT[0]/range,0,LIGHT_RIGHT[1]/span,LIGHT_UP[1]/span,LIGHT[1]/range,0,
    LIGHT_RIGHT[2]/span,LIGHT_UP[2]/span,LIGHT[2]/range,0,...offsets,1
  ]);
  // Clip-space light projection for GPU shadow FBO: maps [0,1]^3 -> [-1,1]^3 (with depth inverted so closer to light has smaller z).
  const gpuClip=new Float32Array([
    2*LIGHT_RIGHT[0]/span, 2*LIGHT_UP[0]/span, -2*LIGHT[0]/range, 0,
    2*LIGHT_RIGHT[1]/span, 2*LIGHT_UP[1]/span, -2*LIGHT[1]/range, 0,
    2*LIGHT_RIGHT[2]/span, 2*LIGHT_UP[2]/span, -2*LIGHT[2]/range, 0,
    2*offsets[0]-1,        2*offsets[1]-1,     1-2*offsets[2],    1
  ]);
  function ground(u,v){
    const ax=(u-offsets[0])*span,ay=(v-offsets[1])*span;
    const det=LIGHT_RIGHT[0]*LIGHT_UP[1]-LIGHT_RIGHT[1]*LIGHT_UP[0];
    return [(ax*LIGHT_UP[1]-LIGHT_RIGHT[1]*ay)/det,(LIGHT_RIGHT[0]*ay-ax*LIGHT_UP[0])/det,0];
  }
  return {span,range,matrix,gpuClip,ground,depthOffset:offsets[2],revision:-1,rebuild:true};
}

// Only the CPU rasterizer reads this depth grid and canvas. WebGL has its own depth target.
function prepareSoftwareShadow(map){
  const size=SHADOW_SIZE,count=size*size;
  const floorA=map.ground(0,0),floorB=map.ground(1,0),floorC=map.ground(0,1);
  const zAt=p=>65535*(dot(LIGHT,p)/map.range+map.depthOffset);
  const z0=zAt(floorA),sx=(zAt(floorB)-z0)/size,sy=(zAt(floorC)-z0)/size;
  const floorDepth=new Uint16Array(count);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)floorDepth[y*size+x]=clamp(Math.round(z0+(x+.5)*sx+(y+.5)*sy),0,65535);
  const mask=document.createElement('canvas');mask.width=size;mask.height=size;
  const ctx=context2D(mask);
  Object.assign(map,{size,base:new Uint16Array(count),depth:new Uint16Array(count),tiles:new Uint32Array((size>>4)**2),
    pixels:new Uint8Array(count*4),floorDepth,mask,ctx,image:ctx?.createImageData(size,size)});
}

// A box enclosing a moving node and its projection onto the ground can prove
// that every corner still fits. Keep the exact corner test near the boundary.
function fitsShadowBox(node,shadow){
  if(node.fitMatrix===shadow.matrix&&node.fitVersion===node.worldVersion)return true;
  const m=node.world,c=node.bounds.center,h=node.bounds.half,v=shadow.matrix;
  const x=m[0]*c[0]+m[4]*c[1]+m[8]*c[2]+m[12];
  const y=m[1]*c[0]+m[5]*c[1]+m[9]*c[2]+m[13];
  const z=m[2]*c[0]+m[6]*c[1]+m[10]*c[2]+m[14];
  const hx=Math.abs(m[0])*h[0]+Math.abs(m[4])*h[1]+Math.abs(m[8])*h[2];
  const hy=Math.abs(m[1])*h[0]+Math.abs(m[5])*h[1]+Math.abs(m[9])*h[2];
  const hz=Math.abs(m[2])*h[0]+Math.abs(m[6])*h[1]+Math.abs(m[10])*h[2];
  for(let i=0;i<3;i++){
    const a=v[i],b=v[i+4],center=a*x+b*y+v[i+12],extent=Math.abs(a)*hx+Math.abs(b)*hy;
    const margin=(i===2?.01:.02)+1e-9;
    for(let floor=0;floor<=1;floor++){
      const k=floor?-(a*LIGHT[0]+b*LIGHT[1])/LIGHT[2]:v[i+8];
      const mid=center+k*z,radius=extent+Math.abs(k)*hz;
      if(mid-radius<margin||mid+radius>1-margin)return false;
    }
  }
  node.fitMatrix=shadow.matrix;node.fitVersion=node.worldVersion;
  return true;
}

function ensureShadowFit(model){
  if(model.shadowFitRev===model.revision)return;
  model.shadowFitRev=model.revision;
  if(!model.order.some(node=>node.dynamic&&node.shown&&node.bounds&&!fitsShadowBox(node,model.shadow)))return;
  const m=model.shadow.matrix;
  let exceeded=false;
  const ext=model.extents;
  const extra={low:ext.low.slice(),high:ext.high.slice(),lightLow:ext.lightLow.slice(),lightHigh:ext.lightHigh.slice()};
  for(const node of model.order){
    if(!node.shown||!node.dynamic||!node.spec.parts.length)continue;
    for(const [index] of node.spec.parts){
      const g=model.geometry[index];
      for(let i=0;i<8;i++){
        const pt=transform(node.world,g.min[0]+(i&1)*g.size[0],g.min[1]+((i>>1)&1)*g.size[1],g.min[2]+((i>>2)&1)*g.size[2]);
        const hit=[pt[0]-pt[2]*LIGHT[0]/LIGHT[2],pt[1]-pt[2]*LIGHT[1]/LIGHT[2],0];
        for(const p of [pt,hit]){
          const u=m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12];
          const v=m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13];
          const d=m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14];
          if(u<0.02||u>0.98||v<0.02||v>0.98||d<0.01||d>0.99){exceeded=true;}
        }
        includeCorner(extra,pt);
      }
    }
  }
  if(exceeded){
    model.extents=extra;
    model.shadow=createShadowMap(extra);
  }
}

function markShadows(model,shadow,node,buffer){
  const m=multiply(shadow.matrix,node.world),size=shadow.size;
  for(const [index,material] of node.spec.parts){
    if(model.materials[material][3]<.65)continue;
    const g=model.geometry[index],v=g.vertices,ix=g.indices;
    const p=g.lightPoints??=new Float32Array(v.length/2);
    for(let i=0,k=0;i<v.length;i+=6,k+=3){
      const x=v[i],y=v[i+1],z=v[i+2];
      p[k]=(m[0]*x+m[4]*y+m[8]*z+m[12])*size;p[k+1]=(m[1]*x+m[5]*y+m[9]*z+m[13])*size;
      p[k+2]=(m[2]*x+m[6]*y+m[10]*z+m[14])*65535;
    }
    for(let i=0;i<ix.length;i+=3){
      const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;
      const ax=p[a],ay=p[a+1],bx=p[b],by=p[b+1],cx=p[c],cy=p[c+1];
      const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(area<.00001)continue;
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(size-1,Math.floor(Math.max(ax,bx,cx)-.5));
      const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(size-1,Math.floor(Math.max(ay,by,cy)-.5));
      const dxA=(by-cy)/area,dyA=(cx-bx)/area,dxB=(cy-ay)/area,dyB=(ax-cx)/area;
      for(let y=y0;y<=y1;y++){
        let wa=dxA*(x0+.5-cx)+dyA*(y+.5-cy),wb=dxB*(x0+.5-cx)+dyB*(y+.5-cy);
        for(let x=x0;x<=x1;x++,wa+=dxA,wb+=dxB){
          const wc=1-wa-wb;
          if(wa<0||wb<0||wc<0)continue;
          const at=y*size+x,z=wa*p[a+2]+wb*p[b+2]+wc*p[c+2];
          if(z>buffer[at])buffer[at]=Math.min(65535,z);
        }
      }
    }
  }
}

function updateShadows(model){
  const map=model.shadow;
  if(!map.depth)prepareSoftwareShadow(map);
  if(map.revision===model.revision&&!map.rebuild)return;
  if(map.rebuild){
    map.base.fill(0);
    for(const n of model.order)if(n.shown&&!n.dynamic)markShadows(model,map,n,map.base);
    map.rebuild=false;
  }
  map.depth.set(map.base);
  for(const n of model.order)if(n.shown&&n.dynamic)markShadows(model,map,n,map.depth);
  const mask=map.image?.data;
  for(let i=0,j=0;i<map.depth.length;i++,j+=4){
    const d=map.depth[i];
    if(map.pixels[j]===(d>>8)&&map.pixels[j+1]===(d&255))continue;
    map.pixels[j]=d>>8;map.pixels[j+1]=d&255;
    const row=Math.floor(i/map.size),col=i-row*map.size;
    map.tiles[(row>>4)*(map.size>>4)+(col>>4)]=model.revision;
    if(!mask)continue;
    const height=(d-map.floorDepth[i])*map.range/65535;
    mask[j]=44;mask[j+1]=54;mask[j+2]=47;
    mask[j+3]=height>.001?(height<.13?91:57):0;
  }
  if(mask)map.ctx.putImageData(map.image,0,0);
  map.revision=model.revision;
}

function orderedParts(model,eye,nodes=model.order,darkroom=false){
  const {solid,glass}=model.drawLists;
  solid.length=0;glass.length=0;
  const ex=eye[0],ey=eye[1],ez=eye[2];
  for(const node of nodes)if(node.shown)for(const surface of node.renderParts){
    const {index,material}=surface;
    const mat=color(model.materials[material],node.tint);
    surface.mat=mat;
    surface.emit=emissiveStrength(node,mat);
    surface.display=node.surface?projectedColor(node.surface,mat,darkroom):null;
    if(mat[3]>.99)solid.push(surface);
    else {
      const m=node.world,c=model.geometry[index].center;
      const wx=m[0]*c[0]+m[4]*c[1]+m[8]*c[2]+m[12];
      const wy=m[1]*c[0]+m[5]*c[1]+m[9]*c[2]+m[13];
      const wz=m[2]*c[0]+m[6]*c[1]+m[10]*c[2]+m[14];
      surface.distance=wx*ex+wy*ey+wz*ez;
      glass.push(surface);
    }
  }
  if(glass.length>1)glass.sort((a,b)=>a.distance-b.distance);
  return model.drawLists;
}
const hexColorCache=new Map();
function color(mat,tint) {
  if(!tint)return mat;
  if(typeof tint!=='string')return mat;
  if(!hexColorCache.has(tint)){
    if(hexColorCache.size>512)hexColorCache.clear();
    const match=tint.match(/^#([0-9a-f]{6})$/i);
    hexColorCache.set(tint,match?[1,3,5].map(i=>parseInt(tint.slice(i,i+2),16)/255):mat.slice(0,3));
  }
  return [...hexColorCache.get(tint),...mat.slice(3)];
}

// High-contrast photographic studio softbox HDRI prefiltered for 4 roughness levels.
// Engineered with warm key softbox, cool overhead strip, crisp metallic edge rim, and negative fill cards.
let environment;
function studioEnvironment(){
  if(environment)return environment;
  const width=256,height=128,levels=4,pixels=new Uint8Array(width*height*levels*4);
  const cards=[
    {dir:[-.68,-.66,.58],width:.24,height:1.35,power:[3.45,3.22,2.85]},  // Warm key softbox
    {dir:[.18,-.28,.96], width:.92,height:.32, power:[1.95,2.08,2.28]},  // Cool overhead skylight strip
    {dir:[.92,.14,.34],  width:.095,height:1.42,power:[2.95,3.15,3.35]}, // Crisp metallic rim strip
    {dir:[-.18,.88,.46], width:.70,height:.48, power:[.82,.90,.98]},     // Soft back separation fill
    {dir:[-.85,.35,.22], width:.12,height:.95, power:[1.45,1.52,1.60]}   // Secondary edge glint
  ];
  for(const c of cards){c.z=unit(c.dir);c.x=unit(cross([0,0,1],c.z));c.y=cross(c.z,c.x);}
  // Lighting direction and card projection are independent of material roughness.
  const directions=Array.from({length:width},(_,x)=>{
    const lon=((x+.5)/width-.5)*Math.PI*2;
    return [Math.cos(lon),Math.sin(lon)];
  });
  const layers=Array.from({length:levels},(_,i)=>{
    const rough=i/(levels-1);
    return {rough,soft:.028+.54*rough,falloff:1+rough*.65};
  });
  const edges=new Float64Array(cards.length);
  for(let y=0;y<height;y++){
    const lat=((y+.5)/height-.5)*Math.PI,radial=Math.cos(lat),z=Math.sin(lat);
    // A pale studio sweep below the horizon: vertical metal faces mirror a bright floor, not a void.
    const ground=.24+.18*Math.min(1,Math.max(0,-z));
    const rowLight=layers.map(({rough})=>{
      const horizon=.5+.5*Math.tanh((z-.08)/(.06+.42*rough));
      const fill=1-.24*Math.exp(-Math.pow((z+.04)/.16,2))*(1-rough*.65);
      return [.38,.41,.43].map(c=>(ground+c*horizon)*fill);
    });
    for(let x=0;x<width;x++){
      const ray=[radial*directions[x][0],radial*directions[x][1],z];
      for(let c=0;c<cards.length;c++){
        const card=cards[c],facing=dot(ray,card.z);
        edges[c]=facing<.15?Infinity:Math.max(Math.abs(dot(ray,card.x)/facing)-card.width,Math.abs(dot(ray,card.y)/facing)-card.height);
      }
      // A vertical black studio flag deepens the edge reflection of machined shafts.
      const flag=Math.max(0,1-Math.abs(ray[0]*.80+ray[1]*.60)/.27)
        * Math.max(0,Math.min(1,(.82-Math.abs(z-.02))*2.7));
      for(let level=0;level<levels;level++){
        const {rough,soft,falloff}=layers[level];
        let [red,green,blue]=rowLight[level];
        for(let c=0;c<cards.length;c++){
          const edge=clamp(.5-edges[c]/soft,0,1);
          if(!edge)continue;
          const power=edge*edge*(3-2*edge)/falloff,color=cards[c].power;
          red+=power*color[0];green+=power*color[1];blue+=power*color[2];
        }
        const negativeFill=1-.47*flag*(1-.7*rough);
        red*=negativeFill;green*=negativeFill;blue*=negativeFill;
        const i=((level*height+y)*width+x)*4;
        pixels[i]=Math.round(255*Math.min(1,red/4.2));
        pixels[i+1]=Math.round(255*Math.min(1,green/4.2));
        pixels[i+2]=Math.round(255*Math.min(1,blue/4.2));
        pixels[i+3]=255;
      }
    }
  }
  environment={width,height,levels,pixels};return environment;
}

// --- WebGL Shaders ---

// 1. GPU Shadow Depth Pass (24-bit depth packed into RGBA)
const shadowVertSource=`
attribute vec3 aPosition;
uniform mat4 uWorld, uLightClip;
varying float vDepth;
void main(){
  vec4 clip = uLightClip * (uWorld * vec4(aPosition, 1.0));
  vDepth = 0.5 - 0.5 * clip.z;
  gl_Position = clip;
}`;
const shadowFragSource=`
precision highp float;
varying float vDepth;
void main(){
  float d = clamp(vDepth, 0.0, 0.999999);
  vec3 enc = fract(vec3(1.0, 255.0, 65025.0) * d);
  enc.xy -= enc.yz / 255.0;
  gl_FragColor = vec4(enc, 1.0);
}`;

// 2. Main Cook-Torrance GGX PBR + Optical Glass + Emissive + 16-tap Vogel PCF Soft Shadows
const vertexSource=`
attribute vec3 aPosition, aNormal;
uniform mat4 uWorld, uCamera, uLightFrame;
uniform mat3 uNormal;
varying vec3 vNormal, vLight, vWorldPos;
void main(){
  vec4 world=uWorld*vec4(aPosition,1.);
  vWorldPos=world.xyz;
  vNormal=uNormal*aNormal;
  vLight=(uLightFrame*world).xyz;
  gl_Position=uCamera*world;
}`;
const fragmentSource=`
precision highp float;
varying vec3 vNormal,vLight,vWorldPos;
uniform vec4 uColor;
uniform vec3 uEye;
uniform vec4 uFinish;
uniform sampler2D uStudio,uDepth;
uniform float uShadowBias,uTexel,uEmissive,uDarkroom,uMinZ,uSmooth,uPx;

const float PI = 3.14159265;

vec3 room(vec3 reflection,float rough){
  vec2 uv=vec2(atan(reflection.y,reflection.x)/6.2831853+.5,asin(clamp(reflection.z,-1.,1.))/3.14159265+.5);
  uv.y=clamp(uv.y,.00391,.99609);
  float level=rough*3.;
  vec3 lo=texture2D(uStudio,vec2(uv.x,(floor(level)+uv.y)/4.)).rgb;
  vec3 hi=texture2D(uStudio,vec2(uv.x,(min(3.,floor(level)+1.)+uv.y)/4.)).rgb;
  return 4.2*mix(lo,hi,fract(level));
}
float unpackDepth(vec3 rgb){
  return dot(rgb, vec3(1.0, 1.0/255.0, 1.0/65025.0));
}
float ign(vec2 p){
  return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715))));
}
float visibility(float nl){
  if(any(lessThan(vLight.xy,vec2(0.002)))||any(greaterThan(vLight.xy,vec2(0.998))))return 1.;
  float bias=uShadowBias*(.55+2.1*(1.-nl));
  float spread=uTexel*2.45;
  float occ=0.0;
  if(uSmooth>0.5){
    vec2 delta=vec2(0.68*uTexel);
    float left=unpackDepth(texture2D(uDepth,vLight.xy-delta).rgb);
    float right=unpackDepth(texture2D(uDepth,vLight.xy+delta).rgb);
    return 1.0-.29*(step(vLight.z+bias,left)+step(vLight.z+bias,right));
  }
  // 12-tap IGN-rotated Vogel spiral Poisson disk: zero shadow banding rings at zero extra tap cost
  float rot=ign(gl_FragCoord.xy)*6.2831853;
  for(int i=0;i<12;i++){
    float fi=float(i);
    float r=sqrt((fi+0.5)/12.0);
    float theta=fi*2.3999632+rot;
    vec2 ofs=vec2(cos(theta),sin(theta))*r*spread;
    float d=unpackDepth(texture2D(uDepth,vLight.xy+ofs).rgb);
    occ+=step(vLight.z+bias,d);
  }
  return 1.0 - 0.80*(occ/12.0);
}
float D_GGX(float NoH,float a){
  float a2=a*a;
  float d=(NoH*a2-NoH)*NoH+1.0;
  return a2/(PI*d*d+1e-5);
}
float G_Schlick(float NoV,float NoL,float r){
  float k=(r+1.0)*(r+1.0)/8.0;
  float gv=NoV/(NoV*(1.0-k)+k+1e-5);
  float gl=NoL/(NoL*(1.0-k)+k+1e-5);
  return gv*gl;
}
vec3 F_SchlickRough(float cosTheta,vec3 F0,float rough){
  return F0+(max(vec3(1.0-rough),F0)-F0)*pow(clamp(1.0-cosTheta,0.0,1.0),5.0);
}
// Khronos PBR Neutral: keeps laser, fringe and filament hues while rolling off highlights.
vec3 tonemap(vec3 c){
  c*=1.58;
  float x=min(c.r,min(c.g,c.b));
  float offset=x<0.08?x-6.25*x*x:0.04;
  c-=offset;
  float peak=max(c.r,max(c.g,c.b));
  if(peak>0.76){
    float d=0.24;
    float np=1.0-d*d/(peak+d-0.76);
    c*=np/peak;
    float g=1.0-1.0/(0.15*(peak-np)+1.0);
    c=mix(c,vec3(np),g);
  }
  return pow(clamp(c,0.0,1.0),vec3(1./2.2));
}
float hash3(vec3 p){
  p=fract(p*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yxz+33.33);
  return fract((p.x+p.y)*p.z);
}
float vnoise(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
void main(){
  if(uFinish.z>0.5){gl_FragColor=uColor;return;}
  vec3 N=normalize(vNormal);
  if(!gl_FrontFacing)N=-N;
  vec3 V=normalize(uEye);
  vec3 L=normalize(vec3(-.64,-.70,1.55));
  vec3 F=normalize(vec3(.78,-.15,.69));
  vec3 H=normalize(V+L);
  float NoV=clamp(dot(N,V),0.001,1.0);
  float NoL=max(dot(N,L),0.0);
  float NoH=max(dot(N,H),0.0);
  float VoH=max(dot(V,H),0.0);

  // Physically separate conductors from dielectrics. Intermediate exported values
  // describe lacquered, anodised or enamelled parts: a coloured base under a clear coat.
  float metalIn=uFinish.x, roughIn=clamp(uFinish.y,.045,1.0);
  float metal=smoothstep(.40,.62,metalIn);
  float coat=(1.0-metal)*max(.42*smoothstep(.12,.36,metalIn)*(1.0-smoothstep(.40,.66,roughIn)),
                             .55*(1.0-smoothstep(.16,.34,roughIn)));
  if(uColor.a<.99)coat=0.0;
  float rough=roughIn;
  vec3 base=pow(uColor.rgb,vec3(2.2));

  float brushed=metal*smoothstep(.12,.27,rough)*(1.-smoothstep(.48,.7,rough))*(1.-smoothstep(.84,.97,abs(N.z)));
  vec3 T=normalize(vec3(0.,0.,1.)-N*dot(vec3(0.,0.,1.),N)+vec3(1e-4,0.,0.));
  vec3 B=cross(N,T);

  // Procedural micro-surface: brushing on machined metal, fine grain on paint and moulding.
  // Each octave fades out once a pixel covers its period, so distant views stay clean.
  if(uSmooth<0.5){
    vec3 P=vWorldPos;
    float fadeA=1.0-smoothstep(.3,.95,uPx*160.0);
    float fadeB=1.0-smoothstep(.3,.95,uPx*900.0);
    float n;
    if(brushed>.01){
      float u=dot(P,B),v=dot(P,T);
      n=.62*vnoise(vec3(u*160.0,v*5.0,0.0))+.38*vnoise(vec3(u*900.0,v*24.0,3.7));
      n=(n-.5)*(.62*fadeA+.38*fadeB);
      rough=clamp(rough*(1.0+.55*n),.045,1.0);
      base*=1.0+.10*n;
    }else{
      n=.55*vnoise(P*160.0)+.45*vnoise(P*900.0+1.3);
      n=(n-.5)*(.55*fadeA+.45*fadeB);
      rough=clamp(rough+.07*n,.045,1.0);
      base*=1.0+(metal>.5?.05:.035)*n;
    }
    // Distance-aware specular roughness anti-aliasing prevents shimmering on fine knurls & wires
    rough=clamp(max(rough,smoothstep(0.0025,0.015,uPx)*0.11),.045,1.0);
  }
  float a=rough*rough;
  vec3 F0=mix(vec3(0.04),min(base*1.32+0.05,vec3(1.0)),metal);
  float vis=visibility(NoL);
  float benchH=max(0.0,vWorldPos.z-uMinZ);
  float contactAO=mix(0.80,1.0,smoothstep(0.0,0.30,benchH));
  float envScale=mix(1.0,0.34,uDarkroom);
  float diffScale=mix(1.0,0.38,uDarkroom);

  float D=D_GGX(NoH,max(a,0.008));
  if(brushed>.01){
    float aspect=sqrt(1.-.62*brushed);
    float at=max(.018,a/aspect),ab=max(.012,a*aspect);
    vec2 slope=vec2(dot(T,H)/at,dot(B,H)/ab);
    float denom=dot(slope,slope)+NoH*NoH;
    D=1./(PI*at*ab*denom*denom+1e-5);
  }
  float G=G_Schlick(NoV,max(NoL,0.001),rough);
  vec3 Fk=F0+(1.0-F0)*pow(1.0-VoH,5.0);
  vec3 keyCol=vec3(1.22,1.17,1.10)*mix(1.0,0.75,uDarkroom);
  vec3 specKey=(D*G*Fk)/(4.0*NoV*max(NoL,0.001)+0.001)*NoL*vis*keyCol;

  vec3 skyCol=mix(vec3(.56,.58,.60),vec3(.18,.21,.21),uDarkroom);
  vec3 gndCol=mix(vec3(.24,.235,.228),vec3(.08,.09,.09),uDarkroom);
  vec3 tableBounce=max(0.0,-N.z)*vec3(.22,.208,.190)*contactAO*mix(1.0,0.16,uDarkroom);
  vec3 ambient=mix(gndCol,skyCol,N.z*.5+.5)*contactAO+tableBounce;
  vec3 kD=(1.0-Fk)*(1.0-metal);
  vec3 diffuse=kD*base*(ambient+vis*NoL*vec3(1.27,1.21,1.12)*diffScale+max(0.,dot(N,F))*vec3(.22,.24,.26)*diffScale);

  vec3 reflected=room(reflect(-V,N),rough)*envScale;
  vec3 Fibl=F_SchlickRough(NoV,F0,rough);
  float specAO=mix(contactAO,1.0,.35);
  vec3 ibl=Fibl*reflected*(.76+.24*vis)*specAO;
  float rim=pow(1.0-NoV,3.4)*max(0.0,N.z*0.5+0.6)*(0.05+0.12*metal)*mix(1.0,1.6,uDarkroom);
  ibl+=vec3(0.90,0.94,0.96)*rim;

  // Satin sheen on rubber, insulation and moulded grips.
  float sheenW=(1.0-metal)*smoothstep(.62,.82,roughIn);
  vec3 sheen=sheenW*pow(1.0-NoV,4.0)*mix(base,vec3(1.0),.55)*skyCol*.55*specAO;

  vec3 radiance=diffuse+specKey+ibl+sheen;

  // Clear coat over enamel, anodised alloy and lacquered dials.
  if(coat>.001){
    float ac=.012;
    float Dc=D_GGX(NoH,ac);
    float Gc=G_Schlick(NoV,max(NoL,0.001),.11);
    float Fh=.04+.96*pow(1.0-VoH,5.0);
    float Fv=.04+.96*pow(1.0-NoV,5.0);
    vec3 coatSpec=Dc*Gc*Fh/(4.0*NoV*max(NoL,0.001)+0.001)*NoL*vis*keyCol;
    vec3 coatEnv=room(reflect(-V,N),.09)*envScale*Fv*specAO*.85;
    radiance=radiance*(1.0-coat*Fv)+coat*(coatSpec*.9+coatEnv);
  }

  if(uEmissive>0.001){
    float cBoost=uEmissive*mix(1.0,1.25,uDarkroom);
    vec3 pureBase=pow(uColor.rgb,vec3(2.45));
    radiance = radiance*0.12 + pureBase*(1.08 + cBoost*0.68);
  } else if(uEmissive<-0.001){
    float tBoost=-uEmissive*mix(1.0,1.38,uDarkroom);
    radiance = radiance*0.24 + base*(1.30 + tBoost*1.55) + vec3(1.0,0.93,0.78)*max(0.0,tBoost-0.85)*0.52;
  }

  float alpha=uColor.a;
  if(alpha<.99){
    float fres=uFinish.w+(1.0-uFinish.w)*pow(1.0-NoV,5.0);
    vec3 glassRefl=room(reflect(-V,N),max(0.03,rough*0.4))*mix(1.2,0.72,uDarkroom);
    float glint=pow(NoH,mix(320.0,60.0,rough))*vis*1.65;
    // Thicker optical glass absorbs along grazing paths, darkening and tinting its edges.
    float edge=pow(1.0-NoV,2.2);
    float tint=alpha*.22*(1.0-fres)+edge*.10*alpha*4.0;
    tint=min(tint,.55);
    alpha=fres+tint;
    radiance=(base*tint*mix(.66,.31,uDarkroom)+glassRefl*fres)/alpha;
    radiance+=vec3(1.,.98,.95)*glint*fres;
  }
  gl_FragColor=vec4(tonemap(radiance),alpha);
}`;

// 3. Dedicated GPU Soft Ground Shadow Receiver Plane (z = 0)
const floorVertSource=`
attribute vec3 aPosition;
uniform mat4 uCamera, uLightFrame;
varying vec3 vLight;
void main(){
  vLight=(uLightFrame*vec4(aPosition,1.0)).xyz;
  gl_Position=uCamera*vec4(aPosition,1.0);
}`;
const floorFragSource=`
precision highp float;
varying vec3 vLight;
uniform sampler2D uDepth;
uniform float uTexel, uRange, uDarkroom, uSmooth;
float unpackDepth(vec3 rgb){ return dot(rgb, vec3(1.0, 1.0/255.0, 1.0/65025.0)); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715)))); }
void main(){
  if(any(lessThan(vLight.xy,vec2(0.004)))||any(greaterThan(vLight.xy,vec2(0.996))))discard;
  if(uSmooth>0.5){
    float height=(unpackDepth(texture2D(uDepth,vLight.xy).rgb)-vLight.z)*uRange;
    if(height<=0.003)discard;
    gl_FragColor=vec4(vec3(0.12),mix(0.33,0.12,smoothstep(0.0,0.9,height)));
    return;
  }
  float contact=0.0, soft=0.0;
  float rot=ign(gl_FragCoord.xy)*6.2831853;
  // Tight 8-tap contact AO directly under feet + IGN-rotated 12-tap photographic studio penumbra
  for(int i=0;i<8;i++){
    float a=float(i)*0.785398+rot*0.25;
    vec2 o=vec2(cos(a),sin(a))*uTexel*1.65;
    float d=unpackDepth(texture2D(uDepth,vLight.xy+o).rgb);
    float h=(d-vLight.z)*uRange;
    if(h>0.002) contact += (1.0-smoothstep(0.0,0.42,h));
  }
  for(int i=0;i<12;i++){
    float fi=float(i);
    float r=sqrt((fi+0.5)/12.0);
    float th=fi*2.3999632+rot;
    vec2 o=vec2(cos(th),sin(th))*r*uTexel*8.0;
    float d=unpackDepth(texture2D(uDepth,vLight.xy+o).rgb);
    float h=(d-vLight.z)*uRange;
    if(h>0.003) soft += mix(0.62,1.0,(1.0-smoothstep(0.0,2.2,h)));
  }
  float aContact = (contact/8.0) * mix(0.37,0.52,uDarkroom);
  float aSoft    = (soft/12.0)   * mix(0.19,0.34,uDarkroom);
  float alpha = clamp(aContact + aSoft*(1.0-aContact*0.5), 0.0, 0.62);
  if(alpha<0.003)discard;
  vec3 col = mix(vec3(0.135,0.128,0.118), vec3(0.018,0.017,0.016), uDarkroom);
  gl_FragColor = vec4(col, alpha);
}`;

// 4. Selective Emissive Glow Pass (lightweight separable Gaussian bloom over emissive parts only)
const quadVertSource=`
attribute vec2 aPos;
varying vec2 vUv;
void main(){ vUv=aPos*0.5+0.5; gl_Position=vec4(aPos,0.0,1.0); }`;
const glowPartVertSource=`
attribute vec3 aPosition;
uniform mat4 uWorld, uCamera;
void main(){ gl_Position = uCamera * (uWorld * vec4(aPosition, 1.0)); }`;
const glowPartFragSource=`
precision highp float;
uniform vec4 uColor;
uniform float uStrength;
void main(){
  vec3 c = pow(uColor.rgb, vec3(1.5)) * uStrength;
  gl_FragColor = vec4(c, 1.0);
}`;
const blurFragSource=`
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uDir;
void main(){
  vec4 sum = texture2D(uTex, vUv) * 0.227027;
  sum += texture2D(uTex, vUv + uDir*1.384615) * 0.316216;
  sum += texture2D(uTex, vUv - uDir*1.384615) * 0.316216;
  sum += texture2D(uTex, vUv + uDir*3.230769) * 0.070270;
  sum += texture2D(uTex, vUv - uDir*3.230769) * 0.070270;
  gl_FragColor = sum;
}`;
const compFragSource=`
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform float uIntensity;
void main(){
  vec3 g = texture2D(uTex, vUv).rgb * uIntensity;
  float a = clamp(max(max(g.r,g.g),g.b), 0.0, 1.0);
  gl_FragColor = vec4(g, a);
}`;

// Enclose a transformed local box on screen, together with its directional
// shadow on any receiver between the part and the lowest plane in the scene.
function addPixelFootprint(rect,node,frame,w,h,lowest){
  const m=node.world,c=node.bounds.center,e=node.bounds.half,v=frame.view;
  const x=m[0]*c[0]+m[4]*c[1]+m[8]*c[2]+m[12];
  const y=m[1]*c[0]+m[5]*c[1]+m[9]*c[2]+m[13];
  const z=m[2]*c[0]+m[6]*c[1]+m[10]*c[2]+m[14];
  for(let i=0;i<2;i++){
    const a=v[i],b=v[i+4],c0=v[i+8],projected=-(a*LIGHT[0]+b*LIGHT[1])/LIGHT[2];
    const pixels=(i===0?w:h)*.5;
    for(let ground=0;ground<=1;ground++){
      const c=ground?projected:c0;
      const origin=(a*x+b*y+c*z+v[12+i]+1+(ground?(c0-c)*lowest:0))*pixels;
      const radius=(Math.abs(a*m[0]+b*m[1]+c*m[2])*e[0]+Math.abs(a*m[4]+b*m[5]+c*m[6])*e[1]+
        Math.abs(a*m[8]+b*m[9]+c*m[10])*e[2])*pixels;
      rect[i]=Math.min(rect[i],origin-radius);rect[i+2]=Math.max(rect[i+2],origin+radius);
    }
  }
}

// Preserve the last WebGL frame. With a stationary camera, pixels outside a
// moved part and the path of its old/new shadow receive exactly the same light.
function frameDamage(model,frame,w,h,shadowSize,previous,allowPartial){
  let lowest=Math.min(0,model.minZ);
  for(const n of model.order)if(n.dynamic&&n.shown&&n.bounds){
    const m=n.world,c=n.bounds.center,e=n.bounds.half;
    const z=m[2]*c[0]+m[6]*c[1]+m[10]*c[2]+m[14];
    lowest=Math.min(lowest,z-Math.abs(m[2])*e[0]-Math.abs(m[6])*e[1]-Math.abs(m[10])*e[2]);
  }
  const changed=[Infinity,Infinity,-Infinity,-Infinity];
  for(const n of model.order){
    if(!n.bounds||(!n.dynamic&&!n.mutableAppearance))continue;
    const old=previous.get(n);
    if(allowPartial&&old&&old.version===n.worldVersion&&old.shown===n.shown&&old.tint===n.tint)continue;
    const box=[Infinity,Infinity,-Infinity,-Infinity];
    if(n.shown)addPixelFootprint(box,n,frame,w,h,lowest);
    if(allowPartial){
      for(let i=0;i<2;i++){
        changed[i]=Math.min(changed[i],box[i],old?.box[i]??Infinity);
        changed[i+2]=Math.max(changed[i+2],box[i+2],old?.box[i+2]??-Infinity);
      }
    }
    previous.set(n,{version:n.worldVersion,shown:n.shown,tint:n.tint,box});
  }
  if(!allowPartial)return null;
  // Pad for the 7.8-texel penumbra, its projection, and screen antialiasing.
  const pixelScale=Math.hypot(frame.view[0],frame.view[4],frame.view[8])*w*.5;
  const pad=3+Math.ceil(12*model.shadow.span/shadowSize*pixelScale);
  return [clamp(Math.floor(changed[0])-pad,0,w),clamp(Math.floor(changed[1])-pad,0,h),
    clamp(Math.ceil(changed[2])+pad,0,w),clamp(Math.ceil(changed[3])+pad,0,h)];
}

function gpuRenderer(target){
  const attributes={alpha:true,antialias:true,premultipliedAlpha:true};
  const gl=target.getContext('webgl',{...attributes,preserveDrawingBuffer:true})||
    target.getContext('webgl',{...attributes,preserveDrawingBuffer:false});
  if(!gl)return null;
  let pending=[];
  function own(handle,remove){
    if(pending){
      if(!handle)throw Error('WebGL resource allocation failed');
      pending.push([handle,remove]);
    }
    return handle;
  }
  try{
    const renderer=initializeGpu(target,gl,own);
    pending=null;
    return renderer;
  }catch(error){
    gl.useProgram(null);
    for(let i=pending.length-1;i>=0;i--){
      const [handle,remove]=pending[i];
      remove.call(gl,handle);
    }
    throw error;
  }
}

function initializeGpu(target,gl,own){
  const keepPixels=Boolean(gl.getContextAttributes()?.preserveDrawingBuffer);
  function compileProg(vs,fs){
    const program=gl.createProgram(),attached=[];
    if(!program)throw Error('WebGL program allocation failed');
    try{
      for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
        const shader=gl.createShader(type);
        if(!shader)throw Error('WebGL shader allocation failed');
        gl.attachShader(program,shader);attached.push(shader);
        gl.shaderSource(shader,source);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      }
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    }catch(error){
      for(const shader of attached){gl.detachShader(program,shader);gl.deleteShader(shader);}
      gl.deleteProgram(program);
      throw error;
    }
    for(const shader of attached){gl.detachShader(program,shader);gl.deleteShader(shader);}
    return own(program,gl.deleteProgram);
  }

  const program=compileProg(vertexSource,fragmentSource);
  const pos=gl.getAttribLocation(program,'aPosition'),norm=gl.getAttribLocation(program,'aNormal');
  const names=['uWorld','uCamera','uNormal','uColor','uFinish','uEye','uDepth','uStudio','uTexel','uShadowBias','uLightFrame','uEmissive','uDarkroom','uMinZ','uSmooth','uPx'];
  const u=Object.fromEntries(names.map(key=>[key,gl.getUniformLocation(program,key)]));

  const shProg=compileProg(shadowVertSource,shadowFragSource);
  const shPos=gl.getAttribLocation(shProg,'aPosition');
  const shU={world:gl.getUniformLocation(shProg,'uWorld'),clip:gl.getUniformLocation(shProg,'uLightClip')};

  const flProg=compileProg(floorVertSource,floorFragSource);
  const flPos=gl.getAttribLocation(flProg,'aPosition');
  const flU={cam:gl.getUniformLocation(flProg,'uCamera'),light:gl.getUniformLocation(flProg,'uLightFrame'),depth:gl.getUniformLocation(flProg,'uDepth'),texel:gl.getUniformLocation(flProg,'uTexel'),range:gl.getUniformLocation(flProg,'uRange'),dark:gl.getUniformLocation(flProg,'uDarkroom'),smooth:gl.getUniformLocation(flProg,'uSmooth')};

  gl.getExtension('OES_element_index_uint');
  const arrays=gl.getExtension('OES_vertex_array_object');

  function makeTex(unit,filter,repeatS=false,w=0,h=0,data=null){
    const tex=own(gl.createTexture(),gl.deleteTexture);gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeatS?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(w&&h)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
    return tex;
  }

  const studio=studioEnvironment();
  makeTex(0,gl.LINEAR,true,studio.width,studio.height*studio.levels,studio.pixels);

  // The full-size shadow target is restored whenever playback stops.
  let shadowSize=GPU_SHADOW_SIZE;
  const shadowTex=makeTex(1,gl.NEAREST,false,GPU_SHADOW_SIZE,GPU_SHADOW_SIZE,null);
  const shadowRb=own(gl.createRenderbuffer(),gl.deleteRenderbuffer);
  gl.bindRenderbuffer(gl.RENDERBUFFER,shadowRb);
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,GPU_SHADOW_SIZE,GPU_SHADOW_SIZE);
  const shadowFbo=own(gl.createFramebuffer(),gl.deleteFramebuffer);
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shadowTex,0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,shadowRb);
  const shadowFboOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  if(!shadowFboOk)throw Error('WebGL shadow framebuffer is incomplete');

  const BLOOM_W=256,BLOOM_H=160;
  let bloom=null;
  // Most experiments have no luminous surfaces. Compile these passes on first emission.
  function prepareBloom(){
    const programs=[];
    try{
      for(const [vs,fs] of [[glowPartVertSource,glowPartFragSource],[quadVertSource,blurFragSource],[quadVertSource,compFragSource]]){
        programs.push(compileProg(vs,fs));
      }
    }catch{
      for(const p of programs)gl.deleteProgram(p);
      return {ok:false};
    }
    const [glProg,blProg,cpProg]=programs;
    const glPos=gl.getAttribLocation(glProg,'aPosition');
    const glU={world:gl.getUniformLocation(glProg,'uWorld'),cam:gl.getUniformLocation(glProg,'uCamera'),color:gl.getUniformLocation(glProg,'uColor'),str:gl.getUniformLocation(glProg,'uStrength')};

    const blPos=gl.getAttribLocation(blProg,'aPos');
    const blU={tex:gl.getUniformLocation(blProg,'uTex'),dir:gl.getUniformLocation(blProg,'uDir')};

    const cpPos=gl.getAttribLocation(cpProg,'aPos');
    const cpU={tex:gl.getUniformLocation(cpProg,'uTex'),intensity:gl.getUniformLocation(cpProg,'uIntensity')};
    const bloomTexA=makeTex(2,gl.LINEAR,false,BLOOM_W,BLOOM_H,null);
    const bloomRb=gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER,bloomRb);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,BLOOM_W,BLOOM_H);
    const bloomFboA=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,bloomFboA);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,bloomTexA,0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,bloomRb);
    const bloomAOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    const bloomTexB=makeTex(3,gl.LINEAR,false,BLOOM_W,BLOOM_H,null);
    const bloomFboB=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,bloomFboB);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,bloomTexB,0);
    const bloomOk = bloomAOk && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    if(!bloomOk){
      gl.deleteFramebuffer(bloomFboA);gl.deleteFramebuffer(bloomFboB);
      gl.deleteTexture(bloomTexA);gl.deleteTexture(bloomTexB);gl.deleteRenderbuffer(bloomRb);
      for(const p of programs)gl.deleteProgram(p);
      return {ok:false};
    }
    return {ok:true,glProg,glPos,glU,blProg,blPos,blU,cpProg,cpPos,cpU,bloomFboA,bloomFboB};
  }

  // After sustained slow frames, rasterize moving geometry once per pixel.
  // The paused instrument continues to use the native multisampled framebuffer.
  // Use a separate texture unit so the studio, shadow and optical passes retain their bindings.
  const nativeMSAA=gl.getContextAttributes()?.antialias;
  let motionTarget=null,motionCopyFailed=false;
  function motionFramebuffer(w,h){
    if(motionCopyFailed)return null;
    if(!motionTarget){
      let copy;
      try{
        copy=compileProg(quadVertSource,`precision highp float;
          varying vec2 vUv; uniform sampler2D image;
          void main(){gl_FragColor=texture2D(image,vUv);}`);
      }catch{motionCopyFailed=true;return null;}
      gl.useProgram(copy);
      gl.uniform1i(gl.getUniformLocation(copy,'image'),4);
      motionTarget={copy,position:gl.getAttribLocation(copy,'aPos'),colour:makeTex(4,gl.LINEAR),
        depth:gl.createRenderbuffer(),framebuffer:gl.createFramebuffer(),w:0,h:0,complete:false};
    }
    const m=motionTarget;
    if(w!==m.w||h!==m.h){
      m.w=w;m.h=h;
      gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,m.colour);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.bindRenderbuffer(gl.RENDERBUFFER,m.depth);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
      gl.bindFramebuffer(gl.FRAMEBUFFER,m.framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,m.colour,0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,m.depth);
      m.complete=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    return m.complete?m.framebuffer:null;
  }
  // Fullscreen quad & ground plane buffers
  const quadBuf=own(gl.createBuffer(),gl.deleteBuffer);
  gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1, 1,-1, -1,1, 1,1]),gl.STATIC_DRAW);
  const floorBuf=own(gl.createBuffer(),gl.deleteBuffer);

  gl.useProgram(program);
  gl.uniform1i(u.uStudio,0);gl.uniform1i(u.uDepth,1);gl.uniform1f(u.uTexel,1/GPU_SHADOW_SIZE);
  gl.useProgram(flProg);
  gl.uniform1i(flU.depth,1);gl.uniform1f(flU.texel,1/GPU_SHADOW_SIZE);

  let geometry=[],buffers=[],liveNodes=[],lastShadow=-1,lastShadowRef=null,batchRevision=-1,staticParts=[],floorShadowRef=null;
  let lastScene=null;
  const footprints=new WeakMap(),lightFootprints=new WeakMap();
  let mainLimits=null,mainView=null;
  const identity={world:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),normal:new Float32Array([1,0,0,0,1,0,0,0,1])};
  function dispose(buffer){
    if(buffer.layouts)for(const layout of Object.values(buffer.layouts))arrays.deleteVertexArrayOES(layout);
    gl.deleteBuffer(buffer.v);gl.deleteBuffer(buffer.i);
  }
  function defaultLayout(){if(arrays)arrays.bindVertexArrayOES(null);}
  function drawMesh(buffer,pass,position,normal=-1){
    let layout=buffer.layouts?.[pass];
    if(layout)arrays.bindVertexArrayOES(layout);
    else {
      if(arrays){
        layout=arrays.createVertexArrayOES();
        if(layout){
          (buffer.layouts??=Object.create(null))[pass]=layout;
          arrays.bindVertexArrayOES(layout);
          gl.enableVertexAttribArray(position);
          if(normal>=0)gl.enableVertexAttribArray(normal);
        } else defaultLayout();
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer.v);gl.vertexAttribPointer(position,3,gl.FLOAT,false,24,0);
      if(normal>=0)gl.vertexAttribPointer(normal,3,gl.FLOAT,false,24,12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffer.i);
    }
    gl.drawElements(gl.TRIANGLES,buffer.count,buffer.type,0);
  }
  function upload(g){
    // The element-buffer binding is part of a vertex array. Uploading a newly
    // visible part must leave the preceding part's cached layout untouched.
    defaultLayout();
    const v=gl.createBuffer(),i=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,g.vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,g.indices,gl.STATIC_DRAW);
    return {v,i,count:g.indices.length,type:g.indices.BYTES_PER_ELEMENT===4?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT};
  }
  let gpuPainted=null;
  const emissiveItems=[];
  function releaseModel(){
    lastShadow=-1;lastShadowRef=null;batchRevision=-1;floorShadowRef=null;lastScene=null;gpuPainted=null;
    buffers.forEach(dispose);staticParts.forEach(part=>dispose(part.buffer));
    staticParts=[];buffers=[];geometry=[];liveNodes=[];
  }
  function prepare(model){
    geometry=model.geometry;
    gpuPainted=null;
  }
  // Stationary solids are merged below. Upload an individual mesh only when a
  // draw pass really uses it (transparent, moving or independently tinted parts).
  function meshBuffer(index){
    return buffers[index]??=upload(geometry[index]);
  }
  function rebuildStatic(model,solids){
    staticParts.forEach(p=>dispose(p.buffer));staticParts=[];
    const groups=new Map();
    const {low,high}=model.extents;
    const cell=Math.max(.5,...high.map((v,i)=>(v-low[i])/3));
    for(const surface of solids){
      const {node,index,mat,emit}=surface;if(node.dynamic||node.mutableAppearance||Math.abs(emit)>0)continue;
      const g=model.geometry[index],center=transform(node.world,...g.center);
      const cellKey=center.map((v,i)=>Math.floor((v-low[i])/cell)).join('/');
      const key=mat.join()+'@'+cellKey;
      let group=groups.get(key);
      if(!group||group.count+g.vertices.length/6>65535){
        group={count:0,items:[],mat,indices:0};groups.set(key,group);staticParts.push(group);
      }
      group.items.push(surface);group.count+=g.vertices.length/6;group.indices+=g.indices.length;
    }
    staticParts=staticParts.map(group=>{
      const vertices=new Float32Array(group.count*6),indices=group.count>65535?new Uint32Array(group.indices):new Uint16Array(group.indices);
      let start=0,out=0;
      const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
      for(const {node,index} of group.items){
        const g=model.geometry[index],a=g.vertices,m=node.world,n=node.normal;
        const center=transform(m,...g.center);
        for(let j=0;j<3;j++){
          const extent=(Math.abs(m[j])*g.size[0]+Math.abs(m[j+4])*g.size[1]+Math.abs(m[j+8])*g.size[2])*.5;
          low[j]=Math.min(low[j],center[j]-extent);high[j]=Math.max(high[j],center[j]+extent);
        }
        for(let i=0;i<a.length;i+=6){
          const k=start*6+i,x=a[i],y=a[i+1],z=a[i+2];
          vertices[k]=m[0]*x+m[4]*y+m[8]*z+m[12];vertices[k+1]=m[1]*x+m[5]*y+m[9]*z+m[13];vertices[k+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
          vertices[k+3]=n[0]*a[i+3]+n[3]*a[i+4]+n[6]*a[i+5];
          vertices[k+4]=n[1]*a[i+3]+n[4]*a[i+4]+n[7]*a[i+5];
          vertices[k+5]=n[2]*a[i+3]+n[5]*a[i+4]+n[8]*a[i+5];
        }
        for(let i=0;i<g.indices.length;i++)indices[out++]=start+g.indices[i];
        start+=a.length/6;
      }
      return {node:identity,mat:group.mat,emit:0,buffer:upload({vertices,indices}),
        bounds:{center:low.map((v,i)=>(v+high[i])/2),half:low.map((v,i)=>(high[i]-v)/2)}};
    });
    // Opaque stationary surfaces already live in staticParts. Revisit their
    // nodes only when a pose changes the batch or the current model changes.
    liveNodes=model.order.filter(node=>node.dynamic||node.mutableAppearance||
      node.spec.parts.some(([,material])=>model.materials[material][3]<=.99));
    batchRevision=model.batchRevision;
  }
  const projectionScratch=new Float32Array(16);
  function intersects(node,bounds,view,limits){
    if(!limits)return true;
    const m=node===identity?view:multiply(view,node.world,projectionScratch);
    const p=bounds.center,h=bounds.half;
    const p0=p[0],p1=p[1],p2=p[2],h0=h[0],h1=h[1],h2=h[2];
    const mid0=m[12]+m[0]*p0+m[4]*p1+m[8]*p2;
    const ext0=Math.abs(m[0])*h0+Math.abs(m[4])*h1+Math.abs(m[8])*h2;
    if(mid0+ext0<limits[0]||mid0-ext0>limits[2])return false;
    const mid1=m[13]+m[1]*p0+m[5]*p1+m[9]*p2;
    const ext1=Math.abs(m[1])*h0+Math.abs(m[5])*h1+Math.abs(m[9])*h2;
    if(mid1+ext1<limits[1]||mid1-ext1>limits[3])return false;
    return true;
  }
  function shadowDamage(model,partial){
    const area=[Infinity,Infinity,-Infinity,-Infinity],v=model.shadow.matrix;
    for(const n of model.order){
      if(!n.dynamic||!n.castsShadow)continue;
      const old=lightFootprints.get(n);
      if(partial&&old?.version===n.worldVersion&&old.shown===n.shown)continue;
      const box=[Infinity,Infinity,-Infinity,-Infinity];
      if(n.shown){
        const m=multiply(v,n.world,projectionScratch),p=n.bounds.center,h=n.bounds.half;
        for(let i=0;i<2;i++){
          const a=m[i],b=m[i+4],c=m[i+8];
          const mid=m[i+12]+a*p[0]+b*p[1]+c*p[2];
          const ext=Math.abs(a)*h[0]+Math.abs(b)*h[1]+Math.abs(c)*h[2];
          box[i]=Math.max(0,Math.floor((mid-ext)*shadowSize)-2);
          box[i+2]=Math.min(shadowSize,Math.ceil((mid+ext)*shadowSize)+2);
        }
      }
      if(partial)for(let i=0;i<2;i++){
        area[i]=Math.min(area[i],box[i],old?.box[i]??Infinity);
        area[i+2]=Math.max(area[i+2],box[i+2],old?.box[i+2]??-Infinity);
      }
      lightFootprints.set(n,{version:n.worldVersion,shown:n.shown,box});
    }
    return partial?area:null;
  }
  function drawShadowPass(model,surfaces,moving){
    const area=shadowDamage(model,moving&&lastShadow>=0&&lastShadowRef===model.shadow);
    let limits=null;
    if(area){
      if(area[2]<=area[0]||area[3]<=area[1]){lastShadow=model.revision;return;}
      limits=area.map(value=>value/shadowSize);
      gl.enable(gl.SCISSOR_TEST);gl.scissor(area[0],area[1],area[2]-area[0],area[3]-area[1]);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFbo);
    gl.viewport(0,0,shadowSize,shadowSize);
    gl.clearColor(0,0,0,1);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
    gl.useProgram(shProg);
    gl.uniformMatrix4fv(shU.clip,false,model.shadow.gpuClip);
    gl.enableVertexAttribArray(shPos);
    const drawItem=({node,index,buffer,bounds})=>{
      if(!intersects(node,bounds||node.bounds,model.shadow.matrix,limits))return;
      const b=buffer||meshBuffer(index);
      gl.uniformMatrix4fv(shU.world,false,node.world);
      drawMesh(b,'shadow',shPos);
    };
    staticParts.forEach(drawItem);
    for(const s of surfaces.solid)if(s.node.dynamic||s.node.mutableAppearance||Math.abs(s.emit)>0)drawItem(s);
    for(const s of surfaces.glass)if(s.mat[3]>=.65)drawItem(s);
    defaultLayout();gl.disableVertexAttribArray(shPos);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    if(area)gl.disable(gl.SCISSOR_TEST);
    lastShadow=model.revision;
    lastShadowRef=model.shadow;
  }
  function part({node,index,mat,emit,display,buffer,bounds}){
    if(!intersects(node,bounds||node.bounds,mainView,mainLimits))return;
    const b=buffer||meshBuffer(index);
    gl.uniformMatrix4fv(u.uWorld,false,node.world);gl.uniformMatrix3fv(u.uNormal,false,node.normal);
    const rgba=display||mat;
    gl.uniform4f(u.uColor,rgba[0],rgba[1],rgba[2],rgba[3]);
    gl.uniform4f(u.uFinish,mat[4],mat[5],display?1:0,node.reflectance??.04);
    gl.uniform1f(u.uEmissive,emit||0);
    drawMesh(b,'surface',pos,norm);
  }
  function render(model,frame,w,h,moving=false,darkroom=false,scale=1,smooth=false){
    const nextSize=smooth?256:scale<1?GPU_SHADOW_SIZE/2:GPU_SHADOW_SIZE;
    const wantsMotionFbo=moving&&scale<1&&nativeMSAA;
    // Retain intact GPU drawing buffer when only 2D overlays/grid/UI changed.
    if(keepPixels&&!wantsMotionFbo&&gpuPainted&&
       gpuPainted.model===model&&gpuPainted.revision===model.revision&&gpuPainted.appearance===model.appearance&&
       gpuPainted.camera===frame.key&&gpuPainted.clip===frame.nearDepth&&
       gpuPainted.w===w&&gpuPainted.h===h&&gpuPainted.dark===darkroom&&
       gpuPainted.shadowSize===nextSize&&gpuPainted.smooth===smooth&&
       target.width===w&&target.height===h)return target;
    if(nextSize!==shadowSize){
      shadowSize=nextSize;
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,shadowTex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,shadowSize,shadowSize,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.bindRenderbuffer(gl.RENDERBUFFER,shadowRb);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,shadowSize,shadowSize);
      gl.useProgram(program);gl.uniform1f(u.uTexel,1/shadowSize);
      gl.useProgram(flProg);gl.uniform1f(flU.texel,1/shadowSize);
      lastShadow=-1;
    }
    if(target.width!==w||target.height!==h){target.width=w;target.height=h;}
    const destination=moving&&scale<1&&nativeMSAA?motionFramebuffer(w,h):null;
    const surfaces=orderedParts(model,frame.eye,batchRevision===model.batchRevision?liveNodes:model.order,darkroom);
    if(batchRevision!==model.batchRevision){rebuildStatic(model,surfaces.solid);lastShadow=-1;}
    if(lastShadow!==model.revision||lastShadowRef!==model.shadow)drawShadowPass(model,surfaces,moving);

    // Bloom is composited through a separate wide blur, so retain its full
    // pass. Inspection, resize, lighting changes and camera movements likewise
    // refresh every pixel. A settled still always uses the full-resolution path.
    const glowing=!smooth&&(surfaces.solid.some(p=>Math.abs(p.emit)>.15)||surfaces.glass.some(p=>Math.abs(p.emit)>.15));
    const key=frame.key+'|'+frame.nearDepth+'|'+w+'|'+h+'|'+darkroom+'|'+shadowSize+'|'+Boolean(destination);
    const partial=keepPixels&&moving&&!glowing&&lastScene?.key===key&&lastScene.shadow===model.shadow&&
      lastScene.batch===batchRevision&&!lastScene.glowing;
    const area=frameDamage(model,frame,w,h,shadowSize,footprints,partial);
    lastScene={key,shadow:model.shadow,batch:batchRevision,glowing};
    mainView=frame.view;
    mainLimits=area?[2*(area[0]-1)/w-1,2*(area[1]-1)/h-1,2*(area[2]+1)/w-1,2*(area[3]+1)/h-1]:
      frame.zoom>1.3?[-1-2/w,-1-2/h,1+2/w,1+2/h]:null;
    if(area){
      if(area[2]<=area[0]||area[3]<=area[1]){
        if(keepPixels&&!destination)gpuPainted={model,revision:model.revision,appearance:model.appearance,camera:frame.key,clip:frame.nearDepth,w,h,dark:darkroom,shadowSize,smooth};
        return target;
      }
      gl.enable(gl.SCISSOR_TEST);gl.scissor(area[0],area[1],area[2]-area[0],area[3]-area[1]);
    }

    const dk=darkroom?1.0:0.0;
    gl.bindFramebuffer(gl.FRAMEBUFFER,destination);
    gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);

    // 1. Soft GPU ground shadow receiver directly on z = 0
    if(floorShadowRef!==model.shadow){
      const map=model.shadow, a=map.ground(0,0), b=map.ground(1,0), c=map.ground(0,1), d=map.ground(1,1);
      gl.bindBuffer(gl.ARRAY_BUFFER,floorBuf);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([...a,...b,...c,...d]),gl.STATIC_DRAW);
      floorShadowRef=model.shadow;
    }
    gl.useProgram(flProg);
    gl.uniformMatrix4fv(flU.cam,false,frame.view);
    gl.uniformMatrix4fv(flU.light,false,model.shadow.matrix);
    gl.uniform1f(flU.range,model.shadow.range);
    gl.uniform1f(flU.dark,dk);gl.uniform1f(flU.smooth,smooth?1:0);
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);gl.disable(gl.CULL_FACE);
    gl.enableVertexAttribArray(flPos);
    gl.bindBuffer(gl.ARRAY_BUFFER,floorBuf);gl.vertexAttribPointer(flPos,3,gl.FLOAT,false,0,0);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.disableVertexAttribArray(flPos);
    gl.depthMask(true);

    // 2. Main GGX PBR solid + optical glass pass
    gl.useProgram(program);
    gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(norm);
    gl.uniformMatrix4fv(u.uCamera,false,frame.view);gl.uniform3fv(u.uEye,frame.eye);
    gl.uniformMatrix4fv(u.uLightFrame,false,model.shadow.matrix);gl.uniform1f(u.uShadowBias,.0042/model.shadow.range);
    gl.uniform1f(u.uDarkroom,dk);gl.uniform1f(u.uMinZ,model.minZ);gl.uniform1f(u.uSmooth,smooth?1:0);
    gl.uniform1f(u.uPx,2/(Math.hypot(frame.view[0],frame.view[4],frame.view[8])*w||1));
    gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
    staticParts.forEach(part);
    emissiveItems.length=0;
    for(const surface of surfaces.solid){
      if(surface.node.dynamic||surface.node.mutableAppearance||Math.abs(surface.emit)>0)part(surface);
      if(Math.abs(surface.emit)>0.15)emissiveItems.push(surface);
    }
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);gl.enable(gl.CULL_FACE);
    for(const surface of surfaces.glass){
      gl.cullFace(gl.FRONT);part(surface);gl.cullFace(gl.BACK);part(surface);
      if(Math.abs(surface.emit)>0.15)emissiveItems.push(surface);
    }
    defaultLayout();gl.disable(gl.CULL_FACE);gl.disableVertexAttribArray(pos);gl.disableVertexAttribArray(norm);

    // 3. Selective Optical Bloom pass (depth-occluded so emissives never bleed through solid housings from behind!)
    if(!smooth && emissiveItems.length && (bloom??=prepareBloom()).ok){
      const {glProg,glPos,glU,blProg,blPos,blU,cpProg,cpPos,cpU,bloomFboA,bloomFboB}=bloom;
      gl.bindFramebuffer(gl.FRAMEBUFFER,bloomFboA);
      gl.viewport(0,0,BLOOM_W,BLOOM_H);
      gl.depthMask(true);
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
      gl.useProgram(glProg);
      gl.uniformMatrix4fv(glU.cam,false,frame.view);
      gl.enableVertexAttribArray(glPos);
      // Fast depth-only occluder prepass (non-emissive opaque parts)
      gl.colorMask(false,false,false,false);
      const drawDepth=({node,index,buffer})=>{
        const b=buffer||meshBuffer(index);
        gl.uniformMatrix4fv(glU.world,false,node.world);
        drawMesh(b,'glow',glPos);
      };
      staticParts.forEach(drawDepth);
      for(const s of surfaces.solid)if((s.node.dynamic||s.node.mutableAppearance)&&Math.abs(s.emit)<=0.15)drawDepth(s);
      gl.colorMask(true,true,true,true);
      // Additive luminous emitters tested against scene depth
      gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
      for(const s of emissiveItems){
        const b=meshBuffer(s.index);
        const bloomMul = s.node.emissiveProfile?.bloom ?? 0.85;
        gl.uniformMatrix4fv(glU.world,false,s.node.world);
        gl.uniform4f(glU.color,s.mat[0],s.mat[1],s.mat[2],1);
        gl.uniform1f(glU.str,Math.min(1.5,Math.abs(s.emit)*bloomMul*(darkroom?0.75:0.46)));
        drawMesh(b,'glow',glPos);
      }
      defaultLayout();gl.disableVertexAttribArray(glPos);
      gl.depthMask(true);gl.disable(gl.DEPTH_TEST);

      // Two-pass separable Gaussian blur (H -> V, repeated twice for wide silky halo)
      gl.disable(gl.BLEND);
      gl.useProgram(blProg);
      gl.enableVertexAttribArray(blPos);
      gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);gl.vertexAttribPointer(blPos,2,gl.FLOAT,false,0,0);
      for(let pass=0;pass<2;pass++){
        const radius=pass===0?1.35:2.4;
        gl.bindFramebuffer(gl.FRAMEBUFFER,bloomFboB);
        gl.uniform1i(blU.tex,2);gl.uniform2f(blU.dir,radius/BLOOM_W,0);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
        gl.bindFramebuffer(gl.FRAMEBUFFER,bloomFboA);
        gl.uniform1i(blU.tex,3);gl.uniform2f(blU.dir,0,radius/BLOOM_H);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }
      gl.disableVertexAttribArray(blPos);

      // Additive composite back onto main WebGL canvas
      gl.bindFramebuffer(gl.FRAMEBUFFER,destination);
      gl.viewport(0,0,w,h);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
      gl.useProgram(cpProg);
      gl.uniform1i(cpU.tex,2);gl.uniform1f(cpU.intensity,darkroom?0.92:0.54);
      gl.enableVertexAttribArray(cpPos);
      gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);gl.vertexAttribPointer(cpPos,2,gl.FLOAT,false,0,0);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      gl.disableVertexAttribArray(cpPos);
      gl.enable(gl.DEPTH_TEST);
    }

    if(destination){
      const {copy,position}=motionTarget;
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
      gl.useProgram(copy);
      gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);
      gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      gl.disableVertexAttribArray(position);gl.enable(gl.DEPTH_TEST);
    }
    if(area)gl.disable(gl.SCISSOR_TEST);
    gl.depthMask(true);
    gpuPainted=keepPixels&&!destination?{
      model,revision:model.revision,appearance:model.appearance,camera:frame.key,clip:frame.nearDepth,
      w,h,dark:darkroom,shadowSize,smooth
    }:null;
    return target;
  }
  return {prepare,releaseModel,render,gl,hasGpuShadow:true};
}

const toneLookup=Float32Array.from({length:16385},(_,i)=>{
  // Per-channel form of the Khronos PBR Neutral curve used by the WebGL shader.
  let v=i/4096*1.58;
  v-=v<.08?v-6.25*v*v:.04;
  if(v>.76)v=1-.0576/(v+.24-.76);
  return 255*clamp(v,0,1)**(1/2.2);
});
function tone(value){
  const q=clamp(value*4096,0,16383),i=q|0;
  return toneLookup[i]+(toneLookup[i+1]-toneLookup[i])*(q-i);
}

function shadowRegion(map,node,g){
  const m=multiply(map.matrix,node.world),n=map.size>>4;
  let minX=n-1,minY=n-1,maxX=0,maxY=0;
  for(let i=0;i<8;i++){
    const x=g.min[0]+(i&1)*g.size[0],y=g.min[1]+((i>>1)&1)*g.size[1],z=g.min[2]+((i>>2)&1)*g.size[2];
    const u=(m[0]*x+m[4]*y+m[8]*z+m[12])*n,v=(m[1]*x+m[5]*y+m[9]*z+m[13])*n;
    minX=Math.min(minX,u-.13);maxX=Math.max(maxX,u+.13);minY=Math.min(minY,v-.13);maxY=Math.max(maxY,v+.13);
  }
  return [minX,minY,maxX,maxY].map(x=>clamp(Math.floor(x),0,n-1));
}
function latestShadow(map,region){
  let latest=0;
  for(let y=region[1];y<=region[3];y++)for(let x=region[0];x<=region[2];x++)latest=Math.max(latest,map.tiles[y*(map.size>>4)+x]);
  return latest;
}
function softwareVisibility(map,x,y,z,nl){
  const m=map.matrix,sz=map.size,px=(m[0]*x+m[4]*y+m[8]*z+m[12])*sz,py=(m[1]*x+m[5]*y+m[9]*z+m[13])*sz;
  if(px<2||py<2||px>sz-3||py>sz-3)return 1;
  const depth=(m[2]*x+m[6]*y+m[10]*z+m[14]+(.0045/map.range)*(.6+2.4*(1-nl)))*65535;
  const at=Math.floor(py)*sz+Math.floor(px),d=map.depth;
  return 1-.79*((d[at]>depth)*2+(d[at+sz+1]>depth)+(d[at-sz-1]>depth)+(d[at+sz-1]>depth)+(d[at-sz+1]>depth))/6;
}

function vertexLighting(g,nm,material,eye,half,room,state,key,frameCache,darkroom,emission,normalReflectance){
  const shared=frameCache.get(key);
  if(shared)return shared;
  const v=g.vertices,count=v.length/6;
  const out=state.illumination??=new Float32Array(count*8);
  if(state.illuminationKey===key){frameCache.set(key,out);return out;}
  const metalIn=material[4],roughIn=clamp(material[5],.05,1),transparent=material[3]<.99;
  const ms=clamp((metalIn-.40)/.22,0,1),metal=ms*ms*(3-2*ms),rough=roughIn;
  const sm=(e0,e1,x)=>{const t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t);};
  const coat=transparent?0:(1-metal)*Math.max(.42*sm(.12,.36,metalIn)*(1-sm(.40,.66,roughIn)),.55*(1-sm(.16,.34,roughIn)));
  const environmentScale=darkroom ? .34 : 1, diffuseScale=darkroom ? .38 : 1;
  const sky=darkroom?[.18,.21,.21]:[.55,.58,.60],ground=darkroom?[.08,.09,.09]:[.24,.25,.23];
  const source=emission>0?material.slice(0,3).map(v=>v**2.45*(1.08+emission*(darkroom?1.25:1)*.68)):null;
  const heat=emission<0?-emission*(darkroom?1.38:1):0;
  const base=material.slice(0,3).map(v=>v**2.2),f0=base.map(v=>(1-metal)*.04+metal*Math.min(1,v*1.32+.05));
  const level=rough*3,levelA=Math.floor(level),levelB=Math.min(3,levelA+1),frac=level-levelA;
  for(let i=0,k=0;i<v.length;i+=6,k+=8){
    let nx=nm[0]*v[i+3]+nm[3]*v[i+4]+nm[6]*v[i+5],ny=nm[1]*v[i+3]+nm[4]*v[i+4]+nm[7]*v[i+5],nz=nm[2]*v[i+3]+nm[5]*v[i+4]+nm[8]*v[i+5];
    const inv=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=inv;ny*=inv;nz*=inv;
    let facing=nx*eye[0]+ny*eye[1]+nz*eye[2];
    if(transparent&&facing<0){nx=-nx;ny=-ny;nz=-nz;facing=-facing;}
    const rx=2*facing*nx-eye[0],ry=2*facing*ny-eye[1],rz=2*facing*nz-eye[2];
    const u=(Math.floor((Math.atan2(ry,rx)/(2*Math.PI)+.5)*room.width)+room.width)%room.width;
    const row=clamp(Math.floor((Math.asin(clamp(rz,-1,1))/Math.PI+.5)*room.height),0,room.height-1);
    const ia=((levelA*room.height+row)*room.width+u)*4,ib=((levelB*room.height+row)*room.width+u)*4,i0=(row*room.width+u)*4;
    const coatF=coat*(.04+.96*(1-clamp(facing,0,1))**5);
    const nl=Math.max(0,nx*LIGHT[0]+ny*LIGHT[1]+nz*LIGHT[2]),edge=(1-clamp(facing,0,1))**5;
    const glassReflection=normalReflectance+(1-normalReflectance)*edge;
    const glassTint=material[3]*.22*(1-glassReflection);
    const glassAlpha=glassReflection+glassTint;
    const fill=Math.max(0,nx*FILL[0]+ny*FILL[1]+nz*FILL[2])*.2;
    const keyLight=Math.max(0,nx*half[0]+ny*half[1]+nz*half[2])**(250-236*rough)*(1-rough);
    for(let c=0;c<3;c++){
      const env=(room.pixels[ia+c]*(1-frac)+room.pixels[ib+c]*frac)*4.2/255;
      const ambient=ground[c]+(sky[c]-ground[c])*(nz*.5+.5);
      const fresnel=f0[c]+(1-f0[c])*edge;
      const reflection=env*environmentScale;
      let ambientTerm=transparent?(base[c]*glassTint*(darkroom ? .31 : .72)+env*glassReflection*(darkroom ? .72 : 1.15))/glassAlpha:
        (1-metal)*base[c]*(ambient+fill*diffuseScale)+fresnel*reflection*.85;
      let directTerm=transparent?keyLight*glassReflection:(1-metal)*base[c]*nl*[1.29,1.22,1.11][c]*diffuseScale+
        fresnel*reflection*.15+f0[c]*keyLight*(darkroom ? .675 : .9);
      // Strip and lamp colours come from the same pose as the GPU renderer.
      // Emission survives when the room lights dim or the part is in shadow.
      if(transparent&&emission){
        ambientTerm+=base[c]*Math.abs(emission)*(darkroom?1.9:1.2);
      }else if(source){
        ambientTerm=ambientTerm*.12+source[c];directTerm*=.12;
      }else if(heat){
        ambientTerm=ambientTerm*.24+base[c]*(1.30+heat*1.55)+[1,.93,.78][c]*Math.max(0,heat-.85)*.52;
        directTerm*=.24;
      }
      if(coatF>0&&!source&&!heat){
        const coatEnv=room.pixels[i0+c]*4.2/255*environmentScale*.85;
        ambientTerm=ambientTerm*(1-coatF)+coatF*coatEnv;directTerm*=1-coatF;
      }
      out[k+c]=ambientTerm;out[k+3+c]=directTerm;
    }
    out[k+6]=nl;
    out[k+7]=glassAlpha;
  }
  state.illuminationKey=key;frameCache.set(key,out);
  return out;
}

function outsideViewport(geometry, world, view, width, height){
  const clip=multiply(view,world),center=geometry.center,size=geometry.size;
  for(let axis=0;axis<2;axis++){
    const x=clip[axis],y=clip[axis+4],z=clip[axis+8];
    const midpoint=clip[axis+12]+x*center[0]+y*center[1]+z*center[2];
    const extent=(Math.abs(x)*size[0]+Math.abs(y)*size[1]+Math.abs(z)*size[2])*.5;
    if(Math.abs(midpoint)>1+extent+2/(axis===0?width:height))return true;
  }
  return false;
}

function context2D(target){
  try{return target.getContext('2d');}catch{return null;}
}
function releaseSoftwareCaches(model){
  for(const node of model.order)delete node.screenCache;
  for(const geometry of model.geometry)delete geometry.lightPoints;
  const shadow=model.shadow;
  if(!shadow||!shadow.depth)return;
  for(const key of ['base','depth','tiles','pixels','floorDepth','mask','ctx','image','size'])delete shadow[key];
  shadow.revision=-1;
  shadow.rebuild=true;
}

function softwareRenderer(target){
  const ctx=context2D(target);
  if(!ctx)return null;
  const buffers=new Map();
  let currentBuf=null,painted=null;
  function prepare(){painted=null;}
  target.addEventListener('contextlost',prepare);
  target.addEventListener('contextrestored',prepare);
  function render(model,frame,width,height,moving=false,darkroom=false,scale=1,smooth=false){
    const interactionScale=frame.zoom>=4?.70:1;
    const ratio=moving?Math.min(interactionScale,850/width,550/height):Math.min(1.4,1080/width,700/height);
    const w=Math.max(1,Math.round(width*ratio)), h=Math.max(1,Math.round(height*ratio));
    // Retain the last CPU-rasterized instrument. The 2D ground and teaching
    // overlays are composed separately on every requested frame.
    if(painted&&painted.model===model&&painted.revision===model.revision&&painted.appearance===model.appearance&&
       painted.camera===frame.key&&painted.clip===frame.nearDepth&&painted.dark===darkroom&&
       painted.smooth===smooth&&target.width===w&&target.height===h)return target;
    const bufKey=w+'x'+h;
    let buf=buffers.get(bufKey);
    if(!buf){
      if(buffers.size>=2)buffers.delete(buffers.keys().next().value);
      const image=ctx.createImageData(w,h);
      buf={w,h,image,pixels:image.data,pixels32:new Uint32Array(image.data.buffer),depth:new Float32Array(w*h)};
      buffers.set(bufKey,buf);
    }
    if(currentBuf!==buf){target.width=w;target.height=h;currentBuf=buf;}
    const pixels=buf.pixels,depth=buf.depth,vp=frame.view,nearDepth=frame.nearDepth;
    buf.pixels32.fill(0);depth.fill(-Infinity);
    const surfaces=orderedParts(model,frame.eye,model.order,darkroom),eye=frame.eye,room=studioEnvironment(),lightingCache=new Map();
    const half=unit([eye[0]+LIGHT[0],eye[1]+LIGHT[1],eye[2]+LIGHT[2]]);
    for(let pass=0;pass<2;pass++)for(const {node,index:geom,mat:material,emit,display} of (pass===0?surfaces.solid:surfaces.glass)){
      const m=node.world,nm=node.normal,g=model.geometry[geom],transparent=material[3]<.99;
      if(frame.zoom>=2.5&&outsideViewport(g,m,vp,w,h))continue;
      const groups=node.screenCache??=new Map();
      const state=groups.get(geom)??{projected:new Float32Array(g.vertices.length)};
      if(!groups.has(geom))groups.set(geom,state);
      if(!smooth&&(state.transform!==node.worldVersion||state.shadow===-1))state.region=shadowRegion(model.shadow,node,g);
      const shadowEpoch=smooth?-1:latestShadow(model.shadow,state.region);
      const projected=state.projected;
      if(state.transform!==node.worldVersion||state.shadow!==shadowEpoch||state.camera!==frame.key||state.width!==w||state.height!==h||state.tint!==node.tint||state.darkroom!==darkroom||state.reflectance!==node.reflectance){
      state.transform=node.worldVersion;state.shadow=shadowEpoch;state.camera=frame.key;state.width=w;state.height=h;state.tint=node.tint;state.darkroom=darkroom;state.reflectance=node.reflectance;
      const v=g.vertices;
      const lightKey=geom+'|'+nm.join()+'|'+material.join()+'|'+eye.join()+'|'+darkroom+'|'+emit+'|'+node.reflectance;
      const lit=display?null:vertexLighting(g,nm,material,eye,half,room,state,lightKey,lightingCache,darkroom,emit,node.reflectance??.04);
      if(transparent)state.glassAlpha??=new Float32Array(v.length/6);
          for(let i=0,k=0;i<v.length;i+=6,k+=8){
            const x=m[0]*v[i]+m[4]*v[i+1]+m[8]*v[i+2]+m[12], y=m[1]*v[i]+m[5]*v[i+1]+m[9]*v[i+2]+m[13], z=m[2]*v[i]+m[6]*v[i+1]+m[10]*v[i+2]+m[14];
            projected[i]=(vp[0]*x+vp[4]*y+vp[8]*z+vp[12]+1)*.5*w;projected[i+1]=(1-vp[1]*x-vp[5]*y-vp[9]*z-vp[13])*.5*h;
            projected[i+2]=x*eye[0]+y*eye[1]+z*eye[2];
            if(display){
              projected[i+3]=255*display[0];projected[i+4]=255*display[1];projected[i+5]=255*display[2];
              if(transparent)state.glassAlpha[i/6]=display[3];
              continue;
            }
            const vis=smooth?1:softwareVisibility(model.shadow,x,y,z,lit[k+6]);
            projected[i+3]=tone(lit[k]+lit[k+3]*vis);
            projected[i+4]=tone(lit[k+1]+lit[k+4]*vis);
            projected[i+5]=tone(lit[k+2]+lit[k+5]*vis);
            if(transparent)state.glassAlpha[i/6]=lit[k+7];
          }
      }
      const ix=g.indices;
      if(!transparent){
        for(let i=0;i<ix.length;i+=3){
          const ia=ix[i]*6,ib=ix[i+1]*6,ic=ix[i+2]*6;
          const ax=projected[ia],ay=projected[ia+1],bx=projected[ib],by=projected[ib+1],cx=projected[ic],cy=projected[ic+1];
          const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
          if(-area<.0001)continue;
          const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
          const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
          if(x1<x0||y1<y0)continue;
          const invArea=1/area;
          const xA=(by-cy)*invArea,yA=(cx-bx)*invArea,xB=(cy-ay)*invArea,yB=(ax-cx)*invArea;
          const thin=x1-x0>7&&(x1-x0)*(y1-y0)>3*-area;
          const zc=projected[ic+2],dzA=projected[ia+2]-zc,dzB=projected[ib+2]-zc;
          const rc=projected[ic+3],drA=projected[ia+3]-rc,drB=projected[ib+3]-rc;
          const gc=projected[ic+4],dgA=projected[ia+4]-gc,dgB=projected[ib+4]-gc;
          const bc=projected[ic+5],dbA=projected[ia+5]-bc,dbB=projected[ib+5]-bc;
          const dzx=dzA*xA+dzB*xB,drx=drA*xA+drB*xB,dgx=dgA*xA+dgB*xB,dbx=dbA*xA+dbB*xB;
          const dx0=x0+.5-cx,xC=-xA-xB;
          for(let py=y0;py<=y1;py++){
            const dy=py+.5-cy;
            let a=xA*dx0+yA*dy,b=xB*dx0+yB*dy;
            let left=0,right=x1-x0;
            if(thin){
              const c=1-a-b;
              if(xA>0)left=Math.max(left,Math.ceil(-a/xA));else if(xA<0)right=Math.min(right,Math.floor(-a/xA));
              if(xB>0)left=Math.max(left,Math.ceil(-b/xB));else if(xB<0)right=Math.min(right,Math.floor(-b/xB));
              if(xC>0)left=Math.max(left,Math.ceil(-c/xC));else if(xC<0)right=Math.min(right,Math.floor(-c/xC));
              if(left>right)continue;
              a+=xA*left;b+=xB*left;
            }
            let z=zc+a*dzA+b*dzB,r=rc+a*drA+b*drB,gr=gc+a*dgA+b*dgB,bl=bc+a*dbA+b*dbB;
            const row=py*w;
            for(let px=x0+left,end=x0+right;px<=end;px++,a+=xA,b+=xB,z+=dzx,r+=drx,gr+=dgx,bl+=dbx){
              if(a<0||b<0||a+b>1)continue;
              const at=row+px;
              if(z<depth[at]||z>nearDepth)continue;
              depth[at]=z;
              const dest=at<<2;
              pixels[dest]=r;pixels[dest+1]=gr;pixels[dest+2]=bl;pixels[dest+3]=255;
            }
          }
        }
      }else{
        const gaBuf=state.glassAlpha;
        for(const side of [1,-1])for(let i=0;i<ix.length;i+=3){
          const viA=ix[i],viB=ix[i+1],viC=ix[i+2],ia=viA*6,ib=viB*6,ic=viC*6;
          const ax=projected[ia],ay=projected[ia+1],bx=projected[ib],by=projected[ib+1],cx=projected[ic],cy=projected[ic+1];
          const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
          if(area*side<.0001)continue;
          const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
          const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
          if(x1<x0||y1<y0)continue;
          const invArea=1/area;
          const xA=(by-cy)*invArea,yA=(cx-bx)*invArea,xB=(cy-ay)*invArea,yB=(ax-cx)*invArea;
          const thin=x1-x0>7&&(x1-x0)*(y1-y0)>3*Math.abs(area);
          const zc=projected[ic+2],dzA=projected[ia+2]-zc,dzB=projected[ib+2]-zc;
          const rc=projected[ic+3],drA=projected[ia+3]-rc,drB=projected[ib+3]-rc;
          const gc=projected[ic+4],dgA=projected[ia+4]-gc,dgB=projected[ib+4]-gc;
          const bc=projected[ic+5],dbA=projected[ia+5]-bc,dbB=projected[ib+5]-bc;
          const alc=gaBuf[viC],dalA=gaBuf[viA]-alc,dalB=gaBuf[viB]-alc;
          const dzx=dzA*xA+dzB*xB,drx=drA*xA+drB*xB,dgx=dgA*xA+dgB*xB,dbx=dbA*xA+dbB*xB,dalx=dalA*xA+dalB*xB;
          const dx0=x0+.5-cx,xC=-xA-xB;
          for(let py=y0;py<=y1;py++){
            const dy=py+.5-cy;
            let a=xA*dx0+yA*dy,b=xB*dx0+yB*dy;
            let left=0,right=x1-x0;
            if(thin){
              const c=1-a-b;
              if(xA>0)left=Math.max(left,Math.ceil(-a/xA));else if(xA<0)right=Math.min(right,Math.floor(-a/xA));
              if(xB>0)left=Math.max(left,Math.ceil(-b/xB));else if(xB<0)right=Math.min(right,Math.floor(-b/xB));
              if(xC>0)left=Math.max(left,Math.ceil(-c/xC));else if(xC<0)right=Math.min(right,Math.floor(-c/xC));
              if(left>right)continue;
              a+=xA*left;b+=xB*left;
            }
            let z=zc+a*dzA+b*dzB,r=rc+a*drA+b*drB,gr=gc+a*dgA+b*dgB,bl=bc+a*dbA+b*dbB,alpha=alc+a*dalA+b*dalB;
            const row=py*w;
            for(let px=x0+left,end=x0+right;px<=end;px++,a+=xA,b+=xB,z+=dzx,r+=drx,gr+=dgx,bl+=dbx,alpha+=dalx){
              if(a<0||b<0||a+b>1)continue;
              const at=row+px;
              if(z<depth[at]||z>nearDepth)continue;
              const dest=at<<2,da=pixels[dest+3]/255,out=alpha+(1-alpha)*da;
              if(out<=0)continue;
              const invOut=1/out,k2=da*(1-alpha);
              pixels[dest]=(r*alpha+pixels[dest]*k2)*invOut;
              pixels[dest+1]=(gr*alpha+pixels[dest+1]*k2)*invOut;
              pixels[dest+2]=(bl*alpha+pixels[dest+2]*k2)*invOut;
              pixels[dest+3]=255*out;
            }
          }
        }
      }
    }
    ctx.putImageData(buf.image,0,0);
    painted={model,revision:model.revision,appearance:model.appearance,camera:frame.key,clip:frame.nearDepth,dark:darkroom,smooth};
    return target;
  }
  return {prepare,render,hasGpuShadow:false};
}

function drawGround(ctx,frame,w,h,grid,model,useCpuShadow,darkroom,groundCache){
  if(groundCache){
    const dpr=ctx.getTransform().a||1;
    const cw=Math.max(1,Math.round(w*dpr)), ch=Math.max(1,Math.round(h*dpr));
    const gKey=cw+'|'+ch+'|'+frame.key+'|'+(grid?1:0)+'|'+(darkroom?1:0);
    if(groundCache.key!==gKey){
      if(groundCache.canvas.width!==cw||groundCache.canvas.height!==ch){
        groundCache.canvas.width=cw;groundCache.canvas.height=ch;
      }
      const gctx=groundCache.ctx;
      gctx.setTransform(cw/w,0,0,ch/h,0,0);
      paintBackdrop(gctx,frame,w,h,grid,darkroom);
      groundCache.key=gKey;
    }
    ctx.drawImage(groundCache.canvas,0,0,w,h);
  } else {
    paintBackdrop(ctx,frame,w,h,grid,darkroom);
  }
  if(useCpuShadow){
    const shadow=model.shadow,start=frame.p(shadow.ground(0,0)),endX=frame.p(shadow.ground(1,0)),endY=frame.p(shadow.ground(0,1));
    const n=shadow.size, scale=frame.scale;
    if(shadow.image){
      ctx.save();ctx.transform((endX[0]-start[0])/n,(endX[1]-start[1])/n,(endY[0]-start[0])/n,(endY[1]-start[1])/n,start[0],start[1]);
      ctx.filter='blur('+clamp(scale*.023,1.2,8)+'px)';ctx.globalAlpha=.95;ctx.drawImage(shadow.mask,0,0);
      ctx.filter='blur('+clamp(scale*.08,3,16)+'px)';ctx.globalAlpha=.47;ctx.drawImage(shadow.mask,0,0);ctx.restore();
    }
  }
}

function paintBackdrop(ctx,frame,w,h,grid,darkroom){
  const origin=frame.p([0,0,0]),scale=frame.scale;
  // Seamless photographic sweep: a cool overhead fall-off, a soft light pool under the
  // instrument and a gentle vignette. Colour-neutral so metal and optics read true.
  const sweep=ctx.createLinearGradient(0,0,0,h);
  if(darkroom){
    sweep.addColorStop(0,'#1b1a18');sweep.addColorStop(.55,'#131211');sweep.addColorStop(1,'#0c0b0a');
  } else {
    sweep.addColorStop(0,'#faf9f6');sweep.addColorStop(.5,'#f3f1eb');sweep.addColorStop(1,'#e8e4dc');
  }
  ctx.fillStyle=sweep;ctx.fillRect(0,0,w,h);
  const cx=clamp(origin[0],w*.2,w*.8),cy=clamp(origin[1],h*.35,h*.9);
  const pool=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*.62);
  if(darkroom){
    pool.addColorStop(0,'rgba(148,140,128,.09)');pool.addColorStop(.5,'rgba(108,102,94,.035)');pool.addColorStop(1,'rgba(0,0,0,0)');
  } else {
    pool.addColorStop(0,'rgba(255,254,251,.76)');pool.addColorStop(.45,'rgba(255,253,249,.28)');pool.addColorStop(1,'rgba(255,253,249,0)');
  }
  ctx.fillStyle=pool;ctx.fillRect(0,0,w,h);
  const vig=ctx.createRadialGradient(w*.5,h*.46,Math.min(w,h)*.35,w*.5,h*.5,Math.hypot(w,h)*.62);
  vig.addColorStop(0,'rgba(0,0,0,0)');vig.addColorStop(1,darkroom?'rgba(0,0,0,.44)':'rgba(48,42,34,.065)');
  ctx.fillStyle=vig;ctx.fillRect(0,0,w,h);
  if(grid){
    ctx.save();
    const reach=(w+h)/scale*2;
    const fall=Math.max(w,h)*.58;
    const grad=ctx.createRadialGradient(origin[0],origin[1],scale*.35,origin[0],origin[1],fall);
    if(darkroom){
      grad.addColorStop(0,'rgba(212,206,196,.10)');grad.addColorStop(.6,'rgba(186,180,170,.04)');grad.addColorStop(1,'rgba(176,170,160,0)');
    } else {
      grad.addColorStop(0,'rgba(68,62,54,.078)');grad.addColorStop(.6,'rgba(68,62,54,.032)');grad.addColorStop(1,'rgba(68,62,54,0)');
    }
    ctx.strokeStyle=grad;ctx.lineWidth=.6;ctx.beginPath();
    const count=Math.min(100,Math.ceil(reach/.32));
    for(let i=-count;i<=count;i++){
      const a=i*.32;
      const x1=frame.p([a,-reach,0]),x2=frame.p([a,reach,0]),y1=frame.p([-reach,a,0]),y2=frame.p([reach,a,0]);
      ctx.moveTo(...x1);ctx.lineTo(...x2);ctx.moveTo(...y1);ctx.lineTo(...y2);
    }
    ctx.stroke();ctx.restore();
  }
}

// Describe the existing live DOM to assistive technology without announcing every animation frame.
function describeScene(canvas,mode){
  canvas.dataset.renderer=mode;
  const bench=canvas.id==='apparatus',knowledge=canvas.id==='knCanvas';
  if(!bench&&!knowledge)return;
  const doc=canvas.ownerDocument,noteId=canvas.id+'-description';
  let note=doc.getElementById(noteId);
  if(!note){note=doc.createElement('span');note.id=noteId;canvas.after(note);}
  const staticMode=mode==='static';
  note.className='scene-render-description';
  note.hidden=!staticMode;
  if(staticMode){
    note.textContent=bench?'Canvas rendering is unavailable in this browser; showing default apparatus illustration. Live readings and concept lens update with the experiment.':'Canvas rendering is unavailable in this browser; showing schematic diagram. Diagrams and measurements update as you adjust conditions.';
  }else{
    const method=mode==='software'?'WebGL is unavailable; browser is using software 3D rendering. ':'3D model. ';
    note.textContent=method+(bench?'Use arrow keys to orbit and +/− to zoom. Use "View Readings" in bench navigation to inspect values and units.':'Use arrow keys to orbit. Adjust the model to compare changes in readings and the diagram below.');
  }
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-labelledby',bench?'experimentName':'knTopic knRigLabel');
  canvas.setAttribute('aria-describedby',bench?'experimentDescription '+noteId:noteId+' knRigNote');
  canvas.setAttribute('aria-details',bench?'readingsPanel principleLens':'knOutput knFigB');
}

// The simulation clock and measurements are independent of the graphics backend.
function staticScene(canvas){
  describeScene(canvas,'static');
  const doc=canvas.ownerDocument,knowledge=canvas.id==='knCanvas';
  let graphic,active=false;
  const disabledHere=[];
  if(knowledge){
    const target=doc.querySelector('#knFigB svg'),ns='http://www.w3.org/2000/svg';
    if(target){
      target.id='kn-current-principle';
      graphic=doc.createElementNS(ns,'svg');graphic.setAttribute('viewBox','0 0 480 200');
      const link=doc.createElementNS(ns,'use');link.setAttribute('href','#'+target.id);graphic.append(link);
    }
  }else if(canvas.id==='apparatus'){
    graphic=doc.createElement('img');graphic.alt='';graphic.decoding='async';
    for(const key of ['darkroomBtn','inspectPhoto']){const button=doc.getElementById(key);if(button&&!button.disabled){button.disabled=true;disabledHere.push(button);}}
  }
  if(graphic){graphic.classList.add('scene-render-poster');graphic.setAttribute('aria-hidden','true');canvas.after(graphic);}
  const idle=()=>{};
  return {
    async select(id){
      if(graphic&&!knowledge)graphic.src=photoUrl(id==='pendulum'?'pendulum-studio':id);
      active=true;return true;
    },
    dismiss(){graphic?.remove();for(const button of disabledHere)button.disabled=false;},
    render:idle,resize:idle,setActive:idle,orbitBy:idle,setZoom:idle,resetView:idle,
    focusPart:()=>false,project:()=>null,getView:()=>({zoom:1,minZoom:1,maxZoom:1,azimuth:0,elevation:0}),
    get ready(){return active;},get error(){return null;}
  };
}

function createScene3D(canvas){
  const ctx=context2D(canvas);
  if(!ctx)return staticScene(canvas);
  let surface=document.createElement('canvas'),gpu;
  try {gpu=gpuRenderer(surface);} catch {gpu=null;}
  let backend=gpu||softwareRenderer(surface=document.createElement('canvas')),fallback=null;
  if(!backend)return staticScene(canvas);
  describeScene(canvas,gpu?'webgl':'software');
  let serial=0,model=null,id='',args=null,frame=null,error=null,active=true,parked=false;
  const pointers=new Map();
  const groundCanvas=document.createElement('canvas');
  const groundCtx=context2D(groundCanvas);
  const groundCache=groundCtx?{canvas:groundCanvas,ctx:groundCtx,key:''}:null;
  let stageW=0,stageH=0;
  function syncStageSize(fromObserver=false){
    const prevW=stageW,prevH=stageH;
    const r=canvas.getBoundingClientRect?.();
    if(r&&r.width>0&&r.height>0){stageW=r.width;stageH=r.height;}
    else {stageW=canvas.clientWidth||0;stageH=canvas.clientHeight||0;}
    if(fromObserver&&active&&model&&args&&(Math.abs(stageW-prevW)>0.5||Math.abs(stageH-prevH)>0.5)) draw();
  }
  if(typeof ResizeObserver==='function') new ResizeObserver(()=>syncStageSize(true)).observe(canvas);

  // Target camera state (returned by getView for deterministic UI/tests) vs smoothly damped rendered state.
  const targetCam={zoom:1,azimuth:0,elevation:0,panX:0,panY:0,focus:null};
  const renderCam={zoom:1,azimuth:0,elevation:0,panX:0,panY:0,focus:null};
  const inertia={az:0,el:0};
  const damping={enabled:true,instant:false,state:new Map()};
  let inspectionDistance=null;
  let trackedParts=null,trackedRevision=-1,inputFrame=0,wheelSettle=0,animFrame=0,lastAnimTime=0;

  const prefersReducedMotion=()=>typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function getView(){return {zoom:targetCam.zoom,minZoom:MIN_ZOOM,maxZoom:MAX_ZOOM,azimuth:targetCam.azimuth,elevation:targetCam.elevation};}
  function notifyView(){
    if(typeof CustomEvent==='function'&&canvas.dispatchEvent)canvas.dispatchEvent(new CustomEvent('viewchange',{detail:getView()}));
  }
  let lastOrbitTime=-Infinity;
  function snapRenderCam(clearInertia=true){
    renderCam.zoom=targetCam.zoom;renderCam.azimuth=targetCam.azimuth;renderCam.elevation=targetCam.elevation;
    renderCam.panX=targetCam.panX;renderCam.panY=targetCam.panY;
    renderCam.focus=targetCam.focus?[...targetCam.focus]:null;
    if(clearInertia){inertia.az=0;inertia.el=0;}
  }
  function defaultCenter(){
    return model?model.defaultCenter:[0,0,0];
  }
  function stepCameraSpring(dt){
    if(prefersReducedMotion()){snapRenderCam();return false;}
    const alpha=1-Math.exp(-dt*13.5);
    let moving=false;
    if(!pointers.size&&(Math.abs(inertia.az)>0.01||Math.abs(inertia.el)>0.01)){
      targetCam.azimuth=((targetCam.azimuth+inertia.az*dt*60+180)%360+360)%360-180;
      targetCam.elevation=clamp(targetCam.elevation+inertia.el*dt*60,3-INITIAL_EL/DEG,83-INITIAL_EL/DEG);
      const decay=Math.exp(-dt*9.5);
      inertia.az*=decay;inertia.el*=decay;
      if(Math.abs(inertia.az)<0.01)inertia.az=0;
      if(Math.abs(inertia.el)<0.01)inertia.el=0;
      moving=true;
    }
    const lerpProp=(k,eps)=>{
      const diff=targetCam[k]-renderCam[k];
      if(Math.abs(diff)>eps){renderCam[k]+=diff*alpha;moving=true;}
      else renderCam[k]=targetCam[k];
    };
    lerpProp('zoom',0.0015);
    // Shortest angular path for azimuth
    let daz=((targetCam.azimuth-renderCam.azimuth+540)%360)-180;
    if(Math.abs(daz)>0.04){renderCam.azimuth=((renderCam.azimuth+daz*alpha+180)%360+360)%360-180;moving=true;}
    else renderCam.azimuth=targetCam.azimuth;
    lerpProp('elevation',0.04);
    lerpProp('panX',0.0006);
    lerpProp('panY',0.0006);

    const tgtFocus=targetCam.focus||defaultCenter();
    if(!renderCam.focus)renderCam.focus=[...tgtFocus];
    let fDist=0;
    for(let i=0;i<3;i++){
      const d=tgtFocus[i]-renderCam.focus[i];
      if(Math.abs(d)>0.0015){renderCam.focus[i]+=d*alpha;fDist+=Math.abs(d);}
      else renderCam.focus[i]=tgtFocus[i];
    }
    if(fDist>0)moving=true;
    else if(!targetCam.focus)renderCam.focus=null;
    return moving;
  }
  function kickAnimation(){
    if(!active||animFrame||typeof requestAnimationFrame!=='function')return;
    lastAnimTime=performance.now();
    const loop=now=>{
      animFrame=0;
      const dt=clamp((now-lastAnimTime)/1000,0.004,0.05);
      lastAnimTime=now;
      const camMoving=stepCameraSpring(dt);
      // Playback already owns one apparatus draw per frame. Its next image
      // sees this camera update without running the renderer a second time.
      const needleMoving=args?.[3]?.moving?false:draw(dt,camMoving);
      if(camMoving||needleMoving)animFrame=requestAnimationFrame(loop);
    };
    animFrame=requestAnimationFrame(loop);
  }
  function changed(fromGesture=false, smooth=false){
    if(fromGesture)inspectionDistance=null;
    if(!active){snapRenderCam();return;}
    if(smooth&&!prefersReducedMotion()){
      notifyView();kickAnimation();return;
    }
    if(fromGesture&&typeof requestAnimationFrame==='function'){
      snapRenderCam(false);
      if(!pointers.size){
        clearTimeout(wheelSettle);
        wheelSettle=setTimeout(()=>{wheelSettle=0;draw();},120);
      }
      if(!inputFrame)inputFrame=requestAnimationFrame(()=>{inputFrame=0;draw();notifyView();});
      return;
    }
    snapRenderCam();
    if(inputFrame){cancelAnimationFrame(inputFrame);inputFrame=0;}
    if(wheelSettle){clearTimeout(wheelSettle);wheelSettle=0;}
    draw();notifyView();
  }
  function resetView(smooth=false){
    trackedParts=null;trackedRevision=-1;inspectionDistance=null;inertia.az=0;inertia.el=0;
    Object.assign(targetCam,{zoom:1,azimuth:0,elevation:0,panX:0,panY:0,focus:null});
    changed(false,smooth&&Boolean(model));
  }
  function limitPan(value){return clamp(value,-Math.max(2.7,targetCam.zoom),Math.max(2.7,targetCam.zoom));}
  function setZoom(value,smooth=true){
    if(!Number.isFinite(value))return;
    const prior=targetCam.zoom;
    targetCam.zoom=clamp(value,MIN_ZOOM,MAX_ZOOM);
    targetCam.panX=limitPan(targetCam.panX*targetCam.zoom/prior);
    targetCam.panY=limitPan(targetCam.panY*targetCam.zoom/prior);
    changed(false,smooth);
  }
  function pan(dx,dy){
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    targetCam.panX=limitPan(targetCam.panX+dx/rect.width);
    targetCam.panY=limitPan(targetCam.panY+dy/rect.height);
  }
  function orbitBy(azimuthDegrees=0,elevationDegrees=0){
    if(!Number.isFinite(azimuthDegrees)||!Number.isFinite(elevationDegrees))return;
    inspectionDistance=null;
    targetCam.azimuth=((targetCam.azimuth+azimuthDegrees+180)%360+360)%360-180;
    targetCam.elevation=clamp(targetCam.elevation+elevationDegrees,3-INITIAL_EL/DEG,83-INITIAL_EL/DEG);
    const dragging=pointers.size>0;
    changed(dragging,!dragging);
  }
  function partCenter(parts){
    const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
    for(const node of parts){
      if(!node.shown)continue;
      for(const [index] of node.spec.parts){
        const g=model.geometry[index],m=node.world,center=transform(m,...g.center);
        for(let i=0;i<3;i++){
          const extent=(Math.abs(m[i])*g.size[0]+Math.abs(m[i+4])*g.size[1]+Math.abs(m[i+8])*g.size[2])*.5;
          low[i]=Math.min(low[i],center[i]-extent);high[i]=Math.max(high[i],center[i]+extent);
        }
      }
    }
    return Number.isFinite(low[0])?low.map((value,i)=>(high[i]+value)/2):null;
  }
  function focusPart(nodeNames,zoom,view){
    if(!model||!args||!Array.isArray(nodeNames)||!Number.isFinite(zoom))return false;
    const names=new Set(nodeNames),members=new Set(),parts=[];
    for(const node of model.order){
      if(!names.has(node.spec.name)&&!members.has(node.spec.parent))continue;
      members.add(node.spec.name);
      if(node.spec.parts.length)parts.push(node);
    }
    const center=partCenter(parts);
    if(!center)return false;
    trackedParts=parts;trackedRevision=model.revision;targetCam.focus=center;
    inspectionDistance=view?.[2]??null;
    if(view){
      targetCam.azimuth=view[0]-90-INITIAL_AZ/DEG;
      targetCam.elevation=view[1]-INITIAL_EL/DEG;
    }
    targetCam.panX=0;targetCam.panY=0;targetCam.zoom=clamp(zoom,MIN_ZOOM,MAX_ZOOM);
    inertia.az=0;inertia.el=0;
    changed(false,true);return true;
  }
  function zoomAt(factor,x,y,dx=0,dy=0){
    inertia.az=0;inertia.el=0;
    const rect=canvas.getBoundingClientRect(),prior=targetCam.zoom;
    targetCam.zoom=clamp(prior*factor,MIN_ZOOM,MAX_ZOOM);
    const ratio=targetCam.zoom/prior;
    const px=x-rect.left-rect.width*(.5+targetCam.panX),py=y-rect.top-rect.height*(.5+targetCam.panY);
    pan(dx+px*(1-ratio),dy+py*(1-ratio));changed(true);
  }
  if(canvas.style){canvas.style.touchAction='none';canvas.style.cursor='grab';}
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0 && e.button!==1)return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    inertia.az=0;inertia.el=0;
    snapRenderCam();
    canvas.style.cursor='grabbing';
    if(e.button===1)e.preventDefault();
  });
  canvas.addEventListener('pointermove',e=>{
    const last=pointers.get(e.pointerId);if(!last)return;
    const next={x:e.clientX,y:e.clientY};
    pointers.set(e.pointerId,next);
    if(pointers.size===2){
      const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1];
      const prior=Math.hypot(other.x-last.x,other.y-last.y),after=Math.hypot(other.x-next.x,other.y-next.y);
      if(prior>1&&after>1)zoomAt(after/prior,(other.x+last.x)/2,(other.y+last.y)/2,(next.x-last.x)/2,(next.y-last.y)/2);
    }else if(pointers.size===1){
      if(e.shiftKey||e.buttons===4){inertia.az=0;inertia.el=0;pan(next.x-last.x,next.y-last.y);changed(true);}
      else {
        const daz=(last.x-next.x)*.34, del=(next.y-last.y)*.29;
        lastOrbitTime=performance.now();
        inertia.az=inertia.az*0.45+daz*0.55;
        inertia.el=inertia.el*0.45+del*0.55;
        orbitBy(daz,del);
      }
    }
  });
  function release(e){
    if(pointers.delete(e.pointerId)&&!pointers.size){
      canvas.style.cursor='grab';
      const flick=e.type==='pointerup'&&performance.now()-lastOrbitTime<100;
      if(flick&&(Math.abs(inertia.az)>0.2||Math.abs(inertia.el)>0.2)&&
        canvas.ownerDocument.documentElement.dataset.labMotion!=='reduce'&&!prefersReducedMotion()){
        inertia.az=clamp(inertia.az,-6,6);inertia.el=clamp(inertia.el,-4,4);
        kickAnimation();
      } else {
        inertia.az=0;inertia.el=0;changed();
      }
    }
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,release);
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    const units=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
    zoomAt(Math.exp(clamp(-e.deltaY*units*.0014,-1.2,1.2)),e.clientX,e.clientY);
  },{passive:false});
  canvas.addEventListener('dblclick',e=>{
    e.preventDefault();
    resetView(true);
  });

  let playbackScale=1,previousFrame=0,slowFrames=0,goodFrames=0;
  // Anchor adaptive downscale to genuine slow frames (<38 fps) regardless of 60/120 Hz refresh,
  // and recover automatically back to full native MSAA resolution once frame pacing stabilizes.
  function motionResolution(moving){
    if(!moving){
      previousFrame=0;slowFrames=0;goodFrames=0;playbackScale=1;
    }else{
      const now=performance.now();
      if(previousFrame){
        const elapsed=now-previousFrame;
        if(elapsed>0&&elapsed<250){
          if(elapsed>26){
            slowFrames++;goodFrames=0;
            if(slowFrames>=6)playbackScale=.72;
          }else{
            slowFrames=Math.max(0,slowFrames-1);
            if(playbackScale<1&&elapsed<19){
              if(++goodFrames>=12){playbackScale=1;goodFrames=0;slowFrames=0;}
            }else if(playbackScale<1)goodFrames=0;
          }
        }
      }
      previousFrame=now;
    }
    return playbackScale;
  }

  function setActive(value,leaveWorkbench=false){
    if(!value&&leaveWorkbench&&!parked&&model){
      // Keep the current pose for a return visit; give GPU memory back on navigation.
      backend?.releaseModel?.();parked=true;
    }
    if(active===value)return;
    active=value;
    if(active){
      if(parked&&model)backend?.prepare(model);
      parked=false;syncStageSize();return;
    }
    if(animFrame)cancelAnimationFrame(animFrame);
    if(inputFrame)cancelAnimationFrame(inputFrame);
    clearTimeout(wheelSettle);
    animFrame=inputFrame=wheelSettle=0;
    previousFrame=0;slowFrames=0;goodFrames=0;playbackScale=1;
    pointers.clear();canvas.style.cursor='grab';snapRenderCam();
  }

  function draw(dt=0.016,cameraMoving=false){
    if(!active||fallback)return false;
    if(!stageW||!stageH)syncStageSize();
    const width=stageW,height=stageH;
    if(!width||!height)return false;
    const smooth=smoothRendering;
    const pixelRatio=Math.min(smooth?1.25:2,window.devicePixelRatio||1);
    const w=Math.max(1,Math.round(width*pixelRatio)),h=Math.max(1,Math.round(height*pixelRatio));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.setTransform(w/width,0,0,h/height,0,0);ctx.clearRect(0,0,width,height);
    if(!model||!args)return false;
    const [params,sample,pose,options]=args;
    const darkroom=Boolean(options?.darkroom);
    damping.instant=Boolean(options?.moving||options?.instant||prefersReducedMotion());
    const needleActive=poseModel(model,params,sample,pose,damping,dt,options?.annotations!==false);
    ensureShadowFit(model);
    if(trackedParts&&trackedRevision!==model.revision){
      targetCam.focus=partCenter(trackedParts)||targetCam.focus;
      if(options?.moving)renderCam.focus=targetCam.focus?[...targetCam.focus]:null;
      trackedRevision=model.revision;
    }
    const viewAligned=Math.abs(renderCam.azimuth-targetCam.azimuth)<.5&&Math.abs(renderCam.elevation-targetCam.elevation)<.5;
    frame=cameraFrame(model,width,height,renderCam,viewAligned?inspectionDistance:null);
    const cpuShadow=!backend.hasGpuShadow&&!smooth;
    if(cpuShadow)updateShadows(model);
    drawGround(ctx,frame,width,height,options?.grid!==false,model,cpuShadow,darkroom,groundCache);
    const moving=Boolean(options?.moving||pointers.size||wheelSettle||cameraMoving);
    const adaptive=motionResolution(moving);
    // Keep projected scales, dial labels and vectors on the sharp overlay canvas.
    // Only the underlying mesh and its shadow map use the cheaper pass.
    const scale=smooth?Math.min(adaptive,.76/(gpu?pixelRatio:1)):adaptive;
    const renderW=Math.max(1,Math.round((gpu?w:width)*scale)),renderH=Math.max(1,Math.round((gpu?h:height)*scale));
    const output=backend.render(model,frame,renderW,renderH,moving,darkroom,scale,smooth);
    ctx.drawImage(output,0,0,width,height);
    ctx.save();
    if(inspectionDistance==null&&renderCam.zoom<=4&&options?.annotations!==false){
      drawOverlay(ctx,frame.p,id,params,sample,{...options,darkroom,view:getView(),nodes:model.nodes});
    }
    if(inspectionDistance!=null&&darkroom&&options?.annotations!==false&&model.screenGraduations.length){
      drawScreenRule(ctx,model.nodes,model.screenGraduations,(node,x,y,z)=>frame.p(transform(node.world,x,y,z)));
    }
    if(options?.overlay)options.overlay(ctx,frame.p,model.nodes);
    ctx.restore();
    return needleActive;
  }

  async function select(next){
    if(fallback){
      ++serial;id=next;model=null;args=null;frame=null;error=null;damping.state.clear();
      return fallback.select(next);
    }
    const previous=id===next?model:null;
    if(model&&!parked)backend.releaseModel?.();
    parked=false;
    const ticket=++serial;id=next;model=null;error=null;args=null;frame=null;
    damping.state.clear();
    if(animFrame){cancelAnimationFrame(animFrame);animFrame=0;}
    resetView(false);
    try{
      // A fast second click can invalidate this request before decoding or uploading.
      // Cache only the active rig. Other rigs' vertex and CPU raster caches can be collected.
      await Promise.resolve();
      if(serial!==ticket)return false;
      let loaded=previous;
      if(!loaded){
        const raw=await readMesh(next);
        if(serial!==ticket)return false;
        loaded=loadModel(raw);
      }
      if(fallback)return fallback.select(next);
      model=loaded;backend.prepare(model);damping.state.clear();draw();return true;
    } catch(e) {
      if(serial===ticket){error=e;model=null;}
      return false;
    }
  }
  if(gpu){
    const gpuSurface=surface;
    gpuSurface.addEventListener('webglcontextlost',event=>{
      event.preventDefault();gpu=null;surface=document.createElement('canvas');backend=softwareRenderer(surface);
      if(!backend){fallback=staticScene(canvas);if(id)fallback.select(id);return;}
      describeScene(canvas,'software');if(model)backend.prepare(model);draw();
    });
    gpuSurface.addEventListener('webglcontextrestored',()=>{
      if(gpu)return;
      let restored;
      try{
        restored=gpuRenderer(gpuSurface);
        if(!restored)return;
        if(model)restored.prepare(model);
      }catch{return;}
      if(model)releaseSoftwareCaches(model);
      surface=gpuSurface;gpu=backend=restored;
      fallback?.dismiss();fallback=null;describeScene(canvas,'webgl');
      if(id&&!model){
        // The teacher may have selected a different rig while only its poster was available.
        const latestArgs=args;
        select(id);args=latestArgs;
      }else draw();
    });
  }
  return {
    select,setActive,setZoom,orbitBy,resetView,getView,focusPart,
    render(params,sample,pose,options={}){
      args=[params,sample,pose,options];
      const needleMoving=draw(options.dt||0.016);
      if(needleMoving&&!options.moving)kickAnimation();
    },
    resize:()=>{syncStageSize();draw();},project(name){const n=model?.nodes[name];return n&&frame?frame.p(transform(n.world,0,0,0)):null;},
    get ready(){return fallback?fallback.ready:!!model;},get error(){return error;}
  };
}

return {usesSmoothRendering, setSmoothRendering, createScene3D};
})();
