modules["thermal-figures.js"]=(()=>{
const {folded, gasMacro, phaseState}=modules["thermal-microphysics.js"];

const pine='#26655c',copper='#995031',ink='#243d40',muted='#506668';
function sheet(canvas){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
  const dpr=Math.min(1.5,window.devicePixelRatio||1);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
  const c=canvas.getContext('2d');if(!c)return null;
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  c.lineJoin='round';c.lineWidth=1;c.font='12px system-ui,sans-serif';c.textBaseline='middle';c.textAlign='left';
  return {w,h,c};
}
function stroke(c,coordinates,color,width=1){
  c.beginPath();
  coordinates.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function dot(c,x,y,r,color,ring){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  if(ring){c.strokeStyle='#64391b';c.lineWidth=1;c.beginPath();c.arc(x,y,r+2.2,0,2*Math.PI);c.stroke();}
}
function thermalChamber(canvas,state,gas){
  const setup=sheet(canvas);if(!setup)return;
  const {c,w,h}=setup,mode=state.mode;
  const flat=window.matchMedia('(prefers-reduced-motion: reduce)').matches||w<320||document.getElementById('smoothOpt')?.checked;
  const grow=mode==='phase'?1:Math.cbrt(state.V/1100);
  const span=Math.min(w*.68,h*1.0)*grow,height=Math.min(h*.65,span*.7);
  const depth=flat?0:Math.min(w*.14,h*.20)*grow;
  const left=(w-span-depth)/2,top=(h-height+depth*.53)/2;
  const P=(x,y,z)=>[left+x*span+z*depth,top+(1-y)*height-z*depth*.53];
  const face=(pts,fill)=>{c.fillStyle=fill;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
  face([P(0,0,0),P(1,0,0),P(1,0,1),P(0,0,1)],'#c4d4d3');
  face([P(0,0,1),P(1,0,1),P(1,1,1),P(0,1,1)],'#e9f0ee');
  if(!flat)face([P(0,0,0),P(0,0,1),P(0,1,1),P(0,1,0)],'#d9e6e3');
  for(let j=0;j<=4;j++){stroke(c,[P(j/4,0,1),P(j/4,1,1)],'#d6e2df');stroke(c,[P(0,j/4,1),P(1,j/4,1)],'#d6e2df');}
  const frame=z=>[P(0,0,z),P(1,0,z),P(1,1,z),P(0,1,z),P(0,0,z)];
  stroke(c,frame(1),'#85a29f');
  if(!flat)for(const [x,y] of [[0,0],[1,0],[0,1],[1,1]])stroke(c,[P(x,y,0),P(x,y,1)],'#9bb0ad');
  const dots=[];
  if(mode==='gas'){
    const {edge,sigma}=gasMacro(state.T,state.V),limit=flat?64:112;
    for(let i=0;i<limit;i++){
      const p=gas[i],xyz=p.q.map((q,a)=>folded(q+p.u[a]*sigma*state.time/edge));
      dots.push({xyz,col:i===0?copper:pine,mark:i===0});
    }
  }else{
    const f=phaseState(state.h);
    for(let i=0;i<72;i++){
      // A stable rank makes the same numbered particles change phase on heating and cooling.
      const p=gas[i],rank=((i*31+13)%72+.5)/72,gasPhase=rank<f.G,solid=rank>=1-f.S;
      const t=state.time,k=Math.sqrt(f.T/300),j=i%9,row=Math.floor(i/9);
      let xyz;
      if(solid)xyz=[.10+j*.10+.010*k*Math.sin(t*5.2+i),.055+row*.064+.010*k*Math.cos(t*6.4+i),.5+.008*Math.sin(t*5.6+i)];
      else if(gasPhase)xyz=p.q.map((q,a)=>.018+.964*folded(q+p.u[a]*(t*.29)*k));
      else xyz=[.045+.91*folded(p.q[0]+.13*t*k*p.u[0]+.09*Math.sin(i+t*.7)),.04+.47*folded(p.q[1]+.105*t*k*p.u[1]+.09*Math.cos(i+t*.5)),.08+.84*folded(p.q[2]+.09*t*k*p.u[2])];
      dots.push({xyz,col:i===0?copper:solid?'#456076':gasPhase?'#397c6a':'#388594',mark:i===0});
    }
  }
  if(!flat)dots.sort((a,b)=>b.xyz[2]-a.xyz[2]);
  for(const {xyz,col,mark} of dots){
    const [x,y]=P(...xyz);dot(c,x,y,mark?4.4:flat?2.3:2.15+1.05*(1-xyz[2]),col,mark);
  }
  stroke(c,frame(0),'#557977',1.2);
}
function thermalGraph(canvas,state,gas){
  const setup=sheet(canvas);if(!setup)return;
  const {c,w,h}=setup,left=w<350?45:52,top=16,right=w-15,bottom=h-28;
  c.fillStyle=muted;
  if(state.mode==='gas'){
    const {sigma}=gasMacro(state.T,state.V),bw=125,binCount=16,maxV=bw*binCount;
    let bins=Array(binCount).fill(0);
    for(const p of gas){const b=Math.floor(Math.hypot(...p.u)*sigma/bw);if(b<binCount)bins[b]++;}
    const density=v=>Math.sqrt(2/Math.PI)*(v/sigma)**2*Math.exp(-.5*(v/sigma)**2)/sigma;
    const yMax=Math.ceil(Math.max(...bins.map(n=>n/gas.length),density(Math.SQRT2*sigma)*bw)*10)/10||.1;
    const X=v=>left+v/maxV*(right-left),Y=f=>bottom-f/yMax*(bottom-top);
    for(let k=0;k<=2;k++){
      const value=yMax*k/2,y=Y(value);stroke(c,[[left,y],[right,y]],'#d7e0de');c.fillStyle=muted;c.textAlign='right';c.fillText(Math.round(100*value)+'%',left-5,y);
    }
    bins.forEach((n,i)=>{const x=X(i*bw),y=Y(n/gas.length);c.fillStyle='#8cb9af';c.fillRect(x+1,y,Math.max(1,X(bw)-X(0)-2),bottom-y);});
    const curve=Array.from({length:101},(_,i)=>{const v=i*maxV/100;return [X(v),Y(density(v)*bw)];});stroke(c,curve,pine,2);
    c.textAlign='center';c.fillStyle=muted;for(const v of [0,500,1000,1500,2000])c.fillText(String(v),Math.min(right-5,X(v)),bottom+13);
  }else{
    const X=q=>left+(q+50)/700*(right-left),Y=t=>bottom-(t-245)/235*(bottom-top);
    c.textAlign='right';for(const K of [250,300,400,470]){const y=Y(K);stroke(c,[[left,y],[right,y]],'#d7e0de');c.fillStyle=muted;c.fillText(String(K),left-5,y);}
    const bends=[-50,0,80,280,580,650];stroke(c,bends.map(x=>[X(x),Y(phaseState(x).T)]),pine,2.4);
    c.textAlign='center';c.fillStyle=muted;for(const v of [-50,80,280,580])c.fillText(String(v),X(v),bottom+13);
    dot(c,X(state.h),Y(phaseState(state.h).T),4.5,copper,true);
  }
  stroke(c,[[left,top],[left,bottom],[right,bottom]],ink);
}

return {thermalChamber, thermalGraph};
})();
