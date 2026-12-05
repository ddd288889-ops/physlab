modules["front-dial.js"]=(()=>{
// Front projections follow the engraved marks in blender/analog_ohm.py, electricity.py and light_heat.py.
const {mark, line, label}=modules["insight-draw.js"];

const ohmTicks=[0,.1,.2,.25,.3,.4,.5,.6,.7,.75,.8,.9,1,1.1,1.2,1.35,1.5,1.7,2,2.25,2.5,3,3.5,4,5,6,7.5,10,15,20,30,50,Infinity];
const ohmNumbers=new Set([0,.5,.75,1.5,3,5,10,Infinity]);
const ink='#24332e',jade='#236156',amber='#ad442e';
const names={analogOhm:'Analog Ohmmeter',emf:'Cell EMF & Internal Resistance',boyle:'Isothermal Gas'};
const fmt=(v,n=2)=>Number(v.toFixed(n)).toString();
const ohmFraction=r=>r===Infinity?0:1.5/(1.5+r);
const engraving=v=>v===Infinity?'∞':String(v);
function linear(id,title,unit,value,min,max,step,span,major,guidance){
  return {id,title,unit,value,min,max,step,span,major,guidance,
    fraction:(value-min)/(max-min),digits:unit==='mL'?0:unit==='kPa'?2:3};
}
function frontDials(kind,p,s) {
  if(kind==='emf')return [
    linear('voltage','Terminal Voltmeter','V',s.voltage,0,5,.2,48,5,'Read the potential difference across the external circuit.'),
    linear('current','Main-Loop Ammeter','A',s.current,0,4,.2,48,5,'Read the current supplied by the cell.')
  ];
  if(kind==='boyle')return [
    linear('pressure','Absolute Pressure Gauge','kPa',s.pressure,0,180,7.5,65,4,'Zeroed at vacuum; the reading is already absolute pressure.'),
    linear('volume','Plunger Volume Scale','mL',p.volume,200,800,25,0,4,'Align your eye level with the gas-facing lower face of the plunger. Reads barrel volume only, excluding tubing dead volume.')
  ];
  if(kind!=='analogOhm')return [];
  let value=s.indicated;
  if(p.connection===1)value=s.physZeroed&&!s.overrange?0:null;
  return [{id:'ohm',title:'Ohmmeter Scale Reading',unit:'kΩ',value,span:56,
    fraction:s.divisions/30,multiplier:s.multiplier,dialScale:s.dialScale,overrange:s.overrange,connection:p.connection,
    guidance:value===null?(s.overrange?'Needle has passed the right-hand 0 Ω mark. Increase the zero-adjust resistance, short the leads to re-zero, and measure again.':'This range is not zeroed. Short the test leads to adjust zero before measuring resistance.'):
      value===Infinity?'Leads are open; needle rests at the far left.':
      p.connection===1?'With leads shorted, the needle is within the zero-adjust tolerance.':
      'Read the outer kΩ arc first, then multiply by the selected range. The inner 0–30 scale shows galvanometer deflection only.'}];
}
function txt(g,x,y,text,size=13,fill=ink,extra={}) {
  label(g,x,y,text,{'text-anchor':'middle','font-family':'system-ui, sans-serif','font-size':size,fill,...extra});
}
function tip(span,f,r){
  const a=(2*f-1)*span*Math.PI/180;
  return [160+r*Math.sin(a),177-r*Math.cos(a)];
}
function arc(g,span,r,color,width=1.2,lo=0,hi=1){
  const a=tip(span,lo,r),b=tip(span,hi,r);
  mark(g,'path',{d:'M '+a.join(' ')+' A '+r+' '+r+' 0 0 1 '+b.join(' '),fill:'none',stroke:color,'stroke-width':width});
}
function tick(g,span,f,inner,outer,color,width){
  const a=tip(span,f,inner),b=tip(span,f,outer);
  line(g,...a,...b,{stroke:color,'stroke-width':width});
}
function textAt(g,span,f,r,text,size,color){const a=tip(span,f,r);txt(g,a[0],a[1]+4,text,size,color);}
function nearIndex(view) {
  if(view.id==='ohm') {
    const sorted=[...ohmTicks].reverse();
    for(let i=0;i<sorted.length;i++) {
      const f=ohmFraction(sorted[i]);
      if(Math.abs(view.fraction-f)<1e-8)return {exact:sorted[i]};
      if(f>view.fraction&&i)return {a:sorted[i-1],b:sorted[i],fraction:(view.fraction-ohmFraction(sorted[i-1]))/(f-ohmFraction(sorted[i-1]))};
    }
    return {};
  }
  const u=(view.value-view.min)/view.step,n=Math.round(u);
  if(Math.abs(n-u)<1e-8)return {exact:view.min+n*view.step};
  const a=view.min+Math.floor(u)*view.step;
  return {a,b:a+view.step,fraction:u-Math.floor(u)};
}
function markPosition(v) {
  if(v.overrange)return 'Needle has passed the right-hand zero mark.';
  const q=nearIndex(v);
  if('exact' in q)return 'Pointer aligns directly with the '+engraving(q.exact)+' mark.';
  const location=q.fraction<.2?'close to the earlier mark':q.fraction>.8?'close to the later mark':q.fraction<.4?'before the midpoint':q.fraction>.6?'past the midpoint':'near the midpoint';
  return 'Pointer lies between '+engraving(q.a)+' and '+engraving(q.b)+', '+location+'.';
}
function face(svg,v){
  if(v.id==='volume'){
    svg.setAttribute('viewBox','0 0 320 223');
    const y=level=>200-level*.205,edge=y(v.value);
    mark(svg,'rect',{x:62,y:14,width:93,height:186,rx:4,fill:'#f4f5ec',stroke:'#5a7067','stroke-width':2});
    mark(svg,'rect',{x:64,y:edge,width:89,height:200-edge,fill:'#d5e8e2'});
    mark(svg,'rect',{x:103,y:8,width:12,height:edge-15,fill:'#a4ada9',stroke:'#57675e'});
    mark(svg,'rect',{x:64,y:edge-7,width:89,height:7,fill:ink});
    line(svg,147,edge,193,edge,{stroke:amber,'stroke-dasharray':'3 2','stroke-width':1.3});
    line(svg,179,y(800),179,y(200),{stroke:ink});
    for(let i=0;i<=24;i++){
      const level=200+25*i,yy=y(level),major=i%4===0;
      line(svg,179,yy,major?194:187,yy,{stroke:ink,'stroke-width':major?1.6:1});
      if(major)txt(svg,202,yy+4,String(level),13,ink,{'text-anchor':'start'});
    }
    txt(svg,208,20,'mL',14);txt(svg,160,216,'Sight horizontally along lower plunger face',12,jade);
    return;
  }
  svg.setAttribute('viewBox','0 0 320 197');
  const ohm=v.id==='ohm',radius=141;
  arc(svg,v.span,radius,ink);
  if(ohm) {
    arc(svg,v.span,radius,amber,2.1,1.003,1.035);
    arc(svg,v.span,117,jade);
    for(const r of ohmTicks){
      const f=ohmFraction(r),major=ohmNumbers.has(r);
      tick(svg,v.span,f,major?129:134,radius+1,ink,major?1.75:1);
      if(major)textAt(svg,v.span,f,160,engraving(r),14,ink);
    }
    for(let div=0;div<=30;div++) {
      const major=div%5===0;
      tick(svg,v.span,div/30,major?108:113,117,jade,major?1.35:.85);
      if(major)textAt(svg,v.span,div/30,97,String(div),12.5,jade);
    }
    txt(svg,160,140,'kΩ   ×'+v.multiplier,14);
  }else{
    const count=Math.round((v.max-v.min)/v.step);
    for(let i=0;i<=count;i++){
      const major=i%v.major===0;
      tick(svg,v.span,i/count,major?127:134,radius,ink,major?1.8:1);
      if(major)textAt(svg,v.span,i/count,v.id==='pressure'?111:160,fmt(v.min+i*v.step),14,ink);
    }
    txt(svg,160,132,v.unit,20);
  }
  const f=Math.min(1.035,Math.max(0,v.fraction)),a=tip(v.span,f,radius),base=tip(v.span,f,-7);
  line(svg,...base,...a,{stroke:amber,'stroke-width':1.9,'stroke-linecap':'round'});
  mark(svg,'circle',{cx:160,cy:177,r:4.3,fill:'#a47d3a',stroke:ink,'stroke-width':1.2});
}
function reference(v){
  if(v.id==='ohm') {
    if(v.value===null)return 'Invalid reading. '+v.guidance;
    if(v.value===Infinity)return 'Reference reading: ∞. '+v.guidance;
    if(v.connection===1)return 'Shorted reference: 0 kΩ. '+v.guidance;
    const advice=v.dialScale>50?'Needle is in the crowded high-resistance end; only a rough range can be judged.'+(v.multiplier<100?' Try a higher multiplier and re-zero.':''):
      v.dialScale<.1&&v.multiplier>1?'Needle is very close to 0 Ω; try a lower multiplier and re-zero.':'Ohm scale spacing is nonlinear; interpolate carefully between adjacent marks.';
    return 'Model reading ≈ '+fmt(v.value,3)+' kΩ (outer arc ≈ '+fmt(v.dialScale,3)+' kΩ × '+v.multiplier+'). '+markPosition(v)+' '+advice;
  }
  const example=v.id==='voltage'||v.id==='current'?' If resolving to half a division, '+fmt(Math.round(v.value*10)/10)+' '+v.unit+' is reasonable.':
    v.id==='pressure'?' If resolving to thirds of a division, '+fmt(Math.round(v.value/2.5)*2.5)+' kPa is reasonable.':'';
  return v.step+' '+v.unit+' per division. '+markPosition(v)+example+' Model reference: '+fmt(v.value,v.digits)+' '+v.unit+'. '+v.guidance;
}
function mountFrontDial(panel,showModal,readState){
  const doc=panel.ownerDocument,button=doc.createElement('button');
  button.type='button';button.className='frontdial-open sub-button';button.textContent='Front-View Reading';button.hidden=true;
  panel.querySelector('.record-actions').append(button);
  let kind='';
  button.addEventListener('click',()=>{
    if(!names[kind])return;
    showModal('Front-View Reading · '+names[kind],'<section class="frontdial"><p>This reading is frozen. Make your own estimate first, then compare against the scale and model value.</p><div class="frontdial-tabs" role="group" aria-label="Select instrument to read"></div><svg role="img"></svg><form><label><span class="frontdial-prompt"></span><input name="estimate" type="text" inputmode="decimal" autocomplete="off" required></label><div class="frontdial-special" hidden></div><button class="sub-button" type="submit">Check Scale</button></form><p class="frontdial-result" role="status" aria-live="polite"></p></section>');
    const {p,s}=readState(),views=frontDials(kind,p,s),root=doc.querySelector('#modalContent .frontdial');
    const tabs=root.querySelector('.frontdial-tabs'),svg=root.querySelector('svg'),form=root.querySelector('form'),input=form.elements.estimate;
    const special=root.querySelector('.frontdial-special'),answer=root.querySelector('.frontdial-result');
    const tries=new Map();let active;
    for(const value of ['∞','Invalid reading']){
      const b=doc.createElement('button');b.type='button';b.className='sub-button';b.textContent=value;
      b.onclick=()=>{input.value=value;input.dispatchEvent(new Event('input'));input.focus();};special.append(b);
    }
    function present(v){
      active=v;
      const state=tries.get(v.id)||{input:'',feedback:''};tries.set(v.id,state);
      for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.dial===v.id));
      svg.replaceChildren();face(svg,v);
      svg.setAttribute('aria-label',v.title+' front view. '+(v.id==='ohm'?'Outer arc in kΩ, multiplier ×'+v.multiplier+'. ':'')+markPosition(v));
      root.querySelector('.frontdial-prompt').textContent=v.title+' · Your estimate ('+v.unit+')';
      input.value=state.input;input.setCustomValidity('');special.hidden=v.id!=='ohm';answer.textContent=state.feedback;
    }
    for(const v of views){
      const b=doc.createElement('button');b.type='button';b.className='sub-button';b.textContent=v.title;b.dataset.dial=v.id;
      b.onclick=()=>present(v);tabs.append(b);
    }
    if(views.length===1)tabs.hidden=true;
    input.addEventListener('input',()=>{input.setCustomValidity('');const state=tries.get(active.id);state.input=input.value;state.feedback='';answer.textContent='';});
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const v=active,text=input.value.trim(),numeric=/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)&&Number.isFinite(Number(text));
      const infinity=text==='∞',invalid=text==='Invalid reading';
      if(!numeric&&!(v.id==='ohm'&&(infinity||invalid))){
        input.setCustomValidity(v.id==='ohm'?'Enter a non-negative number, or choose ∞ or Invalid reading.':'Enter a non-negative number using a decimal point.');input.reportValidity();return;
      }
      const feedback='Your estimate: '+text+(numeric?' '+v.unit:'')+'. '+reference(v);
      tries.get(v.id).feedback=feedback;answer.textContent=feedback;
    });
    present(views[0]);
  });
  return {select(id){kind=id;button.hidden=!names[id];}};
}

return {frontDials, mountFrontDial};
})();
