modules["fringe-eyepiece.js"]=(()=>{
const {sampleDoubleSlit, wavelengthFromSpacing, interferenceIntensity}=modules["slit-physics.js"];
const {spectrum}=modules["optical-screen.js"];
// The source of the optical spacing is the same model used to pose the Blender screen.
const {lightHeat}=modules["light-heat.js"];
const {workshopStep, setWorkshopStep}=modules["workshop-step.js"];

const division=.01;
const drumDivisions=50;
const halfField=3.5;
const left=26,right=534,width=right-left,center=(left+right)/2;
const svgNS='http://www.w3.org/2000/svg';
let viewCount=0;

const centeredOrder=order=>Math.abs(order-Math.round(order))<=1/12;

function fringeMeasurement(a,b,intervals,params){
  if(!Number.isFinite(a)||!Number.isFinite(b)||a===b||!Number.isInteger(intervals)||intervals<1||intervals>99)return null;
  const spacing=Math.abs(b-a)/intervals;
  const wavelength=wavelengthFromSpacing(spacing,params.gap,params.distance);
  const expected=sampleDoubleSlit(params,0).spacing;
  const offsets=[a/expected,b/expected],orders=offsets.map(Math.round);
  const centered=offsets.every(centeredOrder);
  return {spacing,wavelength,error:(wavelength/params.wavelength-1)*100,centered,
    nearestIntervals:Math.abs(orders[1]-orders[0]),readingBound:1000*division*params.gap/(intervals*params.distance)};
}
function validFringeRecord(value){
  if(!value||typeof value!=='object'||!value.params)return false;
  for(const field of lightHeat.doubleSlit.params){
    const x=value.params[field.key],tick=(x-field.min)/field.step;
    if(!Number.isFinite(x)||x<field.min-1e-8||x>field.max+1e-8||Math.abs(tick-Math.round(tick))>1e-7)return false;
  }
  const current=optic(value.params),limit=fieldLimit(current);
  const allowed=x=>Number.isFinite(x)&&Math.abs(x)<=limit+1e-8&&Math.abs(x/division-Math.round(x/division))<1e-7;
  if(!allowed(value.a)||!allowed(value.b))return false;
  const expected=fringeMeasurement(value.a,value.b,value.intervals,current);
  if(!expected||expected.centered!==value.centered||expected.nearestIntervals!==value.nearestIntervals)return false;
  return ['spacing','wavelength','error','readingBound'].every(k=>Number.isFinite(value[k])&&
    Math.abs(value[k]-expected[k])<=1e-7*Math.max(1,Math.abs(expected[k])));
}
function fieldLimit(s){return Math.ceil(halfField*s.spacing/division)*division;}
function fixed(v,n){return (Math.abs(v)<.5*10**-n?0:v).toFixed(n);}
function optic(p){
  return {wavelength:p.wavelength,gap:p.gap,distance:p.distance,spacing:sampleDoubleSlit(p,0).spacing};
}
function opticsLabel(s){return s.wavelength+' nm · Slit sep. '+fixed(s.gap,2)+' mm · Screen dist. '+fixed(s.distance,2)+' m';}
function svgNode(name,attrs,text){
  const el=document.createElementNS(svgNS,name);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));
  if(text!==undefined)el.textContent=text;
  return el;
}
function add(parent,name,attrs,text){const el=svgNode(name,attrs,text);parent.append(el);return el;}
function graduations(span){
  const base=10**Math.floor(Math.log10(span/6));
  return [1,2,5,10].map(x=>x*base).find(x=>span/x<=9);
}
function paintSpectrum(defs,id,s,span){
  const color=spectrum(s.wavelength),period=width*s.spacing/span;
  const gradient=add(defs,'linearGradient',{id:id+'-light'});
  // Equal coherent slits in the paraxial limit: intensity = Imax cos²(πx/Δx).
  // Display gamma affects the colour on the screen, not the positions of extrema.
  for(let i=0;i<=32;i++){
    const level=interferenceIntensity(Math.PI*i/32)**(1/2.2);
    const rgb=color.map((channel,k)=>Math.round([10,16,22][k]+(243*channel)*level));
    add(gradient,'stop',{offset:i/32,'stop-color':'rgb('+rgb.join(',')+')'});
  }
  const pattern=add(defs,'pattern',{id,patternUnits:'userSpaceOnUse',x:center,y:0,width:period,height:124});
  add(pattern,'rect',{x:0,y:0,width:period,height:124,fill:'url(#'+id+'-light)'});
}
function mountFringeEyepiece(root,{onRecord}={}){
  const prefix='fringe-scope-'+(++viewCount);
  root.classList.add('fringe-eyepiece');
  root.hidden=true;
  root.innerHTML='<details><summary>Micrometer Eyepiece<span>Double-Slit Wavelength Measurement</span></summary><div class="fringe-inner">'+workshopStep+'<figure><svg class="fringe-field" viewBox="0 0 560 149" role="img" aria-label="Double-slit interference fringes and millimeter scale"></svg><figcaption></figcaption></figure><div class="fringe-travel"><label>Eyepiece Position <input data-f="read" type="number" inputmode="decimal" step=".01" aria-label="Eyepiece position in millimeters"> mm</label><div class="fringe-drive"><button type="button" data-f="less" aria-label="Move eyepiece left one division">−</button><input type="range" step=".01" aria-label="Slide micrometer eyepiece"><button type="button" data-f="more" aria-label="Move eyepiece right one division">+</button></div><div class="fringe-drum"><svg viewBox="0 0 320 49" role="img" aria-label="Micrometer drum graduations"></svg><small>Lead screw advances 0.50 mm per turn; 50 drum divisions = 0.01 mm each. Zero is at the central bright fringe, positive to the right.</small></div></div><div class="fringe-sample"><button type="button" data-f="a">Mark A</button><output data-f="valA" aria-label="Position A">—</output><button type="button" data-f="b">Mark B</button><output data-f="valB" aria-label="Position B">—</output><label>Intervals <input data-f="count" type="number" inputmode="numeric" value="5" min="1" max="99" step="1"></label></div><p class="fringe-result" role="status" aria-live="polite"></p><div class="fringe-save" hidden><button data-f="save" type="button">Save Measurement</button> <small data-f="saved" role="status"></small></div><div class="fringe-ref"><button data-f="freeze" type="button">Lock Reference Fringes</button><button data-f="clear" type="button" hidden>Clear Reference</button><span data-f="ref"></span></div><small>Equal-intensity narrow slits, coherent monochromatic light, paraxial approximation. Field width adapts to fringe spacing; both rows share the same millimeter ruler.</small></div></details>';
  const details=root.querySelector('details'),field=root.querySelector('.fringe-field'),drum=root.querySelector('.fringe-drum svg');
  const refText=root.querySelector('[data-f=ref]'),result=root.querySelector('.fringe-result'),range=root.querySelector('[type=range]');
  const control=name=>root.querySelector('[data-f='+name+']');
  const input=control('read'),count=control('count'),aValue=control('valA'),bValue=control('valB');
  let current=null,reference=null,a=null,b=null,position=0,max=0,needsScene=true,marker=null;
  const canRecord=typeof onRecord==='function',save=control('save'),saved=control('saved');
  const step=root.querySelector('.workshop-step');
  let savedSignature='';
  root.querySelector('.fringe-save').hidden=!canRecord;
  const signature=()=>[current?.wavelength,current?.gap,current?.distance,a,b,count.valueAsNumber].join('/');
  function currentRecord(){
    const intervals=count.valueAsNumber,measurement=current&&fringeMeasurement(a,b,intervals,current);
    if(!measurement)return null;
    const {wavelength,gap,distance}=current;
    return {a,b,intervals,...measurement,params:{wavelength,gap,distance}};
  }
  save.addEventListener('click',()=>{
    const record=currentRecord();if(!record||!canRecord)return;
    if(onRecord(record)===false){saved.textContent='Could not save right now; please try again.';return;}
    savedSignature=signature();updateResult();
  });
  function drawField(){
    field.replaceChildren();
    const defs=add(field,'defs',{}),span=2*max;
    paintSpectrum(defs,prefix+'-now',current,span);
    add(field,'rect',{x:left,y:8,width,height:reference?48:88,fill:'url(#'+prefix+'-now)',rx:3});
    if(reference){
      paintSpectrum(defs,prefix+'-ref',reference,span);
      add(field,'rect',{x:left,y:61,width,height:35,fill:'url(#'+prefix+'-ref)',rx:3});
    }
    const major=graduations(span),minor=major/5;
    for(let i=Math.ceil(-max/minor);i<=Math.floor(max/minor);i++){
      const v=i*minor,x=center+width*v/span,large=i%5===0;
      add(field,'line',{x1:x,x2:x,y1:98,y2:large?112:105,stroke:'#576a76'});
      if(large)add(field,'text',{x,y:133,'text-anchor':'middle',fill:'#314552','font-size':15},String(Number(v.toFixed(3))));
    }
    add(field,'text',{x:556,y:146,'text-anchor':'end',fill:'#485b68','font-size':13},'mm');
    marker=add(field,'g',{});
    add(marker,'path',{d:'M0 5V96 M-14 34H14',fill:'none',stroke:'#101820','stroke-width':4});
    add(marker,'path',{d:'M0 5V96 M-14 34H14',fill:'none',stroke:'#fff','stroke-width':1.45});
    add(marker,'path',{d:'M-4 97H4L0 102Z',fill:'#172a36'});
    root.querySelector('figcaption').textContent=reference?'Top row: current fringes; bottom row: locked reference fringes.':'White crosshair marks the eyepiece reticle. Click the fringes for coarse positioning, then use the fine-step buttons to center on a bright fringe.';
    needsScene=false;
  }
  function drawPosition(){
    marker.setAttribute('transform','translate('+(center+width*position/(2*max))+' 0)');
    const steps=Math.round(position/division),graduation=((steps%drumDivisions)+drumDivisions)%drumDivisions;
    drum.replaceChildren();drum.setAttribute('aria-label','Micrometer drum at division '+graduation);
    add(drum,'rect',{x:2,y:1,width:316,height:46,rx:5,fill:'#e6ecef',stroke:'#b1bec7'});
    for(let i=-8;i<=8;i++){
      const x=160+i*17,g=(graduation+i+drumDivisions)%drumDivisions;
      add(drum,'line',{x1:x,x2:x,y1:4,y2:g%5===0?19:12,stroke:'#485a65','stroke-width':1.4});
      if(g%5===0)add(drum,'text',{x,y:33,'text-anchor':'middle','font-size':13,fill:'#24343e'},String(g));
    }
    add(drum,'path',{d:'M154 45L160 36L166 45Z',fill:'#915226'});
  }
  function render(){
    if(!current||root.hidden||!details.open)return;
    if(needsScene)drawField();
    drawPosition();
  }
  function setPosition(value){
    if(!Number.isFinite(value))return;
    position=Math.max(-max,Math.min(max,Math.round(value/division)*division));
    input.value=position.toFixed(2);range.value=String(position);
    control('less').disabled=position<=-max;control('more').disabled=position>=max;
    render();
  }
  function updateResult(reason=''){
    const n=count.valueAsNumber, measurement=current&&fringeMeasurement(a,b,n,current);
    const recorded=Boolean(measurement)&&signature()===savedSignature;
    if(canRecord){save.disabled=!measurement||recorded;saved.textContent=recorded?'Saved to lab records.':'';}
    aValue.textContent=a===null?'—':fixed(a,2)+' mm';bValue.textContent=b===null?'—':fixed(b,2)+' mm';
    if(a===null||b===null){
      const first=a===null&&b===null;
      const missing=a===null?'A':'B';
      setWorkshopStep(step,first?1:2,4,(first?'Align on a bright fringe center and mark ':'Align on another bright fringe center and mark ')+missing);
      result.textContent=reason||(first?'Center the crosshair on a bright fringe before recording.':'From the 1st to the 6th bright fringe spans 5 intervals.');return;
    }
    if(!measurement){
      setWorkshopStep(step,a===b?2:3,4,a===b?'Choose a different bright fringe and re-mark A or B':'Count the intervals between the two bright fringes');
      result.textContent=a===b?'Both positions are identical. Move to another bright fringe center and re-mark.':'Enter an integer number of intervals between 1 and 99.';return;
    }
    const m=measurement;
    const missed=[['A',a],['B',b]].filter(([,x])=>!centeredOrder(x/current.spacing)).map(([key])=>key).join(' and ');
    const consistent=m.centered&&m.nearestIntervals===n;
    if(recorded)setWorkshopStep(step,4,4,'Review the saved measurement or re-align for another trial');
    else if(consistent)setWorkshopStep(step,4,4,canRecord?'Verify wavelength and save this measurement':'Compare estimated wavelength against the source setting');
    else setWorkshopStep(step,3,4,(!m.centered?'Re-check alignment at '+missed:'Re-check the interval count between centers')+(canRecord?', or save this offset':''));
    const alignment=!m.centered?'Crosshair at '+missed+' is off the nearest bright fringe center by more than 1/12 fringe spacing. Fine-tune and re-mark.':
      m.nearestIntervals!==n?'Based on the marked bright fringes, the actual span is '+m.nearestIntervals+(m.nearestIntervals===1?' interval.':' intervals.')+' Re-check your count.':'Both marks are centered near bright fringes and the interval count matches.';
    result.textContent=alignment+' Δx = |B − A| / '+n+' = '+fixed(m.spacing,3)+' mm. From λ = dΔx/L: '+fixed(m.wavelength,1)+' nm vs. source '+current.wavelength+' nm (error '+fixed(m.error,2)+'%). From half-division rounding alone, max wavelength reading uncertainty is ~'+fixed(m.readingBound,2)+' nm (excluding alignment and counting errors).';
  }
  function mark(key){if(key==='a')a=position;else b=position;updateResult();}
  [range,input].forEach(el=>el.addEventListener(el===range?'input':'change',()=>{
    if(!Number.isFinite(el.valueAsNumber)){el.value=position.toFixed(2);return;}
    setPosition(el.valueAsNumber);
  }));
  control('less').addEventListener('click',()=>setPosition(position-division));
  control('more').addEventListener('click',()=>setPosition(position+division));
  control('a').addEventListener('click',()=>mark('a'));control('b').addEventListener('click',()=>mark('b'));
  count.addEventListener('input',()=>updateResult());
  field.addEventListener('click',event=>{
    const matrix=field.getScreenCTM();if(!matrix)return;
    const point=field.createSVGPoint();point.x=event.clientX;point.y=event.clientY;
    const p=point.matrixTransform(matrix.inverse());if(p.y<5||p.y>110)return;
    setPosition((p.x-center)*2*max/width);
  });
  control('freeze').addEventListener('click',()=>{
    reference={...current};control('clear').hidden=false;control('freeze').textContent='Update Reference';
    refText.textContent='Ref: '+opticsLabel(reference);needsScene=true;render();
  });
  control('clear').addEventListener('click',()=>{
    reference=null;control('clear').hidden=true;control('freeze').textContent='Lock Reference Fringes';
    refText.textContent='';needsScene=true;render();
  });
  details.addEventListener('toggle',render);
  return {restore(record){
    if(!current||root.hidden||!validFringeRecord(record)||!['wavelength','gap','distance'].every(k=>record.params[k]===current[k]))return false;
    a=record.a;b=record.b;count.value=String(record.intervals);savedSignature=signature();
    details.open=true;setPosition(b);updateResult();return true;
  },refresh(kind,p){
    root.hidden=kind!=='doubleSlit';
    if(root.hidden)return;
    const changed=!current||p.wavelength!==current.wavelength||p.gap!==current.gap||p.distance!==current.distance;
    if(!changed)return;
    const hadReadings=a!==null||b!==null;
    current=optic(p);a=null;b=null;
    max=fieldLimit(current);
    for(const el of [range,input]){el.min=(-max).toFixed(2);el.max=max.toFixed(2);}
    needsScene=true;setPosition(position);
    updateResult(hadReadings?'Optical parameters changed; please re-mark A and B on the new pattern.':'');
  }};
}

return {fringeMeasurement, validFringeRecord, mountFringeEyepiece};
})();
