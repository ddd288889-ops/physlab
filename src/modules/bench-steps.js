modules["bench-steps.js"]=(()=>{
// These destinations refer to controls that exist on the corresponding apparatus.
// Question conditions are transferred separately, only on values the apparatus accepts.
const benchSteps=[
  {year:2024,no:'11',step:1,lab:'lengthTools',topic:'b1-significant',probe:'unresolved-width',name:'Read the Vernier Scale & Convert to Bob Radius',target:'#param-tool',initial:{tool:1},
    instruction:'Read the workpiece with the 10-division vernier caliper: add the main scale reading to the aligned vernier division multiplied by 0.1 mm. When measuring a sphere diameter, divide by 2 to obtain the radius. You may adjust the workpiece size freely on the bench.'},
  {year:2024,no:'11',step:2,lab:'pendulum',topic:'pendulum-period',probe:'period-bias',name:'Determine Oscillation Phase at Release',target:'#timeControl',initial:{angle:5},
    instruction:'Use the timer to seek to t = 0 and approximately T/4, then compare displacement and velocity. The bob is released from rest on the right, with positive displacement to the right.'},
  {year:2024,no:'12',step:2,lab:'capacitor',topic:'elec-capacitance',name:'Interpret Charge Transfer from the Current Curve',target:'#param-mode',
    instruction:'Switch between charging and discharging and select current on the vertical axis. Compare the initial current and the area under the curve. This bench discharges through a single resistor to zero; in a voltage-divider branch, compute ΔQ from the difference between initial and final voltages.'},
  {year:2025,no:'11',step:2,lab:'analogOhm',topic:'elec-ohm-zero',probe:'ohms-per-division',name:'Read the Ohm Scale by Range Multiplier',target:'#readingsPanel .frontdial-open',
    instruction:'Open "Front-View Reading", read the ohm scale, and multiply by the active range multiplier. After switching ranges, short the leads and zero-adjust first. Compare the galvanometer branch current with the main circuit current, noting their different scales.'},
  {year:2025,no:'12',step:1,lab:'newton',topic:'b1-newton2',probe:'bidirectional-coast',name:'Verify Friction Compensation Using Ticker Tape',target:'#practicalPanel [data-tape-field="mode"]',
    instruction:'In the measurement task, select "Detached Drive · Friction Compensation". Turn on the ticker timer before gently pushing the cart, and compare dot spacing over equal intervals; reconnect the drive mass before taking a–F data.'},
  {year:2026,no:'11',step:2,lab:'emf',topic:'elec-source-fit',name:'Read Loaded Terminal Voltage & Compute Current',target:'#readingsPanel .frontdial-open',initial:{load:10},
    instruction:'Open "Front-View Reading" to read the terminal voltage U, then calculate load current using I = U/R. Compare open-circuit voltage against loaded terminal voltage to determine internal resistance.'},
  {year:2026,no:'12',step:2,lab:'boyle',topic:'modern-isothermal',name:'Account for Tubing Dead Volume in Gas Volume',target:'#practicalPanel [data-field="dead"]',
    instruction:'Enter the tubing dead volume in 5 mL increments. Slowly change the syringe reading and capture points to compare both volume definitions on the p–1/V graph, or plot 1/p versus indicated volume to read the horizontal intercept.'}
];

function benchStepForQuestion(year,no,lab){
  return benchSteps.find(s=>s.year===year&&s.no===no&&s.lab===lab);
}
function benchStepForTopic(topic){return benchSteps.find(s=>s.topic===topic);}

function mountBenchStep(bench,step,onKnowledge,onReturn,onProbe){
  const doc=bench.ownerDocument,target=bench.querySelector(step.target);
  if(!target)return null;
  const panel=doc.createElement('aside'),title=doc.createElement('strong'),note=doc.createElement('p'),actions=doc.createElement('div');
  panel.className='bench-step-note';title.textContent=step.name;
  note.id='bench-step-instruction';note.textContent=step.instruction;
  function action(label,click){
    const button=doc.createElement('button');button.type='button';button.className='lab-link';button.textContent=label;button.onclick=click;actions.append(button);
  }
  action('View Concept Guide',onKnowledge);
  let probeBack;
  if(step.probe)action('Explore Quantitative Law',()=>{
    onProbe(step.probe);
    if(!probeBack){
      probeBack=doc.createElement('button');probeBack.type='button';probeBack.className='gx-link';
      probeBack.textContent='Return to Step · '+step.name;probeBack.onclick=focus;
      bench.querySelector('#lawProbePanel .lp-picker').append(probeBack);
    }
  });
  if(onReturn)action('Return to Question '+step.no,onReturn);
  panel.append(title,note,actions);
  const card=target.closest('.card'),header=card.querySelector('.card-head');
  // The practical controller rebuilds the contents of its card when changing paper or task.
  if(card.id==='practicalPanel')card.before(panel);
  else if(header)header.after(panel);
  else card.prepend(panel);
  function focus(){
    const control=bench.querySelector(step.target);
    const next=control&&!control.disabled?control:card;
    const descriptions=(next.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);
    if(!descriptions.includes(note.id))next.setAttribute('aria-describedby',[...descriptions,note.id].join(' '));
    next.dispatchEvent(new Event('benchreveal',{bubbles:true}));
    next.focus({preventScroll:true});next.scrollIntoView({block:'center',inline:'nearest'});
  }
  focus();
  return {step,focus,remove(){
    panel.remove();probeBack?.remove();
    for(const node of bench.querySelectorAll('[aria-describedby~="bench-step-instruction"]')){
      const remaining=node.getAttribute('aria-describedby').split(/\s+/).filter(id=>id&&id!==note.id);
      if(remaining.length)node.setAttribute('aria-describedby',remaining.join(' '));else node.removeAttribute('aria-describedby');
    }
  }};
}

return {benchSteps, benchStepForQuestion, benchStepForTopic, mountBenchStep};
})();
