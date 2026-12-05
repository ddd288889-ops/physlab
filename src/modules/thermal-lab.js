modules["thermal-lab.js"]=(()=>{
const {lightHeat}=modules["light-heat.js"];

const fixed=(value,places=1)=>Number(value).toFixed(places);
const measure=(key,label,unit,value)=>({key,label,unit,value});
const button=(key,label)=>'<button type="button" data-action="'+key+'">'+label+'</button>';
const field=(key,label,min,max,step)=>'<label>'+label+'<input data-field="'+key+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'"></label>';

function setupOil(root,api){
  root.innerHTML='<section class="thermal-lab"><h3>Oil-Film Grid Measurement</h3><div class="th-sections"><div><h4>Calibrate Dropper</h4><p>Dispense solution into the graduated cylinder, read the liquid volume and total drops, then save this dropper calibration.</p><div class="th-actions">'+button('one','Add 1 Drop')+button('five','Add 5 Drops')+button('calibrate','Use Calibration')+'</div><p class="th-reading" data-view="cylinder"></p><p data-view="calibration"></p></div><div><h4>Spread Film & Trace Outline</h4><div class="th-actions">'+button('deposit','Drop onto Water')+button('wait','Wait for Evaporation')+button('trace','Trace Outline')+'</div><p data-view="stage" role="status"></p></div></div><svg data-view="grid" class="th-grid" viewBox="-14 -14 28 28" role="img" aria-label="Top-down grid of oil film, 1 square centimeter per square"></svg><p>Each square is 1 cm². Count the full squares, combine partial boundary squares into equivalent full squares, and enter your estimate. Click squares to mark them while counting.</p><div class="th-fields">'+field('full','Full Squares',0,650,1)+field('edge','Equivalent Edge Squares',0,160,.5)+'</div><p class="th-reading" data-view="result"></p><div class="th-actions">'+button('save','Record Area & Diameter')+button('reset','Recalibrate')+'</div></section>';
  const view=key=>root.querySelector('[data-view="'+key+'"]');
  const action=key=>root.querySelector('[data-action="'+key+'"]');
  const input=key=>root.querySelector('[data-field="'+key+'"]');
  const grid=view('grid');
  const gridLines=Array.from({length:27},(_,i)=>i-13).map(n=>'<path class="'+(n%5?'th-rule':'th-rule th-major')+'" d="M'+n+' -14v28 M-14 '+n+'h28"/>').join('');
  grid.innerHTML='<defs><clipPath id="thermal-tray-clip"><circle r="13.7"/></clipPath></defs><circle r="13.72" class="th-tray"/><g clip-path="url(#thermal-tray-clip)"><circle data-shape="film"/>'+gridLines+'<g data-shape="marks"></g><circle data-shape="outline" fill="none"/></g>';
  const film=grid.querySelector('[data-shape="film"]'),outline=grid.querySelector('[data-shape="outline"]'),markLayer=grid.querySelector('[data-shape="marks"]');
  const marks=new Map();
  let p={},t=0,drops=0,calibration=null,deposited=false,traced=false,lastInputs=null,savedKey=null;
  function clearCounts(){
    traced=false;savedKey=null;marks.clear();markLayer.replaceChildren();
    input('full').value='';input('edge').value='';
  }
  function cylinder(){return Number((drops/p.drops).toFixed(2));}
  function result(){
    const fullField=input('full'),edgeField=input('edge');
    if(!traced||!calibration||fullField.value===''||edgeField.value===''||!fullField.validity.valid||!edgeField.validity.valid)return null;
    const area=Number(fullField.value)+Number(edgeField.value);
    if(area<=0||area>Math.PI*13.7**2)return null;
    const volume=1000*p.count*(p.fraction/100)*calibration.ml/calibration.drops;
    return {area,volume,diameter:volume*1e4/area};
  }
  function render(){
    const s=lightHeat.oilFilm.sample(p,t),progress=p.filmProgress??100,ready=deposited&&progress===100;
    view('cylinder').textContent=drops+(drops===1?' drop':' drops')+' · Cylinder '+fixed(cylinder(),2)+' mL';
    view('calibration').textContent=calibration?'Calibrated: '+fixed(calibration.drops/calibration.ml,2)+' drops/mL ('+fixed(calibration.ml/calibration.drops*1000,2)+' μL/drop).':'Dispense at least 10 drops to calibrate. Read cylinder to 0.01 mL.';
    action('one').disabled=drops>=150;action('five').disabled=drops>145;
    action('calibrate').disabled=drops<10||!cylinder();
    action('deposit').disabled=!calibration;
    action('wait').disabled=!deposited||progress>=100;
    action('trace').disabled=!ready||traced;
    view('stage').textContent=!deposited?'After calibration, dispense the set number of drops onto the water surface.':progress===0?'Alcohol–oleic acid solution just hit the surface; the outline is still changing.':progress<100?'Alcohol is evaporating as the film spreads. Wait one more step.':traced?'Outline traced. Estimate the area on the grid below.':'Oil film has stabilized; ready to trace the outline.';
    const radius=Math.sqrt(s.area/Math.PI);
    film.setAttribute('r',deposited?radius:0);outline.setAttribute('r',traced?radius:0);
    grid.classList.toggle('is-traced',traced);
    input('full').disabled=input('edge').disabled=!traced;
    const r=result(), key=r?JSON.stringify(r):'';
    action('save').disabled=!r||savedKey===key;
    view('result').textContent=r?'Estimated area '+fixed(r.area,1)+' cm² · Pure oleic acid '+fixed(r.volume,3)+' μL · Molecular diameter '+fixed(r.diameter,2)+' nm'+(savedKey===key?' · Recorded':''):'Once the outline stabilizes, divide the pure oleic acid volume by the estimated area.';
  }
  function update(next,time){
    const inputs=[next.drops,next.count,next.fraction,next.filmProgress??100].join('/');
    t=time??0;
    if(lastInputs===inputs)return;
    if(lastInputs!==null&&(p.drops!==next.drops||p.count!==next.count||p.fraction!==next.fraction)){
      if(p.drops!==next.drops){drops=0;calibration=null;}
      deposited=false;clearCounts();
    }
    p={...next};lastInputs=inputs;render();
  }
  function changeProgress(value){
    p={...p,filmProgress:value};api.setParams({filmProgress:value});render();
  }
  function click(event){
    const key=event.target.closest('[data-action]')?.dataset.action;
    if(key==='one'||key==='five'){const count=key==='one'?1:5;drops+=count;api.onDrop?.(count);}
    else if(key==='calibrate'){calibration={drops,ml:cylinder()};deposited=false;clearCounts();}
    else if(key==='deposit'){clearCounts();deposited=true;changeProgress(0);api.onDrop?.(Math.max(1,Math.min(5,p.count)));}
    else if(key==='wait'){changeProgress((p.filmProgress??100)<50?50:100);}
    else if(key==='trace'){traced=true;}
    else if(key==='reset'){drops=0;calibration=null;deposited=false;clearCounts();changeProgress(100);}
    else if(key==='save'){
      const r=result();if(!r)return;
      api.onRecord?.({t,params:{...p},metrics:[
        measure('calibrationDrops','Calibration Drops','drops',calibration.drops),measure('calibrationVolume','Cylinder Reading','mL',calibration.ml),
        measure('fullCells','Full Squares','sq',Number(input('full').value)),measure('edgeCells','Equivalent Edge Squares','sq',Number(input('edge').value)),
        measure('area','Grid Area','cm²',r.area),measure('volume','Pure Oleic Acid Volume','μL',r.volume),measure('diameter','Estimated Molecular Diameter','nm',r.diameter)]});
      savedKey=JSON.stringify(r);
    }else if(traced&&grid.contains(event.target)){
      const matrix=grid.getScreenCTM();if(!matrix)return;
      const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
      const x=Math.floor(point.x),y=Math.floor(point.y);
      if(Math.hypot(x+.5,y+.5)>13.7)return;
      const cell=x+','+y;
      if(marks.has(cell)){marks.get(cell).remove();marks.delete(cell);}
      else {
        const marker=document.createElementNS('http://www.w3.org/2000/svg','rect');
        for(const [name,val] of Object.entries({x:x+.14,y:y+.14,width:.72,height:.72,rx:.13}))marker.setAttribute(name,val);
        markLayer.append(marker);marks.set(cell,marker);
      }
    }
    render();
  }
  root.addEventListener('click',click);root.addEventListener('input',render);
  return {update,destroy(){root.removeEventListener('click',click);root.removeEventListener('input',render);root.replaceChildren();}};
}

function setupBoyle(root,api){
  root.innerHTML='<section class="thermal-lab"><h3>Syringe & Tubing Dead Volume</h3><p>The bench cylinder models a graduated syringe. The plunger reading includes only barrel gas, while the gauge also connects to the tubing. Set the dead volume, keep temperature constant, move the plunger slowly, and sample each point.</p><div class="th-fields">'+field('dead','Tubing Dead Volume / mL',0,100,5)+'</div><div class="th-actions">'+button('compress','Push In 50 mL')+button('expand','Pull Out 50 mL')+button('sample','Sample Point')+'</div><p class="th-reading" data-view="reading"></p><svg data-view="plot" class="th-plot" viewBox="0 0 400 178" role="img" aria-label="Pressure vs. inverse volume plot"></svg><p class="th-legend"><span>Solid: Plunger reading</span><span>Dashed: Including dead volume</span></p><p data-view="bias"></p><div class="th-table-wrap"><table hidden><caption>Isothermal Samples</caption><thead><tr><th>Plunger<br>mL</th><th>Abs. Pressure<br>kPa</th><th>1/V<sub>app</sub><br>L⁻¹</th><th>1/V<sub>tot</sub><br>L⁻¹</th></tr></thead><tbody></tbody></table></div><p data-view="status" role="status"></p></section>';
  const view=key=>root.querySelector('[data-view="'+key+'"]');
  const action=key=>root.querySelector('[data-action="'+key+'"]');
  const fieldDead=root.querySelector('[data-field="dead"]'),table=root.querySelector('table');
  const plot=view('plot'),series=new Map();
  let p={},t=0,last=null,status='';
  const x=value=>42+value*65;
  const y=value=>143-value*121/160;
  function draw(s){
    const dead=p.deadVolume??0;
    const ticks=[];
    for(let i=0;i<=5;i++)ticks.push('<text x="'+x(i)+'" y="159" text-anchor="middle">'+i+'</text>');
    for(let k=0;k<=160;k+=40)ticks.push('<path class="th-hair" d="M42 '+y(k)+'H369"/><text x="35" y="'+(y(k)+3)+'" text-anchor="end">'+k+'</text>');
    const values=Array.from({length:61},(_,i)=>i/12);
    const curve=values.map((u,i)=>(i?'L':'M')+x(u).toFixed(2)+' '+y(s.product*u/(1+dead/1000*u)).toFixed(2)).join(' ');
    const marks=[...series.values()].map(row=>'<circle class="th-sample" r="3" cx="'+x(row.inverse)+'" cy="'+y(row.pressure)+'"/>').join('');
    plot.innerHTML=ticks.join('')+'<text x="13" y="12">p / kPa</text><text x="370" y="175" text-anchor="end">1/V / L⁻¹</text><path class="th-axis" d="M42 20V143H369"/><path class="th-raw" d="'+curve+'"/><path class="th-corrected" d="M42 143 L'+x(5)+' '+y(s.product*5)+'"/>'+marks+'<path class="th-gap" d="M'+x(s.correctedInverse)+' '+y(s.pressure)+'H'+x(s.inverse)+'"/><circle class="th-corrected-point" r="4" cx="'+x(s.correctedInverse)+'" cy="'+y(s.pressure)+'"/><circle class="th-current" r="2.8" cx="'+x(s.inverse)+'" cy="'+y(s.pressure)+'"/>';
  }
  function render(){
    const s=lightHeat.boyle.sample(p,t),dead=p.deadVolume??0;
    if(document.activeElement!==fieldDead)fieldDead.value=dead;
    action('compress').disabled=p.volume<=200;action('expand').disabled=p.volume>=800;
    action('sample').disabled=series.has(p.volume);
    view('reading').textContent='Plunger '+fixed(p.volume,0)+' mL · Total volume '+fixed(s.totalVolume,0)+' mL · Abs. pressure '+fixed(s.pressure,2)+' kPa';
    view('bias').textContent='Current p·V_app = '+fixed(s.apparentProduct,2)+' J, p·V_tot = '+fixed(s.product,2)+' J. '+(dead?'At the same pressure, inverting the plunger reading shifts the point right. Including dead volume makes p directly proportional to 1/V_tot.':'Dead volume is zero; both curves coincide.');
    draw(s);table.hidden=!series.size;
    table.querySelector('tbody').innerHTML=[...series].map(([v,r])=>'<tr><td>'+v+'</td><td>'+fixed(r.pressure,2)+'</td><td>'+fixed(r.inverse,3)+'</td><td>'+fixed(r.correctedInverse,3)+'</td></tr>').join('');
    view('status').textContent=status;
  }
  function update(next,time){
    const key=[next.temp,next.volume,next.deadVolume??0].join('/');
    t=time??0;if(key===last)return;
    if(last!==null&&(p.temp!==next.temp||(p.deadVolume??0)!==(next.deadVolume??0))){
      series.clear();status='Started a new isothermal sample set.';
    }
    p={...next};last=key;render();
  }
  function patch(next){api.setParams(next);update({...p,...next},t);}
  function change(event){
    if(event.target!==fieldDead)return;
    if(fieldDead.value===''||!fieldDead.validity.valid){fieldDead.value=p.deadVolume??0;return;}
    patch({deadVolume:Number(fieldDead.value)});
  }
  function click(event){
    const key=event.target.closest('[data-action]')?.dataset.action;
    if(key==='compress')patch({volume:Math.max(200,p.volume-50)});
    if(key==='expand')patch({volume:Math.min(800,p.volume+50)});
    if(key!=='sample'||series.has(p.volume))return;
    const s=lightHeat.boyle.sample(p,t);series.set(p.volume,s);
    api.onRecord?.({t,params:{...p},metrics:[
      measure('volume','Plunger Volume Reading','mL',p.volume),measure('deadVolume','Tubing Dead Volume','mL',p.deadVolume??0),measure('totalVolume','Total Gas Volume','mL',s.totalVolume),
      measure('pressure','Absolute Pressure','kPa',s.pressure),measure('inverse','Inverse Plunger Volume','L⁻¹',s.inverse),measure('correctedInverse','Inverse Total Volume','L⁻¹',s.correctedInverse)]});
    status='Collected '+series.size+(series.size===1?' volume point.':' volume points.');render();
  }
  root.addEventListener('change',change);root.addEventListener('click',click);
  return {update,destroy(){root.removeEventListener('change',change);root.removeEventListener('click',click);root.replaceChildren();}};
}

function mountThermalLab(root,kind,params,api){
  if(kind!=='oilFilm'&&kind!=='boyle')return {update(){},destroy(){}};
  const bench=kind==='oilFilm'?setupOil(root,api):setupBoyle(root,api);
  bench.update(params,0);
  return bench;
}

return {mountThermalLab};
})();
