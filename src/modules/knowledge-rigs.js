modules["knowledge-rigs.js"]=(()=>{
// Normalized textbook quantities position moving assemblies in their own Blender local frames.
const tau=2*Math.PI;
const xPos=n=>(n-.5)*2.6;
const zPos=n=>.45+n*1.10;
const needle=(n,b)=>{n.Needle.rotation.y=(b-.5)*130*Math.PI/180;};
const rigNames={track:'Dual-Track Carts',fall:'Vertical Drop Scale',force:'Vector Turntable',rotor:'Radial Turntable',orbit:'Orbital Apparatus',slope:'Inclined Track',projectile:'Motion Tracer Frame',pendulum:'Pendulum Stand',spring:'Spring Force Stand',wave:'Mechanical Wave Demonstrator',optics:'Optical Bench',plates:'Parallel-Plate Apparatus',circuit:'Dial & Pointer Meter',coil:'Coil & Galvanometer',gas:'Piston & Pressure Gauge',particles:'Microscopic Particle Model',levels:'Energy-Level Rack',measure:'Dual-Vernier Scale',plot:'XY Coordinate Plotter'};
function poseRig(n,p){
  const {a,b,type}=p;
  switch(type){
    case 'track':case 'measure':n.A.position.x=(a-.5)*2.44;n.B.position.x=(b-.5)*2.44;break;
    case 'fall':n.A.position.z=.50+1.28*a;n.B.position.z=.50+1.28*b;break;
    case 'force':
      n.Arm.rotation.z=tau*a;n.Vector.scale.x=Math.max(.001,1.30*b);n.Vector.visible=b>.001;break;
    case 'rotor':case 'orbit':{
      const r=.32+.80*b;n.Arm.rotation.z=tau*a;n.Radius.scale.x=r;n.Orbiter.position.x=r;
      n.Orbit.scale.x=n.Orbit.scale.y=r;break;
    }
    case 'slope':n.Incline.rotation.y=-a*Math.PI/3;n.A.position.x=.22+2.25*b;break;
    case 'projectile':n.A.position.x=xPos(a);n.A.position.z=zPos(b);break;
    case 'pendulum':case 'spring':{
      const spring=type==='spring',length=.48+.89*(spring?a:b);
      n.Length.scale.z=length;n.Mass.position.z=-1.04*length;
      n.Pivot.rotation.y=spring?0:-(a-.5)*Math.PI*2/3;
      if(spring)n.Mass.scale.x=n.Mass.scale.y=.73+.49*b;
      break;
    }
    case 'wave':for(let i=0;i<23;i++)n['Bead'+i].position.z+=.33*b*Math.sin(tau*(i/16-a));break;
    case 'optics':{
      const angle=(a-.5)*Math.PI/3;
      n.Lamp.rotation.z=angle;n.Screen.position.x=.30+b;
      n.Beam.scale.x=(n.Screen.position.x-.033-n.Lamp.position.x)/Math.cos(angle)-.40;break;
    }
    case 'plates':{
      const d=.10+.86*a;n.Left.position.x=-d;n.Right.position.x=d;
      for(let i=0;i<8;i++)for(const side of ['Left','Right'])n[side+'Charge'+i].visible=i<Math.round(b*8);
      break;
    }
    case 'circuit':n.Knob.rotation.y=(a-.5)*Math.PI*1.48;needle(n,b);break;
    case 'coil':n.Magnet.position.x=-.79+1.04*a;needle(n,b);break;
    case 'gas':n.Piston.position.z=.53+1.10*a;needle(n,b);break;
    case 'particles':{
      const d=.17+.29*a;
      for(let i=0;i<18;i++){
        const pt=n['Atom'+i].position;
        pt.x=((i%3)-1)*1.6*d;pt.y=((Math.floor(i/3)%3)-1)*d;pt.z=.52+Math.floor(i/9)*d;
      }
      n.Tracer.position.x=xPos(b);n.Tracer.position.y=-.56;n.Tracer.position.z=.55;break;
    }
    case 'levels':n.A.position.x=-.52;n.A.position.z=.42+a*1.15;n.B.position.x=.85;n.B.position.z=.42+b*1.15;break;
    case 'plot':n.CrossX.position.x=xPos(a);n.CrossY.position.z=zPos(b);n.Point.position.x=xPos(a);n.Point.position.z=zPos(b);break;
  }
}
function makeRigOverlay(topic){
  if(topic.rig.type!=='plot')return undefined;
  const {spec,rig}=topic,n=Math.min(64,Math.max(1,Math.round((spec.max-spec.min)/spec.step)));
  const points=[];
  for(let i=0;i<=n;i++){
    const x=Math.min(spec.max,spec.min+Math.round((spec.max-spec.min)*i/(n*spec.step))*spec.step);
    const {a,b}=rig.pose(x,spec.calc(x),spec);
    points.push([xPos(a),.015,zPos(b)]);
  }
  return (ctx,project)=>{
    const o=project([0,0,0]),r=project([1,0,0]),u=project([0,0,1]);
    if((r[0]-o[0])*(u[1]-o[1])-(r[1]-o[1])*(u[0]-o[0])>=0)return;
    ctx.strokeStyle='#226a57';ctx.lineWidth=2;ctx.fillStyle='#226a57';
    if(n<10){for(const p of points){const [x,y]=project(p);ctx.beginPath();ctx.arc(x,y,2,0,tau);ctx.fill();}}
    else{ctx.beginPath();points.forEach((p,i)=>{const pt=project(p);if(i)ctx.lineTo(...pt);else ctx.moveTo(...pt);});ctx.stroke();}
  };
}

return {rigNames, poseRig, makeRigOverlay};
})();
