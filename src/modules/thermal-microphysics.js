modules["thermal-microphysics.js"]=(()=>{
// Equilibrium snapshots. Positions use the unfolded cube so even long measurements
// count every specular reflection, independent of render frame rate.
const R=8.314462618, molarMass=.0280134, amount=.01;
function thermalEnsemble(count=192){
  let seed=0x9bc13f25;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed+.5)/4294967296;}
  function normal(){return Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random());}
  const gas=Array.from({length:count},()=>({q:[random(),random(),random()],u:[normal(),normal(),normal()]}));
  for(let axis=0;axis<3;axis++){
    const mean=gas.reduce((s,p)=>s+p.u[axis],0)/count;
    const sd=Math.sqrt(gas.reduce((s,p)=>s+(p.u[axis]-mean)**2,0)/count);
    gas.forEach(p=>{p.u[axis]=(p.u[axis]-mean)/sd;});
  }
  return gas;
}
function gasMacro(T,V){
  const sigma=Math.sqrt(R*T/molarMass);
  return {sigma,rms:Math.sqrt(3)*sigma,P:amount*R*T/(V/1000),edge:Math.cbrt(V*1e-6)};
}
function folded(f){const r=f-2*Math.floor(f/2);return r<=1?r:2-r;}
function wallSample(gas,T,V,start,ms){
  const {sigma,edge}=gasMacro(T,V), dt=ms/1000;
  let hits=0,sumNormalSpeed=0;
  for(const particle of gas){
    for(let axis=0;axis<3;axis++){
      const v=particle.u[axis]*sigma, q=particle.q[axis]+v*start/edge;
      const n=Math.abs(Math.floor(q+v*dt/edge)-Math.floor(q));
      hits+=n;sumNormalSpeed+=n*Math.abs(v);
    }
  }
  const impulse=2*amount*molarMass*sumNormalSpeed/gas.length;
  return {hits,impulse,P:impulse/(6*edge*edge*dt)/1000};
}
// Heat per unit mass at constant pressure, relative to the beginning of melting.
function phaseState(h){
  if(h<0)return {T:300+h,S:1,L:0,G:0,name:'Solid'};
  if(h<80)return {T:300,S:1-h/80,L:h/80,G:0,name:h===0?'Melting point · Solid':'Solid–liquid coexistence'};
  if(h<280)return {T:300+(h-80)/2,S:0,L:1,G:0,name:h===80?'Melting point · Liquid':'Liquid'};
  if(h<580)return {T:400,S:0,L:1-(h-280)/300,G:(h-280)/300,name:h===280?'Boiling point · Liquid':'Liquid–gas coexistence'};
  return {T:400+(h-580),S:0,L:0,G:1,name:h===580?'Boiling point · Gas':'Gas'};
}
function thermalSnapshotValid(s){
  const bounded=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
  return Boolean(s&&typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).every(k=>['mode','T','V','h','time','win','sampleEnd'].includes(k))
    &&['gas','phase'].includes(s.mode)&&bounded(s.T,150,900)&&bounded(s.V,100,1100)&&bounded(s.h,-50,650)
    &&bounded(s.time,0,1e7)&&[.05,.5,5].includes(s.win)
    &&(s.sampleEnd===null||bounded(s.sampleEnd,s.win/1000-1e-12,s.time+1e-10)));
}

return {thermalEnsemble, gasMacro, folded, wallSample, phaseState, thermalSnapshotValid};
})();
