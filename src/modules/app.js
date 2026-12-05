modules["app.js"]=(()=>{
const {mountSelectControls}=modules["select-controls.js"];
const {mountLabSettings}=modules["lab-settings.js"];
const {installCompatibility, setNavInactive}=modules["compatibility.js"];
const {openLabDialog, dialogFeedback}=modules["lab-dialog.js"];
const {catalog, subjects, englishNames, requiredIds, labTitles, curriculumTitle, validExperimentTime}=modules["catalog.js"];
const {icon, paintIcons}=modules["icons.js"];
const {inspectionParts}=modules["parts.js"];
const {inspectionNotes}=modules["inspection-notes.js"];
const {photoUrl, photoShelf}=modules["catalog-photo.js"];
const {detailPhotos}=modules["photo-details.js"];
const {createScene3D, usesSmoothRendering, setSmoothRendering}=modules["scene3d.js"];
const {drawChart, sweepChangesWithTime, bindChartInteraction, observeChartSize}=modules["chart.js"];
const {graphField, graphFields, graphSweep}=modules["motion-curves.js"];
const {measuredPoints}=modules["measured-points.js"];
const {createRecordStore,measurementAlgorithm,validMeasurementContext,measurementLabel,recordMeasurementLabel}=modules["record-store.js"];
const {mountSampleFit}=modules["sample-fit.js"];
const {mountTapeLab}=modules["tape-lab.js"];
const {ohmKnobFromTrim, ohmTrimFromKnob}=modules["analog-ohm.js"];
const {mountMeterLab, meterState}=modules["meter-lab.js"];
const {mountThermalLab}=modules["thermal-lab.js"];
const {mountThermalObserver}=modules["thermal-observer.js"];
const {mountFrontDial}=modules["front-dial.js"];
const {mountProbeDirectory}=modules["probe-directory.js"];
const {makeInsightPanel}=modules["insight-panel.js"];
const {mountRecordStatistics}=modules["record-statistics.js"];
const {mountRecordReport}=modules["record-report.js"];
const {mountLearningBackup,downloadLearningBackup}=modules["learning-backup.js"];
const {mountCircuitBench}=modules["circuit-bench.js"];
const {mountFringeEyepiece}=modules["fringe-eyepiece.js"];
const {mountWelcome}=modules["welcome.js"];
const {mountCompactPanels}=modules["compact-panels.js"];
const {mountLectern}=modules["lectern.js"];
const {showStateShare}=modules["state-share.js"];
const {mountKnowledge, knowledgeTopics}=modules["knowledge-room.js"];
const {makeCurriculum, knowledgeMatches, exportCurriculum}=modules["curriculum-index.js"];
const {benchStepForTopic, mountBenchStep}=modules["bench-steps.js"];
const {mountCredits}=modules["credits.js"];
const {mountMockRoom}=modules["mock-room.js"];
const {renderExamSkills}=modules["teaching.js"];
const {renderScienceFun, openClassroomModal, mountHomeFun, stopFunTimers, reloadFunState, funMarks}=modules["fun-classroom.js"];
const {gxRelated, showGuangxi, focusQuestion}=modules["guangxi.js"];
const {isSoundEnabled, setSoundEnabled, soundVolume, setSoundVolume, wakeSound, stopLabSounds, setTapeSound, soundCue, previewTape, playAcousticSequence, stopAcousticSequence, playCollision, startDecaySound, stopDecaySound}=modules["sound.js"];

const {labAcoustics, previewLabSound, parameterSound}=modules["lab-acoustics.js"];
const {isRealismEnabled, getRealismSeed, setRealismEnabled, setRealismSeed, rerollRealismSeed, realismNote, applyMeasurementRealism}=modules["measurement-realism.js"];
const {mountStageAnnotate}=modules["stage-annotate.js"];

installCompatibility();
mountSelectControls();
const $=id=>document.getElementById(id);
const lectern=mountLectern($('benchGrid'),$('expandBtn'),$('lecternName'),()=>({
  required:requiredIds, states:labProgress, count:finishedLabs(), title:curriculumTitle,
}));
const compactWidth=window.matchMedia('(max-width:780px)');
const compactReading=$('pocketReading');
const insight=makeInsightPanel($('principleLens'));
const frontDial=mountFrontDial($('readingsPanel'),showModal,()=>{const p=displayParams();return {p,s:exp.sample(p,t)};});
const entries=Object.entries(catalog);
let displayMode = 'live';
let librarySignature=null,libraryCategory='',lawDirectoryReady=false;
const defaultParams=exp=>Object.fromEntries(exp.params.map(p=>[p.key,p.default]));
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const decimal=(v,digits=2)=>Number.isFinite(v)?(Math.abs(v)<.5*10**-digits?0:v).toFixed(digits):'—';
const defaultsByKind=new Set(['pendulum','projectile','spring','centripetal']);
const overlayLabs=new Set(Object.keys(catalog));
const animateSweep=new Set(['hooke','forceAddition','lengthTools','resistivity','multimeter','emf','transformer','sensor','lamp','refraction','doubleSlit','oilFilm','boyle','diffraction','totalReflection','photoelectric','isochoric','analogOhm']);
let kind='pendulum',exp=catalog[kind],params=defaultParams(exp),t=0,playing=false,speed=1,completed=false;
let page='home',category='',metricKey=exp.metrics[0].key,frameHandle=0,lastTime=null,selection=0,scanTime=0,scanAnchorTime=0,sweepStart=0,modelReady=false;
const lampSettings=new Map();
let darkroom=false,collisionPlayed=false,ohmZeroed=false,ohmKnob=null;
let records=[],toastTimer=0,metricNodes=[],recordsAreTemporary=false;
let settingsContext='';
function notifySettingsContext(){
  const key=[page,kind,modelReady,records.length,recordsAreTemporary,progressTemporary].join('|');
  if(key===settingsContext)return;
  settingsContext=key;
  document.dispatchEvent(new Event('physlab:settings-context'));
}
const sampleFit=mountSampleFit($('readingsPanel'),$('practicalPanel'),{
  state:()=>({kind,experiment:exp,params:displayParams(),records,temporary:recordsAreTemporary}),
  pause(){if(playing)stopClock();},
  capture(){if(playing)stopClock();capture();},
  recordPair(metrics){if(playing)stopClock();storeReading('manual',metrics);},
});
let pointCache=null,fringeEyepiece=null,circuitBench=null,recordReport=null,backupReady=false;
let thermalObserver=null,thermalNeedsInit=true;
const microPanel=$('thermalWorkshop'),microButton=$('thermalProject'),benchGrid=$('benchGrid');
const supportsThermal=()=>kind==='boyle'||kind==='isochoric';
function ensureThermalObserver(){
  if(thermalObserver&&thermalNeedsInit)thermalObserver.resetToMain();
  if(!thermalObserver)thermalObserver=mountThermalObserver($('thermalBench'),{
    onPlay(){if(stageFrozen)setFrozen(false,false);},
    mainConditions(){
      if(!supportsThermal())return null;
      const p=displayParams(),s=exp.sample(p,t);
      return {T:s.kelvin??p.temp,V:s.totalVolume??p.volume};
    },
    onRecord({data,metrics,conditions}){
      storeReading('simulation',metrics,displayParams(),0,{type:'thermal',data},conditions);
    }
  });
  thermalNeedsInit=false;return thermalObserver;
}
function syncStageButtons(){
  const thermal=benchGrid.classList.contains('thermal-projected');
  $('liveMode').setAttribute('aria-pressed',String(!thermal&&displayMode==='live'));
  $('photoMode').setAttribute('aria-pressed',String(!thermal&&displayMode==='photo'));
}
function positionThermal(){
  const projected=lectern.active&&supportsThermal()&&microPanel.open;
  if(projected&&microPanel.parentNode!==$('stage'))$('stage').appendChild(microPanel);
  if(!projected&&microPanel.parentNode===$('stage'))$('practicalPanel').before(microPanel);
  benchGrid.classList.toggle('thermal-projected',projected);
  syncStageButtons();
  microButton.setAttribute('aria-expanded',String(microPanel.open));
  microButton.textContent=projected?'Return to Apparatus':'Molecular View';
  if(projected&&playing)stopClock(false);
}
function openThermal(mode){
  if(!supportsThermal())return;
  microPanel.open=true;positionThermal();
  const observer=ensureThermalObserver();if(mode)observer.show(mode);
  if(!lectern.active)microPanel.scrollIntoView({block:'start'});
}
microPanel.addEventListener('toggle',()=>{
  if(microPanel.open&&!microPanel.hidden)ensureThermalObserver();else thermalObserver?.pause();
  positionThermal();
});
microButton.addEventListener('click',()=>{
  if(microPanel.open){microPanel.open=false;positionThermal();return;}openThermal();
});
for(const id of ['liveMode','photoMode'])$(id).addEventListener('click',()=>{
  if(benchGrid.classList.contains('thermal-projected')){microPanel.open=false;positionThermal();}
});
benchGrid.addEventListener('lecternchange',positionThermal);
function updateEyepiece(){
  if(kind==='doubleSlit'&&!fringeEyepiece)fringeEyepiece=mountFringeEyepiece($('fringeEyepiece'),{onRecord:saveFringeReading});
  fringeEyepiece?.refresh(kind,params);
}
const paramSpec=p=>{
  const dyn=exp.paramBounds?.(p.key,params);
  return dyn?{...p,...dyn}:p;
};
// A snapshot can carry a confirmed calibration only if the present circuit would
// pass the same short-circuit check as the bench. Older snapshots omit this flag.
function restoredOhmZero(flag) {
  if(flag!==true)return false;
  const short=exp.sample({...params,connection:1},0);
  return short.physZeroed&&!short.overrange;
}
const evalParams=()=>kind==='analogOhm'?{...params,_zeroed:ohmZeroed,_knob:ohmKnob}:params;
const practicalMounts={instantVelocity:mountTapeLab,newton:mountTapeLab,mechanicalEnergy:mountTapeLab,multimeter:mountMeterLab,oilFilm:mountThermalLab,boyle:mountThermalLab};
const progressKey='physlab:practice:v1';
let labProgress=Object.create(null),progressTemporary=false;
function mergeProgress(value){
  let saved;
  try{saved=JSON.parse(value||'{}');}catch{return;}
  for(const id of requiredIds){
    if(!saved?.[id])continue;
    const current=labProgress[id]||{};
    labProgress[id]={measurement:Boolean(current.measurement||saved[id].measurement===true),check:Boolean(current.check||saved[id].check===true)};
  }
}
const progressPrefix=progressKey+':';
function readProgressMarks(){
  mergeProgress(localStorage.getItem(progressKey));
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);
    if(key?.startsWith(progressPrefix))readProgressMark(key,localStorage.getItem(key));
  }
}
function readProgressMark(key,value){
  const [id,step]=key.slice(progressPrefix.length).split(':');
  if(value==='1'&&requiredIds.has(id)&&['measurement','check'].includes(step)){
    labProgress[id]={...labProgress[id],[step]:true};
  }
}
try{mergeProgress(sessionStorage.getItem(progressKey));}catch{}
try{readProgressMarks();}catch{progressTemporary=true;}
window.addEventListener('storage',event=>{
  try{
    if(event.key===progressKey)mergeProgress(event.newValue);
    else if(event.key?.startsWith(progressPrefix))readProgressMark(event.key,event.newValue);
    else return;
    refreshProgress();
    if(page==='challenge')mockRoom?.refresh();
  }catch{}
});
let mockRoom=null,knowledgeRoom=null,originQuestion=null,homeFun=null;
let currentBenchStep=null;
function finishedLabs(){
  return [...requiredIds].filter(id=>labProgress[id]?.measurement&&labProgress[id]?.check).length;
}
function refreshProgress(){
  if($('challengeCount'))$('challengeCount').textContent=finishedLabs()+'/'+requiredIds.size;
  lectern.refreshProgress();
  const node=$('labProgress'), state=labProgress[kind]||{};
  node.hidden=!requiredIds.has(kind);
  $('benchPage').querySelector('.progress-shortcut').hidden=node.hidden;
  if(!node.hidden){
    const realMeasure=['instantVelocity','newton','mechanicalEnergy','oilFilm','boyle'].includes(kind);
    const capture=realMeasure?'Complete hands-on trial & log':'Operate apparatus & save a valid reading';
    node.textContent='Required Lab Progress · '+(state.measurement?'✓ Measurement logged':'○ '+capture)+' · '+(state.check?'✓ Concept check passed':'○ Complete "Key Concepts & Pitfalls" check')+(progressTemporary?' · Session only':'');
  }
}
function markPractice(key){
  if(!requiredIds.has(kind)||labProgress[kind]?.[key])return;
  labProgress[kind]={...labProgress[kind],[key]:true};
  try{
    localStorage.setItem(progressPrefix+kind+':'+key,'1');
    readProgressMarks();
    localStorage.setItem(progressKey,JSON.stringify(labProgress));
    progressTemporary=false;
  }catch{
    progressTemporary=true;
    try{sessionStorage.setItem(progressKey,JSON.stringify(labProgress));}catch{}
  }
  refreshProgress();
  if(finishedLabs()===requiredIds.size)toast('All 21 required labs completed!');
}
let operated=false,decaySeed=0;
let practical=null,tapeState=null;
function displayParams(){
  return tapeState && tapeState.phase!=='ready' ? tapeState.params : evalParams();
}
function mountPractical(){
  const panel=$('practicalPanel'), mount=practicalMounts[kind], ticket=selection;
  practical?.destroy();practical=null;tapeState=null;
  panel.hidden=!mount;
  $('circuitWorkshop').hidden=kind!=='emf';
  $('practicalJump').hidden=!mount&&kind!=='doubleSlit'&&kind!=='emf';
  const paperLab=mount===mountTapeLab;
  $('practicalJump').textContent=paperLab?'Open Ticker-Tape Bench':'Hands-On Bench';
  $('practicalJump').title=paperLab?'Measure ticker-tape dot positions with the millimeter scale and log results':'';
  if(!mount)return;
  practical=mount(panel,kind,params,{
    openLab:selectLab,
    setParams(patch){
      operated=true;
      if(playing)stopClock(false);
      const next={...params,...patch};
      for(const key of Object.keys(patch))parameterSound(kind,key,params,next);
      params=next;
      if(kind==='multimeter')params=meterState(params);
      syncParams();updateMeterAxis();resetClock();
    },
    onDrop(count){soundCue('drop',{count});},
    onTapeState(state){
      if(state.kind!==kind)return;
      if(stageFrozen&&(state.phase==='running'||state.phase==='ready'))setFrozen(false,false);
      if(playing)stopClock(false);
      const changed=tapeState?.phase!==state.phase;
      tapeState=state.phase==='ready'?null:state;
      if(changed)syncTapeVoice();
      t=state.time;completed=state.phase==='complete';if(changed)updateStatus();draw();
    },
    onRecord(r){if(!modelReady||selection!==ticket||page!=='bench')return false;markPractice('measurement');storeReading('manual',r.metrics,r.params??params,r.t??t);}
  });
}
function observedSample(settings, time, raw){
  const base=raw||exp.sample(settings,time);
  return applyMeasurementRealism(kind,exp,settings,base);
}
function currentMeasurement(){
  return {mode:isRealismEnabled()?'instrument':'ideal',seed:getRealismSeed(),algorithm:measurementAlgorithm};
}
function restoreMeasurement(value){
  if(!value)return;
  modules["measurement-realism.js"].restoreRealismSession(value.mode==='instrument',value.seed);
  syncRealismUI();
}
function readBenchSnapshot(){
  if(!modelReady||page!=='bench')return null;
  const settings=displayParams();
  return {params:{...settings},t,sample:observedSample(settings,t),measurement:currentMeasurement()};
}
function applyFunDemo(demo){
  if(!demo||!exp)return;
  operated=true;
  if(playing)stopClock(false);
  if(tapeState)practical?.reset?.();
  if(displayMode!=='live')setDisplayMode('live');
  const next={...params,...demo.params};
  params=kind==='multimeter'?meterState(next):next;
  if(kind==='analogOhm'){
    ohmKnob=null;
    ohmZeroed=restoredOhmZero(demo.ohmZeroed);
  }
  resetClock();
  syncParams();updateMeterAxis();updateStatus();draw();
  if(demo.play&&!playing&&modelReady)togglePlay();
  toast('Demo loaded: '+demo.label);
}
function buildStudy(){
  renderExamSkills($('examSkills'),kind,exp,()=>markPractice('check'),readBenchSnapshot);
  renderScienceFun($('scienceFun'),kind,{readBench:readBenchSnapshot,applyDemo:applyFunDemo});
  refreshProgress();
  const details=$('relatedQuestions');if(details){details.hidden=true;details.open=false;details.replaceChildren();}
}
function updateMeterAxis(){
  if(kind!=='multimeter')return;
  metricKey=['voltage','current','resistance'][params.mode];
  $('graphMetric').value=metricKey;updateAxis();
}
function isStoredRecord(r){
  const cellsValid=cells=>Array.isArray(cells)&&cells.every(c=>c&&typeof c.label==='string'&&typeof c.unit==='string'&&(typeof c.value==='string'||Number.isFinite(c.value)));
  return r&&Object.hasOwn(catalog,r.kind)&&typeof r.id==='string'&&Number.isFinite(r.t)&&r.t>=0
    &&(!Object.hasOwn(r,'measurement')||validMeasurementContext(r.measurement))
    && Number.isFinite(r.created) && Number.isFinite(new Date(r.created).getTime())&&cellsValid(r.params)&&cellsValid(r.metrics);
}
const isPhotoelectronMetric=key=>key==='energy'||key==='stopping';
function unavailableReading(key,sample){
  if(kind==='photoelectric'&&isPhotoelectronMetric(key)&&sample.energy<=0)return 'No photoelectrons';
  if(kind==='forceAddition'&&key==='direction'&&sample.direction===null)return 'Undefined';
  if(kind==='instantVelocity'&&key==='mean'&&sample.mean===null)return 'Awaiting second point';
  return '';
}
function normalizeStoredRecord(record){
  if(record.kind==='forceAddition'&&record.source!=='manual'){
    const zero=record.metrics.some(c=>(c.key==='resultant'||c.label==='Resultant Force')&&Number(c.value)===0);
    if(zero)return {...record,metrics:record.metrics.map(c=>(c.key==='direction'||c.label==='Resultant Direction')?{...c,value:'Undefined',unit:''}:c)};
  }
  if(record.kind!=='photoelectric'||record.source==='manual')return record;
  const photoelectric=catalog.photoelectric;
  const setting=key=>{
    const field=photoelectric.params.find(p=>p.key===key);
    const value=record.params.find(p=>p.key===key||(!p.key&&p.label===field.label))?.value;
    return value==null||value===''?NaN:Number(value);
  };
  const frequency=setting('frequency'),work=setting('work');
  if(!Number.isFinite(frequency)||!Number.isFinite(work)||photoelectric.sample({frequency,work,flux:1},record.t).energy>0)return record;
  const metrics=record.metrics.map(cell=>{
    const key=cell.key||photoelectric.metrics.find(metric=>metric.label===cell.label)?.key;
    const zero=cell.value===0||(typeof cell.value==='string'&&/^0(?:\.0+)?$/.test(cell.value));
    return isPhotoelectronMetric(key)&&zero?{...cell,value:'No photoelectrons',unit:''}:cell;
  });
  return {...record,metrics};
}
let localRecords=null,sessionRecords=null;
try{localRecords=window.localStorage;}catch{}
try{sessionRecords=window.sessionStorage;}catch{}
const recordStore=createRecordStore(localRecords,isStoredRecord,sessionRecords);
const backupOptions={
  getRecords(){recordStore.sync(null);return recordStore.rows;},
  readFunMarks:funMarks.read,
  getProgress:()=>labProgress,
  onRestored(){reloadRecords();try{readProgressMarks();}catch{}refreshProgress();reloadFunState();homeFun?.refresh?.();},
};
const benchBackup=$('benchBackup');
benchBackup.onclick=()=>{
  try{toast(downloadLearningBackup(benchBackup.parentElement,backupOptions));}
  catch(error){toast('Export failed. '+error.message);}
};
function syncRecords(){
  records=recordStore.rows.map(normalizeStoredRecord);
  recordsAreTemporary=recordStore.temporary;
  benchBackup.hidden=!(recordsAreTemporary&&records.length);
  sampleFit.update();
  notifySettingsContext();
}
syncRecords();
let recordRefreshFrame=0;
function refreshRecordView(){
  syncRecords();
  if(page==='records')renderRecords();
  if(page==='bench'&&modelReady)drawGraph(t);
}
function reloadRecords(){
  if(recordRefreshFrame){cancelAnimationFrame(recordRefreshFrame);recordRefreshFrame=0;}
  recordStore.sync(null);
  refreshRecordView();
}
window.addEventListener('physlab-fun-temporary',()=>toast('Exploration progress is temporary in this tab. Export a learning backup before closing.'));
window.addEventListener('storage',event=>{
  if(funMarks.affects(event.key))reloadFunState();
  if(recordStore.sync(event.key)&&!document.hidden&&!recordRefreshFrame){
    recordRefreshFrame=requestAnimationFrame(()=>{
      recordRefreshFrame=0;
      if(!document.hidden)refreshRecordView();
    });
  }
});
window.addEventListener('focus',()=>reloadRecords());
window.addEventListener('pageshow',event=>{if(event.persisted)reloadRecords();});
let scene=null,welcome=null,lastOpened=null;
paintIcons();
const soundOptions=$('parameterPanel').querySelector('.sound-controls');
function syncSoundLayout(){soundOptions.parentElement.classList.toggle('sound-open',soundOptions.open);}
soundOptions.addEventListener('toggle',syncSoundLayout);
syncSoundLayout();
$('catalogCount').textContent=entries.length;
$('categories').innerHTML=Object.entries(subjects).map(([name,s])=>'<button class="nav-item" data-category="'+name+'" style="--tint:'+s.tint+'"><i>'+icon(s.icon)+'</i><span>'+name+'</span><small>'+entries.filter(([,e])=>e.category===name).length+'</small></button>').join('');
const pendingNotices=new Set();
function toast(message){
  const alreadyQueued=pendingNotices.size>0;
  pendingNotices.add(message);
  if(alreadyQueued)return;
  // Save actions can close their dialog synchronously. Announce only in the
  // layer where the user is left after the action, once the stack has settled.
  queueMicrotask(()=>{
    const status=dialogFeedback(document);
    status.textContent=Array.from(pendingNotices).join(' · ');pendingNotices.clear();
    status.classList.add('on');clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>{status.classList.remove('on');status.textContent='';},2300);
  });
}
function setRail(open){
  const mobile=compactWidth.matches,shown=mobile&&open;
  const main=$('benchPage').closest('main');
  const wasOpen=document.body.classList.contains('menu-open');
  if(!shown)setNavInactive(main,false);
  document.body.classList.toggle('menu-open',shown);
  if(wasOpen&&!shown&&mobile)$('menuBtn').focus({preventScroll:true});
  setNavInactive($('rail'),mobile&&!shown);
  $('menuBtn').setAttribute('aria-controls','rail');
  $('menuBtn').setAttribute('aria-expanded',String(shown));
  if(shown){
    ($('rail').querySelector('[aria-current="page"]')||$('rail').querySelector('button')).focus({preventScroll:true});
    setNavInactive(main,true);
  }
}
// Old Chromium has no inert property. Keep keyboard traversal inside the open
// mobile navigation while its background is marked hidden for screen readers.
if(!('inert' in HTMLElement.prototype)){
  const rail=$('rail');
  const railControls=()=>Array.from(rail.querySelectorAll('button:not([disabled]),a[href]')).filter(b=>b.getClientRects().length);
  document.addEventListener('focusin',event=>{
    if(document.body.classList.contains('menu-open')&&!rail.contains(event.target))
      (rail.querySelector('[aria-current="page"]')||railControls()[0]).focus();
  });
  rail.addEventListener('keydown',event=>{
    if(event.key!=='Tab'||!document.body.classList.contains('menu-open'))return;
    const buttons=railControls(),first=buttons[0],last=buttons[buttons.length-1];
    if(event.shiftKey?document.activeElement===first:document.activeElement===last){
      event.preventDefault();(event.shiftKey?last:first).focus();
    }
  });
}
function closeRail(){setRail(false);}
if(compactWidth.addEventListener)compactWidth.addEventListener('change',closeRail);
else compactWidth.addListener(closeRail);
setRail(false);
function syncSceneActivity(){
  scene?.setActive(page==='bench'&&displayMode==='live'&&!document.hidden&&!$('modal').open&&!$('labSettingsDialog')?.open,page!=='bench');
}
const navHistory=[];
let navReady=false,navigatingBack=false,inSelectLab=false;
const pageLabels={home:'Lab Home',bench:'Lab Bench',library:'All Labs',records:'Lab Records',guangxi:'Exam Archive',teacher:'Educator Guide',challenge:'Practice Exams',knowledge:'Concepts & Formulas',laws:'Experimental Laws',credits:'Credits & License'};
function currentNavEntry(){
  const label=page==='bench'?(labTitles[kind]||catalog[kind]?.name||'Lab Bench'):page==='library'?(category||(catalogView==='models'?'Concept Visualizations':'All Labs')):(pageLabels[page]||page);
  return {page,category:page==='library'?category:'',catalogView:page==='library'?catalogView:'labs',kind:page==='bench'?kind:null,label};
}
function navEntryKey(e){return [e.page,e.category||'',e.catalogView||'',e.kind||''].join('|');}
function syncBackButton(){
  const btn=$('backPageBtn');
  if(!btn)return;
  const top=navHistory.length?navHistory[navHistory.length-1]:null;
  btn.disabled=!top;
  const tip=top?'Back to '+top.label+' (Alt+←)':'No previous page';
  btn.title=tip;
  btn.setAttribute('aria-label',top?'Back to '+top.label:'Go back');
}
function pushNavHistory(entry){
  if(!navReady||navigatingBack||!entry)return;
  const last=navHistory[navHistory.length-1];
  if(last&&navEntryKey(last)===navEntryKey(entry))return;
  navHistory.push(entry);
  if(navHistory.length>50)navHistory.shift();
  syncBackButton();
}
function goBackPage(){
  const target=navHistory.pop();
  if(!target){syncBackButton();return;}
  navigatingBack=true;
  try{
    if(target.page==='bench'&&target.kind){
      if(kind===target.kind&&scene)showPage('bench');
      else selectLab(target.kind);
    }else if(target.page==='library'){
      catalogView=target.catalogView||'labs';
      showPage('library',target.category||'');
    }else{
      showPage(target.page,target.category||'');
    }
  }finally{
    navigatingBack=false;
    syncBackButton();
  }
}
function showPage(next,filter='',examLab=''){if(next==='guangxi'||next==='challenge')next='home';
  if(next==='bench'&&!scene){selectLab(lastOpened||'pendulum');return;}
  if(navReady&&!navigatingBack&&!inSelectLab){
    const prev=currentNavEntry();
    const nextKey=[next,next==='library'?filter:'',next==='library'?catalogView:'',next==='bench'?kind:''].join('|');
    if(navEntryKey(prev)!==nextKey)pushNavHistory(prev);
  }
  if(next!=='bench')lectern.close(false);
  closeRail();
  if(page==='challenge'&&next!==page)mockRoom?.clearPrint();
  document.body.classList.toggle('reading-mock',next==='challenge');
  document.body.classList.toggle('print-teacher',next==='teacher');
  document.body.classList.toggle('print-credits',next==='credits');
  if(next!==page){if($('modal').open)$('modal').close();stopLabSounds();stopFunTimers();}
  if(next!=='bench'){thermalObserver?.pause();practical?.pause?.();if(playing)stopClock(false);setFrozen(false,false);stageAnnot?.setActive(false);}
  if(next!=='knowledge')knowledgeRoom?.hide();
  if(next!=='home')welcome?.hide?.();
  page=next;category=filter;insight.visible(next==='bench');$('shareStateBtn').hidden=next!=='bench';
  for(const name of ['home','bench','library','records','guangxi','teacher','challenge','knowledge','laws','credits'])$(name+'Page').hidden=name!==next;
  syncSceneActivity();
  document.querySelectorAll('.rail .nav-item').forEach(btn=>{const current=btn.dataset.nav===next&&!filter||Boolean(filter&&btn.dataset.category===filter);btn.classList.toggle('active',current);if(current)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');});
  $('crumb').textContent={home:'Lab Home',bench:'Lab Bench',library:filter||'All Labs',records:'Lab Records',guangxi:'Exam Archive',teacher:'Educator Guide',challenge:'Practice Exams',knowledge:'Concepts & Formulas',laws:'Experimental Laws',credits:'Credits & License'}[next];
  if(next==='home'){
    if(!welcome)welcome=mountWelcome($('homePage'),{openResult(row){
      if(row.type==='lab'){selectLab(row.id);$('experimentName').focus({preventScroll:true});return;}
      if(row.type==='knowledge'){showPage('knowledge');knowledgeRoom.show(row.id);return;}
      showPage('guangxi');focusQuestion(row.year,row.no);
    }});
    welcome.show(finishedLabs(),lastOpened);
    if(!homeFun)homeFun=mountHomeFun($('homeFunHost'),{async openLabWithDemo(id,demo){
      const target=selection+1;
      await selectLab(id);
      if(selection!==target||page!=='bench'||!modelReady)return;
      if(demo)applyFunDemo(demo);
      $('experimentName').focus({preventScroll:true});
    }});
    else homeFun.refresh();
  }
  if(next==='laws'&&!lawDirectoryReady){mountProbeDirectory($('lawsPage'));lawDirectoryReady=true;}
  if(next==='credits')mountCredits($('creditsContents'));
  if(next!=='knowledge'&&next!=='bench')catalogTopicOrigin=null;
  $('knLibraryReturn').hidden=next!=='knowledge'||!catalogTopicOrigin;
  if(next==='knowledge'){if(!knowledgeRoom)knowledgeRoom=mountKnowledge($('knowledgeRoom'));knowledgeRoom.show();}
  if(next==='challenge'){
    try{readProgressMarks();refreshProgress();}catch{}
    if(!mockRoom)mockRoom=mountMockRoom($('mockRoom'),{isUnlocked:()=>finishedLabs()===requiredIds.size,progress:()=>labProgress,requiredIds,catalog});
    mockRoom.refresh();
  }
  if(next==='library'){libraryCategory=filter;renderCatalog();}
  if(next==='records'){
    if(!recordReport)recordReport=mountRecordReport($('printRecordReport'),{
      getRows:()=>{reloadRecords();return filteredRecords();},
      getStatistics:()=>recordStatistics.snapshot(),
      getScope:()=>({lab:$('recordLab').value,source:$('recordSource').value}),
      isTemporary:()=>recordsAreTemporary,
    });
    if(!backupReady){
      mountLearningBackup($('learningBackup'),backupOptions);
      backupReady=true;
    }
    reloadRecords();
  }
  if(next==='guangxi')showGuangxi(examLab);
  if(next==='bench'){updateStatus();draw();}
  window.scrollTo(0,0);
  notifySettingsContext();
}
const updateCatalogPhotos=photoShelf($('libList'));
let curriculumDirectory=null,catalogView='labs',catalogTopicOrigin=null;
const catalogSearchIndex=new Map();
function curriculumData(){
  if(curriculumDirectory)return curriculumDirectory;
  curriculumDirectory=makeCurriculum(knowledgeTopics(),catalog);
  for(const [id,e] of entries){
    const paths=curriculumDirectory.labPaths.get(id)||[];
    catalogSearchIndex.set(id,[e.name,labTitles[id],curriculumTitle(id),...paths.map(p=>p.key),e.description,e.category,e.course,englishNames[id],...e.params.map(p=>p.label),...e.metrics.map(m=>m.label),...inspectionParts[id].map(part=>part.label)].filter(Boolean).join(' ').normalize('NFKC').toLowerCase());
  }
  const choices=$('libraryChapter'),books=new Map();
  for(const path of curriculumDirectory.chapters){
    if(!books.has(path.book)){
      const group=document.createElement('optgroup');group.label=path.book;choices.append(group);books.set(path.book,group);
    }
    const option=document.createElement('option');option.value=path.key;option.textContent=path.title;
    books.get(path.book).append(option);
  }
  return curriculumDirectory;
}
function renderCatalog(){
  const index=curriculumData(),search=$('searchInput').value.normalize('NFKC').trim().toLowerCase(),course=$('courseFilter').value;
  const chapter=$('libraryChapter').value,words=search.split(/\s+/).filter(Boolean),models=catalogView==='models';
  const clearFilter=$('clearLibrary');
  clearFilter.hidden=!search&&!course&&!chapter;
  clearFilter.closest('.library-controls').classList.toggle('has-filters',!clearFilter.hidden);
  for(const btn of document.querySelectorAll('[data-catalog-view]'))btn.setAttribute('aria-pressed',String(btn.dataset.catalogView===catalogView));
  const searchBox=$('searchInput');
  searchBox.placeholder=models?'Search concepts, formulas, or quantities':'Search labs, instruments, or quantities';
  searchBox.setAttribute('aria-label',models?'Search interactive concept models':'Search labs');
  const signature=JSON.stringify([category,course,chapter,search,catalogView]);
  if(librarySignature===signature)return;
  librarySignature=signature;
  $('libTitle').textContent=category||(models?'Concept Visualizations':'All Labs');
  if(models){
    let count=0;
    $('libList').innerHTML=index.chapters.map(path=>{
      const list=path.topics.filter(t=>knowledgeMatches(t,path,{course,category,chapter,words},requiredIds));
      if(!list.length)return '';
      count+=list.length;
      const cards=list.map(t=>'<button class="library-topic" type="button" data-catalog-topic="'+escapeHtml(t.id)+'"><b>'+escapeHtml(t.name)+'</b><span>'+escapeHtml(t.formula)+'</span><span>Adjust '+escapeHtml(t.spec.axis)+' → '+escapeHtml(t.spec.out)+'</span></button>').join('');
      return '<h2 class="lib-heading">'+escapeHtml(path.key)+'<small>'+list.length+'</small></h2><div class="curriculum-topics">'+cards+'</div>';
    }).join('')||'<div class="empty">No matching concept models. Clear filters or view Lab Apparatuses.</div>';
    $('libDesc').textContent=count+' interactive concept '+(count===1?'model':'models')+' found. '+(course==='required'?'These models link to required student labs.':'Select a model to adjust conditions and compare two result sets.');
    return;
  }
  const pool=entries.filter(([,e])=>!category||e.category===category);
  const filtered=pool.filter(([id,e])=>{
    const paths=index.labPaths.get(id);
    if(chapter&&!paths.some(p=>p.key===chapter))return false;
    if(course==='required'&&!requiredIds.has(id)||course==='core'&&!e.course.startsWith('Core')||course==='elective'&&!e.course.startsWith('Elective')||course==='extended'&&requiredIds.has(id))return false;
    const text=catalogSearchIndex.get(id)||'';
    return words.every(word=>text.includes(word));
  });
  $('libDesc').textContent=category?pool.length+' labs in this subject. Search by name, chapter, or quantity.':entries.length+' labs total, including '+requiredIds.size+' required student experiments.';
  if(search||course||chapter)$('libDesc').textContent=filtered.length+(filtered.length===1?' lab':' labs')+' found'+(category?' · '+category:'')+'.';
  $('libList').innerHTML=Object.entries(subjects).map(([s,theme])=>{
    const group=filtered.filter(([,e])=>e.category===s);
    if(!group.length)return '';
    const cards=group.map(([id,e])=>{
      const title=escapeHtml(labTitles[id]||e.name);
      const badge=requiredIds.has(id)?'<em class="req-badge">Required</em>':'';
      const paths=index.labPaths.get(id),path=paths.find(p=>p.key===chapter)||paths.find(p=>e.course===p.book&&p.scope==='Textbook Chapter')||paths[0];
      return '<button type="button" class="lib-card" data-lab="'+id+'"><span class="specimen-image"><img width="768" height="480" alt="" data-studio-view="'+id+'"></span><span class="lib-info"><small>'+escapeHtml(e.course)+badge+'</small><b>'+title+'</b><span>'+escapeHtml(e.description)+'</span><span class="curriculum-path">'+escapeHtml(path.key)+'</span></span></button>';
    }).join('');
    return '<h2 class="lib-heading" style="--tint:'+theme.tint+'"><i>'+icon(theme.icon)+'</i>'+s+'<small>'+group.length+'</small></h2><div class="library-grid">'+cards+'</div>';
  }).join('')||'<div class="empty">No matching lab apparatuses.<button type="button" class="sub-button" data-catalog-view="models">Browse Concept Models</button></div>';
  updateCatalogPhotos();
}

function showModal(title,body){
  practical?.pause?.();if(playing)stopClock();stopLabSounds();
  $('modalTitle').textContent=title;$('modalContent').innerHTML=body;
  if(!$('modal').open)openLabDialog($('modal'));
  syncSceneActivity();
  $('modal').querySelector('.modal-shell').scrollTop=0;
}
function showGuide(){
  practical?.pause?.();
  if(playing)stopClock();
  const g=exp.guide;
  const guideTicket=selection;
  const measurement=kind==='pendulum'&&modelReady?'<h3>Gravitational Acceleration Calculator</h3><p>At small angles, begin timing from maximum displacement on one side and stop on the Nth return to the same turning point.</p><div class="measurement"><label>Full Oscillations N<input type="number" id="oscillations" min="1" step="1" value="10"></label><label>Elapsed Time Δt (s)<input type="number" id="elapsed" min="0.001" step="0.001" placeholder="Enter total measured time"></label></div><div class="measure-result" id="measuredG"></div><button class="sub-button" id="saveGravity" disabled>Save Timing &amp; Result</button>':'';
  showModal(labTitles[kind]||exp.name,'<h3>Objective</h3><p>'+escapeHtml(g.objective)+'</p><h3>Procedure</h3><ol>'+g.steps.map(s=>'<li>'+escapeHtml(s)+'</li>').join('')+'</ol><h3>Physical Relations</h3><div class="formula">'+escapeHtml(g.formula)+'</div>'+measurement+'<h3>Model Conditions</h3><p>'+escapeHtml(g.note)+'</p>');
  const related=gxRelated(kind);
  if(related.length){
    const part=document.createElement('section');
    part.innerHTML='';
    $('modalContent').append(part);
    if($('gxFromGuide'))$('gxFromGuide').onclick=()=>{};
  }
  if(measurement){
    function gravityReading(){
      const n=$('oscillations').valueAsNumber,dt=$('elapsed').valueAsNumber;
      if(!(dt>0) || !Number.isSafeInteger(n) || n<1) return null;
      const period=dt/n,gravity=4*Math.PI**2*params.length/period**2;
      return Number.isFinite(gravity) ? {n,dt,period,gravity} : null;
    }
    function compute(){
      const reading=gravityReading();
      $('measuredG').textContent=reading?'T = '+reading.period.toFixed(3)+' s · g ≈ '+reading.gravity.toFixed(3)+' m/s²':'';
      $('saveGravity').disabled=!reading;
    }
    $('saveGravity').onclick=()=>{
      if(selection!==guideTicket||!modelReady||page!=='bench'){$('modal').close();toast('Lab changed. Please time again on the current apparatus.');return;}
      const r=gravityReading();if(!r)return;
      operated=true;
      storeReading('manual',[
        {key:'oscillations',label:'Full Oscillations',unit:'cycles',value:r.n},
        {key:'elapsed',label:'Elapsed Time',unit:'s',value:r.dt},
        {key:'period',label:'Measured Period',unit:'s',value:Number(r.period.toFixed(5))},
        {key:'measuredGravity',label:'Calculated Gravity',unit:'m/s²',value:Number(r.gravity.toFixed(5))}]);
      $('modal').close();
    };
    $('elapsed').addEventListener('input',compute);$('oscillations').addEventListener('input',compute);compute();
  }
}
function seekTime(){
  if(animateSweep.has(kind)) return;
  if(tapeState?.phase==='running')practical.pause();
  if(playing) stopClock();
  showModal('Seek to Time','<form class="seek-form" id="seekForm"><label for="seekValue">Simulated Time (s)</label><div class="seek-input"><input type="number" id="seekValue" min="0" step="any" required value="'+Number(t.toFixed(4))+'"><button class="sub-button" type="submit">Seek</button></div><p>The apparatus and readouts jump to the chosen time. Values past the end stop at completion.</p></form>');
  const field=$('seekValue');
  field.focus();field.select();
  field.oninput=()=>field.setCustomValidity('');
  $('seekForm').onsubmit=event=>{
    event.preventDefault();
    const wanted=field.valueAsNumber;
    if(!Number.isFinite(wanted)||wanted<0) return;
    const state=exp.sample(params,wanted);
    if(!exp.metrics.every(m=>unavailableReading(m.key,state)||Number.isFinite(m.read?m.read(state):state[m.key])) || !validExperimentTime(state.t)){
      field.setCustomValidity('Enter a valid computable time.');field.reportValidity();return;
    }
    if(tapeState)practical.reset();
    operated=true;t=state.t;completed=Boolean(state.finished);lastTime=null;
    $('modal').close();updateStatus();draw();
    if(t<wanted) toast('Reached end of simulation at '+decimal(t,4)+' s');
  };
}
function logPosition(p,value){
  return Math.log(value/p.min)/Math.log(p.max/p.min);
}
function logValue(start,end,fraction){
  return start*(end/start)**fraction;
}
function snappedParameter(p,value){
  const detent=p.min+Math.round((value-p.min)/p.step)*p.step;
  return Number(Math.max(p.min,Math.min(p.max,detent)).toFixed(9));
}
function renderParamField(raw){
  const p=paramSpec(raw);
  const label='<label for="param-'+p.key+'">'+escapeHtml(p.label)+'<span class="symbol">'+escapeHtml(p.symbol||'')+'</span></label>';
  const ohmConfirm=kind==='analogOhm'&&p.key==='connection'?'<button type="button" class="sub-button" id="confirmOhmZero" hidden>Confirm Zero</button>':'';
  if(p.choices)return '<div class="param-field">'+label+'<select id="param-'+p.key+'" class="param-choice" data-param="'+p.key+'">'+p.choices.map((v,i)=>'<option value="'+i+'">'+escapeHtml(v)+'</option>').join('')+'</select>'+ohmConfirm+'</div>';
  const log=p.scale==='log';
  const rangeAttrs=log?' min="0" max="1" step="any" data-log-range aria-describedby="log-guide-'+p.key+'"':' min="'+p.min+'" max="'+p.max+'" step="'+p.step+'"';
  const rangeHelp=log?'<p class="param-log-guide" id="log-guide-'+p.key+'">Logarithmic slider and sweep</p>':'';
  const fineButton=(action,caption)=>'<button type="button" class="param-fine-button" id="'+action+'-'+p.key+'" data-adjust="'+action+'" data-field="'+p.key+'" aria-controls="param-'+p.key+'">'+caption+'</button>';
  return '<div class="param-field"><div class="param-head">'+label+'<div class="param-entry">'+fineButton('initial','Default')+
    '<span class="param-value"><input id="value-'+p.key+'" data-number="'+p.key+'" type="number" aria-label="'+escapeHtml(p.label)+' exact value" min="'+p.min+'" max="'+p.max+'" step="'+p.step+'" style="--digits:'+Math.max(3,decimal(p.min,p.digits).length,decimal(p.max,p.digits).length)+'"><span>'+escapeHtml(p.unit)+'</span></span></div></div>'+
    '<div class="param-fine" id="fine-'+p.key+'">'+fineButton('less','−')+'<input type="range" class="param-range" id="param-'+p.key+'" data-param="'+p.key+'"'+rangeAttrs+'>'+fineButton('more','+')+'</div>'+
    '<div class="param-bounds"><span id="min-'+p.key+'"></span><span id="step-'+p.key+'"></span><span id="max-'+p.key+'"></span></div>'+rangeHelp+'</div>';
}
function buildParameters(){
  const list=exp.params.filter(p=>!p.practicalOnly);
  const html=[];
  for(let i=0;i<list.length;i++){
    if(list[i].choices&&list[i+1]?.choices){
      html.push('<div class="param-pair">'+renderParamField(list[i])+renderParamField(list[i+1])+'</div>');
      i++;
    } else {
      html.push(renderParamField(list[i]));
    }
  }
  $('params').classList.toggle('dense',list.length>=4);
  if(exp.parameterNotice)html.push('<p id="parameterNotice" class="param-log-guide" role="status" hidden></p>');
  $('params').innerHTML=html.join('');
  syncParams();
}
function syncParams(){
  if(exp.parameterNotice){
    const note=$('parameterNotice'),text=exp.parameterNotice(params);
    if(note.textContent!==text)note.textContent=text;
    note.hidden=!text;
  }
  if(kind==='analogOhm')$('confirmOhmZero').hidden=params.connection!==1||ohmZeroed;
  updateEyepiece();
  for(const raw of exp.params){
    if(raw.practicalOnly)continue;
    const p=paramSpec(raw), input=$('param-'+p.key);
    if(!p.choices){
      const log=p.scale==='log',value=params[p.key],formatted=decimal(value,p.digits);
      if(!log){
        if(Number(input.min)!==p.min)input.min=String(p.min);
        if(Number(input.max)!==p.max)input.max=String(p.max);
        if(Number(input.step)!==p.step)input.step=String(p.step);
      }else{
        input.setAttribute('aria-valuemin',p.min);
        input.setAttribute('aria-valuemax',p.max);
        input.setAttribute('aria-valuenow',formatted);
        input.setAttribute('aria-valuetext',formatted+' '+p.unit);
      }
      const num=$('value-'+p.key);
      if(Number(num.min)!==p.min)num.min=String(p.min);
      if(Number(num.max)!==p.max)num.max=String(p.max);
      if(Number(num.step)!==p.step)num.step=String(p.step);
      const digits=String(Math.max(3,decimal(p.min,p.digits).length,decimal(p.max,p.digits).length));
      if(num.style.getPropertyValue('--digits')!==digits)num.style.setProperty('--digits',digits);
      const unit=p.unit?' '+p.unit:'';
      const group=$('fine-'+p.key),less=$('less-'+p.key),more=$('more-'+p.key),initial=$('initial-'+p.key);
      if(Number(group.dataset.min)!==p.min || Number(group.dataset.max)!==p.max ||
         Number(group.dataset.step)!==p.step || Number(group.dataset.initial)!==p.default){
        Object.assign(group.dataset,{min:p.min,max:p.max,step:p.step,initial:p.default});
        $('min-'+p.key).textContent=p.min+unit;
        $('max-'+p.key).textContent=p.max+unit;
        $('step-'+p.key).textContent='Step '+p.step+unit;
        less.title='Decrease '+p.label+' by '+p.step+unit;more.title='Increase '+p.label+' by '+p.step+unit;
        initial.title='Reset '+p.label+' to default '+decimal(p.default,p.digits)+unit;
        for(const btn of [less,more,initial])btn.setAttribute('aria-label',btn.title);
      }
      const focused=document.activeElement;
      if(less.disabled!==(value<=p.min))less.disabled=value<=p.min;
      if(more.disabled!==(value>=p.max))more.disabled=value>=p.max;
      if(initial.disabled!==(value===p.default))initial.disabled=value===p.default;
      if((focused===less||focused===more||focused===initial)&&focused.disabled)input.focus({preventScroll:true});
      const fraction=log?logPosition(p,value):(value-p.min)/Math.max(1e-9,p.max-p.min);
      const sliderValue=log?fraction:value;
      if(input.valueAsNumber!==sliderValue)input.value=sliderValue;
      const percent=Math.max(0,Math.min(100,fraction*100))+'%';
      if(input.style.getPropertyValue('--pct')!==percent)input.style.setProperty('--pct',percent);
      if(num.value!==formatted)num.value=formatted;
    } else if(Number(input.value)!==params[p.key]){
      input.value=params[p.key];
    }
  }
}
function buildReadouts(){
  frontDial.select(kind);
  $('benchGrid').classList.toggle('many-readings',exp.metrics.length>=5);
  $('metrics').innerHTML=exp.metrics.map(m=>'<div class="metric"><div class="metric-label">'+escapeHtml(m.label)+'<span>'+escapeHtml(m.symbol||'')+'</span></div><div class="metric-reading"><b>—</b><small>'+escapeHtml(m.unit)+'</small></div></div>').join('');
  metricNodes=[...$('metrics').querySelectorAll('b')];
  $('graphMetric').innerHTML=graphFields(exp).map(m=>'<option value="'+m.key+'">'+escapeHtml(m.label+(kind==='newton'&&m.domain!=='time'?' (Force Sweep)':''))+'</option>').join('');
  $('graphMetric').value=metricKey;updateAxis();
}
function updateAxis(){
  const m=graphField(exp,metricKey),x=graphSweep(exp,m);
  const thresholdNote=kind==='photoelectric'&&isPhotoelectronMetric(m.key);
  $('yAxis').textContent=(m.symbol||m.label)+(m.unit?' ('+m.unit+')':'')+(thresholdNote?' · Sub-threshold zero baseline':m.hint?' · '+m.hint:'');
  $('yAxis').title=thresholdNote?'Below threshold no photoelectrons are emitted; zero indicates no emission.':'';
  $('xAxis').textContent=x?x.label+' '+x.symbol+(x.unit?' ('+x.unit+')':''):'Time t (s)';
}
function showInspectionNote(index){
  const row=$('inspectionNote'),part=index===''||index==null?null:inspectionParts[kind][index];
  const text=part?inspectionNotes[kind][part.label]:'';
  row.hidden=!text;
  row.querySelector('strong').textContent=text?part.label:'';
  row.querySelector('span').textContent=text||'';
}
function showPhoto(detail=false){
  const view = detail ? kind+'-detail' : kind === 'pendulum' ? 'pendulum-studio' : kind;
  $('photoImage').src = photoUrl(view);
  $('photoImage').alt = exp.name + (detail ? ' close-up component render' : ' 3D studio render');
  $('photoCaption').textContent = (detail ? detailPhotos[kind].label+' · ' : '')+(kind==='analogOhm'?'Reference Plate · ×1 Range · 0.75 kΩ Connected':kind==='pendulum'?'Suspension Assembly Reference Plate':'Apparatus Reference Plate');
  $('overallPhoto').setAttribute('aria-pressed',String(!detail));
  $('detailPhoto').setAttribute('aria-pressed',String(detail));
  $('inspectPhoto').hidden=!detail;
  showInspectionNote(detail?detailPhotos[kind].index:null);
}
function setDisplayMode(mode){
  displayMode = mode;
  syncSceneActivity();
  const live = mode === 'live';
  if(!live){setFrozen(false,false);practical?.pause?.();if(playing)stopClock();stopLabSounds();}
  $('apparatus').hidden = !live;
  $('studioPhoto').hidden = live;
  $('liveHud').hidden = !live;
  $('liveTools').hidden = !live;
  $('photoTools').hidden = live;
  syncStageButtons();
  $('stage').classList.toggle('with-photo',!live);
  syncLightingControl();
  if(!live)showPhoto();
  else {
    showInspectionNote(modelReady?$('partSelect').value:null);
    if(modelReady)draw();
  }
}
function syncCamera(){
  const {zoom,minZoom,maxZoom} = scene.getView();
  $('zoomValue').textContent = Math.round(zoom*100)+'%';
  $('zoomOut').disabled = zoom <= minZoom+1e-6;
  $('zoomIn').disabled = zoom >= maxZoom-1e-6;
}
function stepZoom(direction){
  scene.setZoom(scene.getView().zoom * (direction>0 ? 1.25 : .8), true);
  syncCamera();
}
function syncLightingControl(){
  const live=displayMode==='live',active=live&&darkroom,button=$('darkroomBtn');
  $('stage').classList.toggle('darkroom',active);
  button.disabled=!live;
  button.setAttribute('aria-pressed',String(active));
  button.innerHTML='<i>'+icon(active?'sun':'moon')+'</i>';
  button.title=live?(active?'Switch to Brightroom Lighting (D)':'Switch to Darkroom Optical Lighting (D)'):'Reference photos use fixed studio lighting; switch back to Live 3D to toggle lighting';
  button.setAttribute('aria-label',button.title);
}
function setDarkroom(next){
  if(displayMode!=='live')return;
  darkroom=Boolean(next);lampSettings.set(kind,darkroom);
  syncLightingControl();
  if(page==='bench'&&displayMode==='live')draw();
}
function syncTapeVoice(){
  const active=tapeState?.phase==='armed'||tapeState?.phase==='running';
  setTapeSound(page==='bench'&&displayMode==='live'&&active&&!stageFrozen&&!document.hidden&&!$('modal').open&&!$('labSettingsDialog')?.open?tapeState.params.tapeFrequency:0);
}
function decayClock(){
  if(!playing||lastTime==null)return t;
  return t+Math.max(0,performance.now()-lastTime)*speed/1000;
}
function syncDecayVoice(){
  if(kind==='decay'&&playing&&!document.hidden&&page==='bench')startDecaySound(params,decayClock(),speed,decaySeed);
  else stopDecaySound();
}
function syncSoundIcon(){
  const on=isSoundEnabled();
  $('soundBtn').setAttribute('aria-pressed',String(on));
  $('soundBtn').innerHTML='<i>'+icon(on?'volume':'volumeOff')+'</i>';
  $('soundBtn').title=on?'Mute instrument audio (M)':'Enable instrument audio (M)';
  const acoustic=labAcoustics[kind],vol=Math.round(soundVolume()*100);
  $('soundVolume').value=String(vol);$('volumeLevel').textContent=vol+'%';
  $('soundExample').disabled=!on||!vol;
  $('soundExample').textContent='Preview · '+acoustic.label;
  $('soundNature').textContent=acoustic.note+(on&&vol?'':' · Muted');
}
async function selectLab(id,origin=null,setup=null){
  if(!Object.hasOwn(catalog,id))return;
  if($('modal').open)$('modal').close();
  if(navReady&&!navigatingBack){
    const prev=currentNavEntry();
    if(prev.page!=='bench'||prev.kind!==id)pushNavHistory(prev);
  }
  currentBenchStep?.remove();currentBenchStep=null;
  if(!scene)scene=createScene3D($('apparatus'));
  lastOpened=id;
  originQuestion=origin;if($('returnProbe'))$('returnProbe').hidden=true;
  $('returnQuestion').hidden=!origin;
  if(origin)$('returnQuestion').textContent=origin.lawMode?'Back to Laws':origin.knowledge?'Back to Concept':origin.record?'Back to Records':origin.library?'Back to Catalog':'Back';
  practical?.destroy();practical=null;tapeState=null;
  stopClock(false);stopLabSounds();const token=++selection;
  operated=false;kind=id;exp=catalog[id];params=defaultParams(exp);ohmZeroed=false;ohmKnob=null;metricKey=exp.metrics[0].key;t=0;scanTime=0;completed=false;modelReady=false;
  if(thermalObserver&&!supportsThermal()){
    thermalObserver.destroy();thermalObserver=null;$('thermalBench').textContent='';
  }else thermalObserver?.pause();
  thermalNeedsInit=true;microPanel.open=false;microPanel.hidden=!supportsThermal();microButton.hidden=!supportsThermal();positionThermal();
  sampleFit.select(id);
  if(setup){
    Object.assign(params,setup.params);t=setup.time;
    if(id==='analogOhm')ohmZeroed=restoredOhmZero(setup.ohmZeroed);
  }
  darkroom=lampSettings.get(id)??(id==='doubleSlit'||id==='diffraction');
  $('experimentName').textContent=exp.name;$('experimentEnglish').textContent=englishNames[id]||'';
  $('experimentEnglish').hidden=true;
  $('topicTag').innerHTML=icon(subjects[exp.category].icon)+exp.category;
  $('courseTag').textContent=exp.course;$('experimentDescription').textContent=exp.description;
  const keyHelp=document.createElement('span');
  keyHelp.className='bench-key-help';
  keyHelp.textContent='When focused on the apparatus, press Enter to announce live readouts; press Enter again to return.';
  $('experimentDescription').append(keyHelp);
  $('apparatus').setAttribute('aria-label',exp.name+' 3D apparatus. Use arrow keys to orbit and plus/minus keys to zoom.');
  $('trailRow').hidden=!defaultsByKind.has(id);
  $('annotRow').hidden=!overlayLabs.has(id);
  $('timeControl').disabled=animateSweep.has(id);
  $('timeControl').title=animateSweep.has(id)?'Parameter sweep duration':'Seek to specific time';
  $('timeControl').setAttribute('aria-label',$('timeControl').title);
  $('partSelect').innerHTML = '<option value="">Inspect Component</option>' + inspectionParts[id].map((part,i)=>
    '<option value="'+i+'">'+escapeHtml(part.label)+'</option>').join('');
  setInstrumentState('loading');
  $('loading').textContent='Loading "'+exp.name+'"...';$('loading').hidden=false;
  setFrozen(false,false);stageAnnot?.clear();syncRealismUI();
  syncSoundIcon();insight.select(id);buildParameters();buildReadouts();mountPractical();buildStudy();
  collisionPlayed=false;
  const loading=scene.select(id);
  setDisplayMode('live');
  inSelectLab=true;
  try{showPage('bench');}finally{inSelectLab=false;}
  const ready=await loading;
  if(token!==selection)return;
  setInstrumentState(ready?'ready':'failed');
  $('loading').hidden=ready;notifySettingsContext();
  if(ready&&page!=='bench')syncSceneActivity();
  if(ready && displayMode==='live' && $('partSelect').value!=='')alignSelectedPart();
  if(!ready)$('loading').innerHTML='Failed to load this apparatus; measurements are paused. <button class="dialog-link" id="retryModel">Retry</button>';
  updateStatus();
}
function drawGraph(time){
  if(page!=='bench'||$('graphBody').hidden||lectern.hidesChart)return;
  if(page!=='bench'||document.hidden)return;
  const ep=displayParams();
  const variesWithTime=sweepChangesWithTime(exp,metricKey);
  const sweep=graphSweep(exp,graphField(exp,metricKey));
  const fixed=exp.params.filter(p=>p.key!==sweep?.key).map(p=>ep[p.key]);
  const signature=[kind,metricKey,...fixed,variesWithTime?time:0].join('|');
  if(!pointCache || pointCache.records!==records || pointCache.signature!==signature){
    const points=measuredPoints(records,kind,exp,ep,metricKey,time,variesWithTime);
    pointCache={records,signature,points};
    $('recordLayer').hidden=!points.length;
    $('pointCount').textContent=points.length+' logged';
  }
  drawChart($('graph'),exp,ep,time,metricKey,$('plotRecords').checked?pointCache.points:[]);
}
function draw(sample=null, refreshReadouts=true){
  if(page!=='bench'||document.hidden)return;
  const ep=displayParams();
  if(refreshReadouts)practical?.update(params,t);
  const s=sample||exp.sample(ep,t);
  if(displayMode === 'live') scene.render(ep,s,exp.pose,{moving:playing||tapeState?.phase==='running',grid:$('gridOpt').checked,trail:$('trailOpt').checked,annotations:$('annotOpt').checked,darkroom});
  if(!refreshReadouts)return;
  const viewS=observedSample(ep,t,s);
  // Readouts and curves can update together while the apparatus follows every animation frame.
  drawGraph(s.t);
  sampleFit.update();
  insight.update(ep,s,playing||tapeState?.phase==='running');
  const dialEl=$('dialReadout');
  const hasDial=viewS.dialText!=null;
  if(dialEl.hidden===hasDial){
    dialEl.hidden=!hasDial;
    $('readingsPanel').classList.toggle('has-dial',hasDial);
  }
  if(viewS.dialText!=null){
    const text='Dial Reading · '+viewS.dialText;
    if(dialEl.textContent!==text) dialEl.textContent=text;
    dialEl.classList.toggle('warn',Boolean(viewS.overrange||(kind==='multimeter'&&viewS.status!=='ok')||(viewS.needsZero&&params.connection===2)));
  }
  const clock=decimal(s.t,2);
  if($('timeValue').textContent!==clock) $('timeValue').textContent=clock;
  exp.metrics.forEach((m,i)=>{
    const digits=m.digitsFor?.(ep)??m.digits;
    const unavailable=unavailableReading(m.key,viewS);
    const val=unavailable||decimal(m.read?m.read(viewS):viewS[m.key],digits);
    if(metricNodes[i].textContent!==val) metricNodes[i].textContent=val;
    const unit=metricNodes[i].nextElementSibling;
    if(unit.hidden!==Boolean(unavailable))unit.hidden=Boolean(unavailable);
  });
  if(compactWidth.matches||lectern.active){
    const m=graphField(exp,metricKey),unavailable=unavailableReading(m.key,viewS);
    const dial=kind==='multimeter'||kind==='analogOhm';
    const title=dial?'Dial Reading':m.label;
    const value=unavailable||decimal(m.read?m.read(viewS):viewS[m.key],m.digitsFor?.(ep)??m.digits);
    const display=dial&&s.dialText!=null?s.dialText:value+(!unavailable&&m.unit?' '+m.unit:'');
    if(compactReading.firstElementChild.textContent!==title)compactReading.firstElementChild.textContent=title;
    if(compactReading.lastElementChild.textContent!==display)compactReading.lastElementChild.textContent=display;
  }
}
function setInstrumentState(state){
  modelReady=state==='ready';
  $('benchPage').dataset.instrumentState=state;
  $('stage').setAttribute('aria-busy',String(state==='loading'));
  for(const id of ['captureBtn','manualBtn','sampleFitJump','practicalJump','lecternPractical','thermalProject','freezeBtn','annotateBtn'])$(id).disabled=!modelReady;
}
function updateStatus(){
  $('playBtn').disabled=!modelReady;
  const step=$('stepBtn'),scanning=animateSweep.has(kind);
  step.disabled=!modelReady||playing||completed||Boolean(tapeState);
  step.title=tapeState?'Ticker-tape runs at the selected spark frequency':scanning?'Step forward 0.20 s sweep time (.)':'Step forward 0.02 s simulated time (.)';
  step.setAttribute('aria-label',step.title);
  $('speed').disabled=Boolean(tapeState);
  $('stateChip').classList.toggle('running',playing);
  if(tapeState && (tapeState.phase==='running' || tapeState.phase==='paused')){
    const running=tapeState.phase==='running';
    $('playBtn').innerHTML=icon(running?'pause':'play')+'<span>'+(running?'Pause Timer':'Resume Timer')+'</span>';
    $('stateChip').classList.toggle('running',running);
    $('stateText').textContent=running?'Recording Dots':'Tape Paused';return;
  }
  const action=playing?'Pause':completed?'Restart':t>0?'Resume':animateSweep.has(kind)?'Sweep':'Start';
  $('playBtn').innerHTML=icon(playing?'pause':'play')+'<span>'+action+'</span>';
  $('playBtn').querySelector('svg').setAttribute('width',14);$('playBtn').querySelector('svg').setAttribute('height',14);
  $('stateText').textContent=!modelReady?($('benchPage').dataset.instrumentState==='failed'?'Load Failed':'Loading'):playing?(animateSweep.has(kind)?'Sweeping':'Running'):completed?'Complete':t>0?'Paused':'Ready';
}
function stopClock(repaint=true,settle=true){
  if(settle&&playing&&!completed)advanceClock(performance.now());
  playing=false;resetRateFeedback(0);stopDecaySound();cancelAnimationFrame(frameHandle);lastTime=null;
  if(repaint){updateStatus();draw();}
}
function resetClock(){setFrozen(false,false);stopClock(false,false);t=0;scanTime=0;completed=false;collisionPlayed=false;updateStatus();draw();}
let lastReadoutTime=-Infinity;
let rateWindow=null,showPlaybackRate=false;
try{showPlaybackRate=localStorage.getItem('physlab:show-playback-rate:v1')==='1';}catch{}
function resetRateFeedback(now){
  rateWindow=playing&&(speed>1||showPlaybackRate)?{wall:now,time:t,frames:0}:null;
  $('rateFeedback').hidden=true;
}
function measurePlayback(now){
  if(!rateWindow||!playing)return;
  rateWindow.frames++;
  const elapsed=now-rateWindow.wall;
  if(elapsed<1200)return;
  const ratio=1000*(t-rateWindow.time)/elapsed;
  const fps=Math.round(1000*rateWindow.frames/elapsed);
  const status=ratio<speed*.93?' · Below target speed':fps<18?' · Frame drop':'';
  const feedback=$('rateFeedback');
  feedback.textContent='Actual '+ratio.toFixed(1)+'×'+($('apparatus').dataset.renderer==='static'?'':' · '+fps+' fps')+status;
  feedback.hidden=false;
  rateWindow={wall:now,time:t,frames:0};
}
function advanceClock(now){
  const dt=lastTime===null?0:Math.max(0,now-lastTime)/1000*speed;
  lastTime=now;
  return advanceSimulation(dt);
}
function advanceSimulation(dt){
  let sample=null;
  if(animateSweep.has(kind)){
    const p=paramSpec(exp.params.find(item=>item.key===exp.sweep));scanTime=Math.min(8,scanTime+dt);t=scanTime;
    const fraction=(scanTime-scanAnchorTime)/(8-scanAnchorTime);
    const next=p.scale==='log'?logValue(sweepStart,p.max,fraction):sweepStart+(p.max-sweepStart)*fraction;
    const value=snappedParameter(p,next);
    if(value!==params[p.key]){
      if(kind==='sensor')parameterSound(kind,p.key,params,{...params,[p.key]:value});
      params[p.key]=value;syncParams();
    }
    completed=scanTime>=8;
  }else{
    const prevT=t;
    const s=exp.sample(evalParams(),t+dt);sample=s;t=s.t;completed=Boolean(s.finished);
    if(kind==='momentum'){
      const hit=1.06/params.initial;
      if(!collisionPlayed&&prevT<hit&&t>=hit){collisionPlayed=true;playCollision(Math.min(1,params.initial/1.5));}
    } else if(kind==='projectile'&&completed&&prevT<t){
      playCollision(Math.min(1,.28+Math.sqrt(2*params.gravity*params.height)/18));
    }
  }
  if(kind==='multimeter')params=meterState(params);
  return sample;
}
function tick(){
  if(!playing)return;
  const now=performance.now(),sample=advanceClock(now);
  measurePlayback(now);
  if(completed)stopClock(false);
  const refreshReadouts=completed||now-lastReadoutTime>=1000/24-1;
  if(refreshReadouts)lastReadoutTime=now;
  draw(sample,refreshReadouts);
  if(playing)frameHandle=requestAnimationFrame(tick);else updateStatus();
}
function prepareSweep(){
  if(t||!animateSweep.has(kind))return;
  const spec=paramSpec(exp.params.find(item=>item.key===exp.sweep));
  scanAnchorTime=0;
  sweepStart=params[spec.key]>=spec.max?spec.min:params[spec.key];
  params[spec.key]=sweepStart;
  syncParams();
}
function stepSimulation(){
  if(!modelReady||playing||completed||tapeState)return;
  operated=true;
  if(displayMode==='photo')setDisplayMode('live');
  prepareSweep();
  const sample=advanceSimulation(animateSweep.has(kind) ? 0.20 : 0.02);
  updateStatus();
  draw(sample);
}
function togglePlay(){
  if(!modelReady)return;
  if(stageFrozen)setFrozen(false,false);
  operated=true;
  if(tapeState?.phase==='running'){practical.pause();return;}
  if(tapeState?.phase==='paused'){practical.resume();return;}
  if(tapeState){practical.reset();}
  if(displayMode==='photo')setDisplayMode('live');
  if(playing){stopClock();stopLabSounds();return;}
  if(completed){t=0;scanTime=0;completed=false;collisionPlayed=false;}
  prepareSweep();
  if(['projectile','momentum','sensor'].includes(kind))wakeSound();
  if(kind==='friction'&&exp.sample(params,t).acceleration>0)soundCue('slide');
  if(kind==='momentum'&&t===0&&params.initial>0)soundCue('roll',{amount:.25});
  if(kind==='decay'&&!t)decaySeed=Math.floor(Math.random()*4294967296);
  startMainClock();
}
function startMainClock(){
  if(playing)return;
  lastReadoutTime=-Infinity;
  playing=true;lastTime=performance.now();resetRateFeedback(lastTime);syncDecayVoice();updateStatus();frameHandle=requestAnimationFrame(tick);
}
function readingCell(key,label,value,unit=''){return {key,label,value,unit};}
function saveCircuitReading({snapshot,current,voltage,sourceCurrent,loadCurrent,terminalVoltage}){
  if(kind!=='emf')return;
  const p=snapshot.settings;
  const terminals={BP:'Source +',BN:'Source −',SL:'Switch L',SR:'Switch R',AP:'Ammeter +',AN:'Ammeter −',LP:'Load Top',LN:'Load Bottom',VP:'Voltmeter +',VN:'Voltmeter −'};
  const conditions=[
    readingCell('wiring','Wiring',snapshot.wires.map(([a,b])=>terminals[a]+' → '+terminals[b]).join(', ')),
    readingCell('wiredEmf','EMF',p.emf,'V'),readingCell('wiredInternal','Internal Resistance',p.internal,'Ω'),
    readingCell('wiredLoad','Load Resistance',p.load,'Ω'),readingCell('wiredRA','Ammeter Resistance',p.ammeter,'Ω'),
    readingCell('wiredRV','Voltmeter Resistance',p.voltmeter,'Ω')
  ];
  const measured=(key,label,value,unit)=>readingCell(key,label,Number(value.toPrecision(5)),unit);
  const metrics=[measured('wiredI','Ammeter Reading',current,'A'),measured('wiredU','Voltmeter Reading',voltage,'V'),
    measured('sourceI','Source Current',sourceCurrent,'A'),measured('loadI','Load Current',loadCurrent,'A'),
    measured('terminalU','Terminal Voltage',terminalVoltage,'V')];
  operated=true;
  storeReading('manual',metrics,params,0,{type:'circuit',data:snapshot},conditions);
}
function saveFringeReading(data){
  if(kind!=='doubleSlit')return;
  const metrics=[readingCell('eyeA','Eyepiece A',data.a,'mm'),readingCell('eyeB','Eyepiece B',data.b,'mm'),
    readingCell('fringeN','Fringe Intervals',data.intervals),readingCell('fringeSpacing','Measured Spacing',Number(data.spacing.toPrecision(5)),'mm'),
    readingCell('fringeWavelength','Measured Wavelength',Number(data.wavelength.toPrecision(5)),'nm'),
    readingCell('fringeError','Relative Error',Number(data.error.toFixed(3)),'%')];
  operated=true;
  storeReading('manual',metrics,data.params,0,{type:'fringe',data});
}
function storeReading(source,metrics,settings=displayParams(),recordTime=t,workshop,conditions){
  if(!modelReady||page!=='bench'){toast('Apparatus is not ready yet; unable to log.');return false;}
  if(workshop?.type!=='thermal'&&operated && !['instantVelocity','newton','mechanicalEnergy','oilFilm','boyle'].includes(kind) &&
     (kind!=='multimeter'||['ok'].includes(exp.sample(params,t).status))){
    markPractice('measurement');
  }
  const record={id:globalThis.crypto?.randomUUID?globalThis.crypto.randomUUID():Date.now()+'-'+Math.random(),kind,created:Date.now(),t:recordTime,source,ohmZeroed:kind==='analogOhm'?ohmZeroed:undefined,
    params:conditions??exp.params.map(p=>({key:p.key,label:p.label,value:p.choices?p.choices[settings[p.key]??p.default]:(settings[p.key]??p.default),unit:p.unit})),metrics,workshop};
  if(source==='simulation'&&!workshop)record.measurement=currentMeasurement();
  recordStore.add(record);syncRecords();drawGraph(t);
  toast(recordStore.isPending(record.id)?'Saved temporarily in this tab. Export a learning backup before closing.':'Saved to Lab Records');
}
function capture(){
  if(!modelReady||page!=='bench')return;
  if(benchGrid.classList.contains('thermal-projected')){ensureThermalObserver().save();return;}
  const state=observedSample(displayParams(),t);
  const channel=graphField(exp,metricKey);
  const selected=exp.metrics.some(m=>m.key===(channel.recordKey||channel.key))?exp.metrics:[...exp.metrics,channel];
  const values=selected.map(m=>{
    const unavailable=unavailableReading(m.key,state);
    const number=m.read?m.read(state):state[m.key];
    const value=unavailable||(m.digitsFor?decimal(number,m.digitsFor(displayParams())):Number(decimal(number,m.digits)));
    return {key:m.key,label:m.label,unit:unavailable?'':m.unit,value};
  });
  if(state.dialText!=null)values.push({key:'dialText',label:'Meter Reading',unit:'',value:state.dialText});
  storeReading('simulation',values);
}
function manualReading(){
  if(!modelReady||page!=='bench')return;
  const ticket=selection;
  if(playing) stopClock();
  const sample=exp.sample(displayParams(),t);
  const selectable=graphFields(exp).filter(m=>!m.recordKey&&!unavailableReading(m.key,sample));
  const options=selectable.map(m=>'<option value="'+escapeHtml(m.key)+'">'+escapeHtml(m.label.replace(/^(Theoretical |Model-Derived )/i,''))+'</option>').join('');
  showModal('Manual Reading','<form id="manualForm"><div class="measurement"><label>Quantity<select id="observeMetric">'+options+'</select></label><label><span id="observeUnit">Reading</span><input type="number" id="observeValue" step="any" required placeholder="Enter observed value"></label></div><button type="submit" class="sub-button">Save Reading</button></form>');
  const menu=$('observeMetric'),field=$('observeValue');
  const selectedKey=graphField(exp,metricKey).recordKey||metricKey;
  menu.value=selectable.some(m=>m.key===selectedKey)?selectedKey:selectable[0].key;
  const selected=()=>selectable.find(m=>m.key===menu.value);
  const update=()=>{const m=selected();$('observeUnit').textContent=m.unit?'Reading ('+m.unit+')':'Reading';field.value='';field.setCustomValidity('');
    field.placeholder=m.digitsFor?'Match instrument precision ('+m.digitsFor(params)+' decimal places)':'Enter observed value';
  };
  field.oninput=()=>field.setCustomValidity('');
  menu.onchange=update;update();field.focus();
  $('manualForm').onsubmit=event=>{
    event.preventDefault();
    if(selection!==ticket||!modelReady||page!=='bench'){$('modal').close();toast('Lab changed. Please take the reading again on the current apparatus.');return;}
    const m=selected(),value=field.valueAsNumber;if(!Number.isFinite(value))return;
    const writtenFraction=field.value.match(/^[+-]?\d*\.(\d+)$/);
    if(m.digitsFor&&(!writtenFraction||writtenFraction[1].length!==m.digitsFor(params))){
      field.setCustomValidity('Record in millimeters with '+m.digitsFor(params)+' decimal places to match instrument precision.');field.reportValidity();return;
    }
    storeReading('manual',[{key:m.key,label:m.label.replace(/^(Theoretical |Model-Derived )/i,''),unit:m.unit,value:m.digitsFor?value.toFixed(m.digitsFor(params)):value}]);
    $('modal').close();
  };
}
const recordStatistics=mountRecordStatistics($('recordStatistics'));
const recordPageSize=24;
const recordDateFormat=new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',hour12:false});
let recordLimit=recordPageSize,listedRows=[];
function filteredRecords(){
  const lab=$('recordLab').value,source=$('recordSource').value;
  return records.filter(r=>(!lab||r.kind===lab)&&(!source||r.source===source));
}
function renderRecords(){
  $('recordNotice').textContent=recordsAreTemporary
    ? 'Readings are stored temporarily in this browser session. Export a learning backup or CSV before closing.'
    : 'Experiment conditions and measurement readouts stored locally in this browser.';
  const kinds=new Set(records.map(r=>r.kind)),select=$('recordLab'),previous=select.value;
  if(select.options.length!==kinds.size+1||Array.from(select.options).slice(1).some(opt=>!kinds.has(opt.value))){
    select.replaceChildren(new Option('All Labs',''),...entries.filter(([id])=>kinds.has(id)).map(([id,lab])=>new Option(labTitles[id]||lab.name,id)));
    select.value=kinds.has(previous)?previous:'';
  }
  const matches=listedRows=filteredRecords();
  $('recordFilters').hidden=!records.length;
  $('recordCount').textContent=matches.length+(matches.length===1?' record':' records')+(matches.length===records.length?'':' of '+records.length);
  $('exportBtn').disabled=!matches.length;
  recordReport?.update(matches.length);
  recordStatistics.update(matches);
  $('exportLabel').textContent=select.value||$('recordSource').value?'Export Filtered CSV':'Export CSV';
  $('moreRecords').hidden=matches.length<=recordLimit;
  if(!records.length){$('recordsList').innerHTML='<div class="empty">No lab records yet. Open any experiment and click "Log Data Point" to save a measurement.<p><button class="sub-button" data-nav="bench">Open Lab Bench</button></p></div>';return;}
  if(!matches.length){
    $('recordsList').innerHTML='<div class="empty">No records match the current filters.<p><button class="sub-button" id="clearRecordFilters">Show All Records</button></p></div>';
    $('clearRecordFilters').onclick=()=>{select.value='';$('recordSource').value='';recordLimit=recordPageSize;renderRecords();select.focus();};
    return;
  }
  $('recordsList').innerHTML=recordCards(matches.slice(0,recordLimit));
}
function recordCards(rows){
  const cells=list=>list.map(v=>'<span>'+escapeHtml(v.label)+' <b>'+escapeHtml(v.value)+'</b> '+escapeHtml(v.unit)+'</span>').join('');
  return rows.map(r=>'<article class="record-card"><div class="record-head"><strong>'+escapeHtml(catalog[r.kind].name)+'</strong><span class="record-kind">'+(r.source==='manual'?'Manual Reading':r.source==='simulation'?'Simulation Capture':'Unspecified')+(recordMeasurementLabel(r)?' · '+escapeHtml(recordMeasurementLabel(r)):'')+(recordStore.isPending(r.id)?' · Session Only':'')+'</span><time>'+recordDateFormat.format(r.created)+'</time><button class="record-restore" data-restore="'+escapeHtml(r.id)+'" title="Restore these parameters and time on the lab bench">Restore</button><button class="icon-button" data-delete="'+escapeHtml(r.id)+'" aria-label="Delete this record" title="Delete record"><i>'+icon('trash')+'</i></button></div><div class="record-details">'+cells(r.params)+'</div><div class="record-details"><span>Time <b>'+decimal(r.t,3)+'</b> s</span>'+cells(r.metrics)+'</div></article>').join('');
}
async function restoreRecord(id){
  const r=records.find(item=>item.id===id);
  if(!r||!catalog[r.kind])return;
  if(!validExperimentTime(r.t)){toast('Recorded time is outside the computable range; original readings remain viewable.');return;}
  const requested=selection+1;
  await selectLab(r.kind,{record:id});
  if(selection!==requested||page!=='bench'||!modelReady)return;
  restoreMeasurement(r.measurement);
  if(r.workshop?.type==='thermal'&&supportsThermal()){
    openThermal();toast(ensureThermalObserver().restore(r.workshop.data)?'Restored molecular observer record':'Unable to restore molecular observer state');return;
  }
  if(r.workshop?.type==='circuit'&&kind==='emf'){
    openPracticalPanel();
    toast(ensureCircuitBench().restore(r.workshop.data)?'Restored wiring, meters, and rheostat state':'Unable to restore wiring state for this record');
    return;
  }
  const byKey=new Map(r.params.map(item=>[item.key||item.label,item.value]));
  let adapted=false;
  for(const rawP of exp.params){
    const raw=byKey.has(rawP.key)?byKey.get(rawP.key):byKey.get(rawP.label);
    const spec=paramSpec(rawP);
    // A new control can depend on an earlier choice, e.g. the trim on a ×10 range.
    params[spec.key]=spec.default;
    if(raw===undefined)continue;
    const value=typeof raw==='string'&&raw.trim()===''?NaN:Number(raw);
    if(spec.choices){
      const label=typeof raw==='string'?spec.choices.indexOf(raw):-1;
      const index=label>=0?label:value;
      if(Number.isInteger(index)&&index>=0&&index<spec.choices.length)params[spec.key]=index;
      else adapted=true;
    }else if(Number.isFinite(value)){
      params[spec.key]=snappedParameter(spec,value);
      if(Math.abs(params[spec.key]-value)>1e-8)adapted=true;
    }else adapted=true;
  }
  if(kind==='analogOhm'){
    // Some older rows omit the connection. Those instruments started with the resistor connected.
    if(!byKey.has('connection')&&!byKey.has('Lead Connection'))params.connection=2;
    ohmZeroed=restoredOhmZero(r.ohmZeroed);
  }
  if(kind==='multimeter'){
    const historic=Object.fromEntries(Object.entries(params).filter(([key])=>byKey.has(key)||byKey.has(exp.params.find(p=>p.key===key)?.label)));
    params=meterState(historic);
    const auto=['voltage','current','resistance'][params.mode];
    if(auto){metricKey=auto;$('graphMetric').value=auto;updateAxis();}
  }
  restoreClock(r.t);
  syncParams();updateStatus();draw();
  if(r.workshop?.type==='fringe'&&kind==='doubleSlit'){
    openPracticalPanel();
    toast(fringeEyepiece.restore(r.workshop.data)?'Restored eyepiece readings and fringe intervals':'Unable to restore eyepiece state for this record');
    return;
  }
  const clippedTime=Math.abs(t-r.t)>1e-8;
  toast(adapted||clippedTime?'Legacy record restored to current bounds and time range; original readings preserved.':(r.measurement?'Restored parameters, measurement mode, and time':r.source==='simulation'?'Restored legacy parameters and time (no measurement mode or seed stored).':'Restored parameters and time'));
}
function restoreClock(time){
  const sample=exp.sample(evalParams(),time);
  t=sample.t;completed=Boolean(sample.finished);lastTime=null;
  if(animateSweep.has(kind)){
    // Continue the remaining interval from the recorded tick, including older saved rows.
    t=Math.min(8,time);scanTime=t;scanAnchorTime=t;
    sweepStart=params[exp.sweep];completed=t>=8;
  }
}
function exportRecords(){
  reloadRecords();
  const rows=[['Lab','Recorded At','Simulated Time (s)','Data Type','Quantity','Value','Unit','Measurement Mode','Error Seed','Measurement Algorithm']];
  for(const r of filteredRecords().reverse())for(const [type,items]of [['Parameters',r.params],[r.source==='manual'?'Manual Reading':r.source==='simulation'?'Simulation Capture':'Unspecified',r.metrics]])for(const v of items)rows.push([catalog[r.kind].name,new Date(r.created).toISOString(),decimal(r.t,3),type,v.label,v.value,v.unit,r.measurement?(r.measurement.mode==='ideal'?'Ideal Model':'Instrument Realism'):recordMeasurementLabel(r),r.measurement?.seed??'',r.measurement?.algorithm??'']);
  const csv=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));a.href=url;a.download='PhysLab-Lab-Records.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function help(){showModal('Help & Shortcuts','<h3>Choosing &amp; Operating an Apparatus</h3><p>Select any experiment from "All Labs" or a subject category. Drag sliders or type exact values into the numeric input fields and press Enter. Adjusting a parameter resets the simulation. Click Start to run, pause anytime, or adjust playback speed. For time-evolving labs, click the timer badge or click anywhere on the data curve to seek directly to that moment or parameter.</p><h3>Curves &amp; Measurements</h3><p>The analytical curve displays model predictions—hover to inspect exact coordinates and local slope; the amber dot tracks the active reading. After logging measurements, enable the logged-points toggle to overlay hollow sample points taken under matching control conditions. Toggle "Physics Vectors &amp; Overlays" or "Darkroom Optical Lighting" anytime from View Settings.</p><h3>3D Camera &amp; Keyboard Shortcuts</h3><p>In Live 3D mode, drag to orbit with smooth inertia, scroll or pinch to zoom, and Shift-drag to pan. Instrument audio starts muted by default; click the top-bar speaker or press <code>M</code> to toggle sound (remembered locally). Bench shortcuts: <code>Space</code> Start/Pause, <code>.</code> Step forward, <code>F</code> Toggle Projection Mode, <code>R</code> Reset, <code>D</code> Toggle Darkroom Lighting, <code>Z</code> Freeze Frame, <code>A</code> Vector Annotation Pen, <code>1–4</code> Focus apparatus components with notes, and <code>0</code> Reset camera view.</p><h3>Saving &amp; Exporting Results</h3><p>"Log Data Point" records live simulation readouts. "Manual Reading" lets you enter values read directly from scales, dials, or timers. View, analyze, print, or export all saved entries as CSV in "Lab Records".</p>');}
document.addEventListener('click',event=>{
  const b=event.target.closest('button');if(!b)return;
  if(b.dataset.questionYear){return;}
  else if(b.id==='confirmOhmZero'&&kind==='analogOhm'&&params.connection===1){
    const check=exp.sample(params,t);
    if(!check.physZeroed||check.overrange){
      toast(check.zeroError>0?'Needle passed 0 Ω—increase zero-adjust resistance.':'Needle has not reached 0 Ω—decrease zero-adjust resistance.');
      return;
    }
    ohmZeroed=true;operated=true;syncParams();draw();
    $('param-connection')?.focus({preventScroll:true});toast('Range zeroed. Connect the unknown resistor to measure.');
  }
  else if(b.id==='homeResume'&&lastOpened){
    showPage('bench');
    $('experimentName').focus({preventScroll:true});
  }
  else if(b.dataset.lab){
    const entry=b.closest('tr[data-question]')?.querySelector('[data-read]');
    const origin=b.closest('#lawList')?{lawMode:b.dataset.lawMode}:b.dataset.fromKnowledge?{knowledge:b.dataset.fromKnowledge}:b.dataset.fromMock?{mockNo:Number(b.dataset.fromMock)}:b.dataset.fromYear?{year:Number(b.dataset.fromYear),no:b.dataset.fromNo}:entry?{year:Number(entry.dataset.year),no:entry.dataset.read}:b.closest('#libList')?{library:true}:null;
    const step=b.dataset.benchStep&&benchStepForTopic(b.dataset.benchStep);
    if(step&&b.dataset.fromKnowledge&&currentBenchStep?.step===step&&kind===step.lab){
      showPage('bench');currentBenchStep.focus();return;
    }
    const setup=b.benchConditions||(step?.initial?{params:step.initial,time:0}:null);
    selectLab(b.dataset.lab,origin,setup);
    if(b.dataset.thermalMode)openThermal(b.dataset.thermalMode);
    if(step&&step.lab===kind){
      currentBenchStep=mountBenchStep($('benchPage'),step,()=>{
        showPage('knowledge');knowledgeRoom.show(step.topic);
      },origin?.year?()=>$('returnQuestion').click():null,mode=>insight.openProbe(mode));
    }
    if(b.closest('#homePage'))$('experimentName').focus({preventScroll:true});
    if(b.hasAttribute('data-law-mode'))insight.openProbe(b.dataset.lawMode);
  }
  else if(b.dataset.catalogView){catalogView=b.dataset.catalogView;renderCatalog();}
  else if(b.dataset.catalogTopic){
    catalogTopicOrigin={topic:b.dataset.catalogTopic,category:libraryCategory};
    showPage('knowledge');knowledgeRoom.show(b.dataset.catalogTopic);
  }
  else if(b.id==='knLibraryReturn'&&catalogTopicOrigin){
    const back=catalogTopicOrigin;showPage('library',back.category);
    const link=[...$('libList').querySelectorAll('[data-catalog-topic]')].find(button=>button.dataset.catalogTopic===back.topic);
    if(link)link.focus();
  }
  else if(b.dataset.category||b.dataset.nav==='library'){
    $('searchInput').value='';$('courseFilter').value='';$('libraryChapter').value='';catalogView='labs';
    showPage('library',b.dataset.category||'');
  }
  else if(b.dataset.nav){catalogTopicOrigin=null;if(b.dataset.nav==='guangxi'&&$('returnProbe'))$('returnProbe').hidden=true;showPage(b.dataset.nav);}
  else if(b.dataset.restore)restoreRecord(b.dataset.restore);
  else if(b.dataset.delete){const id=b.dataset.delete;showModal('Delete Lab Record','<p>This measurement record will be permanently removed from this browser.</p><button class="sub-button" id="confirmDelete">Delete Record</button>');$('confirmDelete').onclick=()=>{recordStore.remove(id);syncRecords();$('modal').close();renderRecords();if(recordsAreTemporary)toast('Change applied to this session only.');};}
  else if(b.id==='retryModel')selectLab(kind,originQuestion);
});
function changeParameter(key,value){
  operated=true;
  if(tapeState)practical.reset();
  const previous={...params},prevValue=params[key];
  const rawField=exp.params.find(p=>p.key===key);
  params[key]=value;
  if(kind==='analogOhm'){
    if(key==='range'&&value!==prevValue){
      // Switching contacts changes the internal network, never the shaft angle or the external resistor.
      if(ohmKnob===null)ohmKnob=ohmKnobFromTrim(prevValue,previous.trim);
      params.trim=ohmTrimFromKnob(value,ohmKnob);
      ohmZeroed=false;
      toast('×'+10**value+' range not zeroed—'+(params.connection===1?'leads are shorted; adjust or confirm zero':'short the leads to zero-adjust'));
    } else if((key==='battery'||key==='trim')&&value!==prevValue){
      if(key==='trim')ohmKnob=ohmKnobFromTrim(params.range,value);
      ohmZeroed=false;
    }
    if(params.connection===1&&key==='trim'&&prevValue!==value){
      const check=exp.sample({...params,_zeroed:true},0);
      if(check.physZeroed&&!check.overrange)toast('Needle aligned at 0 Ω. Click "Confirm Zero" to confirm.');
    }
  }
  if(kind==='multimeter')params=meterState(params);
  const field=rawField?paramSpec(rawField):null;
  syncParams();
  if(kind==='multimeter'&&key==='mode'){
    const auto=['voltage','current','resistance'][value];
    if(auto&&exp.metrics.some(m=>m.key===auto)){metricKey=auto;$('graphMetric').value=auto;updateAxis();}
  }
  parameterSound(kind,key,previous,params);
  if(displayMode==='photo')setDisplayMode('live');
  resetClock();
  if($('partSelect').value!=='' && field?.choices) alignSelectedPart(true);
}
$('params').addEventListener('focusin',event=>{
  if(event.target.dataset.number && playing) stopClock();
});
$('params').addEventListener('click',event=>{
  const button=event.target.closest('button[data-adjust]');
  if(!button||button.disabled)return;
  const {field:key,adjust}=button.dataset,p=paramSpec(exp.params.find(raw=>raw.key===key));
  const value=adjust==='initial'?p.default:params[key]+(adjust==='more'?p.step:-p.step);
  changeParameter(key,snappedParameter(p,value));
});
$('params').addEventListener('input',event=>{
  const input=event.target,key=input.dataset.param;
  if(!key)return;
  if(input.hasAttribute('data-log-range')){
    const p=paramSpec(exp.params.find(field=>field.key===key));
    changeParameter(key,snappedParameter(p,logValue(p.min,p.max,input.valueAsNumber)));
  }else changeParameter(key,Number(input.value));
});
$('params').addEventListener('change',event=>{
  const input=event.target, key=input.dataset.number;
  if(!key)return;
  const field=paramSpec(exp.params.find(p=>p.key===key));
  if(!Number.isFinite(input.valueAsNumber)){syncParams();return;}
  changeParameter(key,snappedParameter(field,input.valueAsNumber));
});
$('params').addEventListener('keydown',event=>{
  if(event.target.hasAttribute('data-log-range')){
    const key=event.target.dataset.param,p=paramSpec(exp.params.find(field=>field.key===key));
    const value=params[key],actions={ArrowRight:value+p.step,ArrowUp:value+p.step,ArrowLeft:value-p.step,ArrowDown:value-p.step,
      Home:p.min,End:p.max,PageUp:value*10,PageDown:value/10};
    if(Object.hasOwn(actions,event.key)){
      event.preventDefault();changeParameter(key,snappedParameter(p,actions[event.key]));
    }
    return;
  }
  if(!event.target.dataset.number)return;
  if(event.key==='Escape'){syncParams();event.target.blur();}
  if(event.key==='Enter')event.target.blur();
});
$('graphMetric').onchange=()=>{metricKey=$('graphMetric').value;updateAxis();draw();};
$('plotRecords').onchange=()=>drawGraph(t);
$('liveMode').onclick=()=>setDisplayMode('live');
$('photoMode').onclick=()=>setDisplayMode('photo');
$('overallPhoto').onclick=()=>showPhoto(false);
$('detailPhoto').onclick=()=>showPhoto(true);
$('comparePhotos').onclick=()=>{
  const part=detailPhotos[kind];
  const note=inspectionNotes[kind][inspectionParts[kind][part.index].label];
  showModal(exp.name,'<div class="instrument-plate"><figure><img id="plateOverall" alt=""><figcaption>Overall Assembly</figcaption></figure><figure><img id="plateDetail" alt=""><figcaption>'+escapeHtml(part.label)+'</figcaption></figure></div><p id="plateInspectionNote" class="inspection-note">'+escapeHtml(note)+'</p><div class="plate-actions"><small>Blender Studio Render · Default Conditions</small><button class="sub-button" id="inspectPlate">Inspect Component in Live 3D</button></div>');
  $('modal').classList.add('plate-dialog');
  $('plateOverall').src=photoUrl(kind==='pendulum'?'pendulum-studio':kind);
  $('plateOverall').alt=exp.name+' overall assembly';
  $('plateDetail').src=photoUrl(kind+'-detail');$('plateDetail').alt=part.label;
  $('inspectPlate').onclick=()=>{$('modal').close();$('inspectPhoto').click();};
};
$('modal').addEventListener('close',()=>{
  stopFunTimers();
  $('modal').classList.remove('plate-dialog');syncSceneActivity();
  if(page==='bench'&&modelReady)draw();
});
$('inspectPhoto').onclick=()=>{
  setDisplayMode('live');
  $('partSelect').value=String(detailPhotos[kind].index);
  $('partSelect').dispatchEvent(new Event('change'));
};
$('zoomOut').onclick=()=>stepZoom(-1);
$('zoomIn').onclick=()=>stepZoom(1);
$('homeView').onclick=()=>{$('partSelect').value='';alignSelectedPart();};
function alignSelectedPart(preserveZoom=false){
  const value=$('partSelect').value;
  if(!value){scene.resetView(true);showInspectionNote(null);syncCamera();return;}
  if(!modelReady){showInspectionNote(null);return;}
  const target=inspectionParts[kind][Number(value)];
  if(!scene.focusPart(target.nodes,preserveZoom?scene.getView().zoom:target.zoom,preserveZoom?null:target.view)){
    $('partSelect').value='';
    scene.resetView(true);
    toast('Configuration changed; camera reset to full view.');
  }
  if(displayMode==='live')showInspectionNote($('partSelect').value);
  syncCamera();
}
$('partSelect').onchange=()=>{
  if(playing)stopClock();
  alignSelectedPart();
};
$('apparatus').addEventListener('viewchange',syncCamera);
// Route keyboard focus to the same readouts used by the bench, including unavailable values.
const readingsRegion=$('readingsPanel');
const readingReturn=$('benchReadingReturn');
function readDisplayedBench(){
  const clock=(animateSweep.has(kind)?'Sweep time ':'Simulated time ')+$('timeValue').textContent+' s';
  const values=settingsReadings();
  $('benchReadingText').textContent=[exp.name,$('stateText').textContent,values?clock:'',values,'Press Enter to return to apparatus.'].filter(Boolean).join('. ');
  const target=readingsRegion.getClientRects().length?readingsRegion:readingReturn;
  if(target===readingReturn)readingReturn.hidden=false;
  target.setAttribute('aria-describedby','benchReadingText');
  target.focus();
}
for(const target of [readingsRegion,readingReturn]){
  target.addEventListener('blur',()=>{
    target.removeAttribute('aria-describedby');
    $('benchReadingText').textContent='';
    if(target===readingReturn)readingReturn.hidden=true;
  });
}
function returnToApparatus(){(displayMode==='live'?$('apparatus'):$('photoMode')).focus();}
readingReturn.addEventListener('click',returnToApparatus);
readingsRegion.addEventListener('keydown',event=>{
  if(event.target!==readingsRegion||event.key!=='Enter'||event.altKey||event.metaKey||event.ctrlKey)return;
  event.preventDefault();
  if(!event.repeat)returnToApparatus();
});
$('apparatus').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    e.preventDefault();if(!e.repeat)readDisplayedBench();return;
  }
  const turns={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,7],ArrowDown:[0,-7]};
  if(turns[e.key])scene.orbitBy(...turns[e.key]);
  else if(e.key==='+'||e.key==='=')stepZoom(1);
  else if(e.key==='-')stepZoom(-1);
  else if(e.key==='Home'){$('homeView').click();}
  else return;
  e.preventDefault();syncCamera();
});
function syncSmoothEffects(){
  const smooth=$('smoothOpt').checked;
  $('stage').classList.toggle('smooth-hud',smooth);
  document.documentElement.classList.toggle('smooth-ui',smooth);
}
$('smoothOpt').checked=usesSmoothRendering();
syncSmoothEffects();
$('smoothOpt').onchange=()=>{
  setSmoothRendering($('smoothOpt').checked);
  syncSmoothEffects();
  draw();
};
$('gridOpt').onchange=$('trailOpt').onchange=$('annotOpt').onchange=()=>setDisplayMode('live');
$('darkroomBtn').onclick=()=>{setDarkroom(!darkroom);};

// Seeded realistic measurement error mode (keeps theoretical curves pure!)
function syncRealismUI(){
  const on=isRealismEnabled(),sd=getRealismSeed();
  $('realismOpt').checked=on;
  $('realismSeedRow').hidden=!on;
  $('realismSeed').value=String(sd);
  $('realismNote').textContent=realismNote(kind);
  const badge=$('realismBadge');
  badge.hidden=!on;
  if(on)badge.textContent='Error #'+sd;
}
syncRealismUI();
$('realismOpt').onchange=()=>{
  setRealismEnabled($('realismOpt').checked);
  syncRealismUI();
  draw();
  toast(isRealismEnabled()?'Realistic measurement error enabled (Seed #'+getRealismSeed()+'); theoretical curves remain ideal':'Switched back to ideal physical model');
};
$('realismSeed').onchange=()=>{
  const applied=setRealismSeed($('realismSeed').value);
  syncRealismUI();
  draw();
  toast('Switched to error seed #'+applied);
};
$('realismReroll').onclick=()=>{
  const next=rerollRealismSeed();
  syncRealismUI();
  draw();
  toast('Generated new error seed #'+next);
};

// Stage Freeze Frame + Vector Whiteboard Annotation Overlay
let stageFrozen=false,frozenRun=null;
const stageAnnot=mountStageAnnotate($('stage'),$('annotateBtn'));
function setFrozen(next, resumeIfPlayed=true){
  const target=Boolean(next);
  if(target===stageFrozen)return;
  stageFrozen=target;
  $('freezeBtn').setAttribute('aria-pressed',String(stageFrozen));
  $('freezeBanner').hidden=!stageFrozen;
  if(stageFrozen){
    frozenRun={ticket:selection,main:playing,tape:tapeState?.phase==='running',thermal:thermalObserver?.isRunning()};
    if(playing)stopClock();
    if(frozenRun.tape)practical.pause();
    if(frozenRun.thermal)thermalObserver.pause();
    stopLabSounds();
    return;
  }
  const prior=frozenRun;
  frozenRun=null;
  if(!resumeIfPlayed||!prior||prior.ticket!==selection||!modelReady||page!=='bench'||document.hidden||benchPrint)return;
  if(prior.main&&!completed&&!tapeState)startMainClock();
  if(prior.tape&&tapeState?.phase==='paused')practical.resume();
  if(prior.thermal&&microPanel.open)thermalObserver?.resume();
  if(tapeState?.phase==='armed')syncTapeVoice();
}
$('freezeBtn').onclick=()=>{
  if(!modelReady||benchPrint)return;
  setFrozen(!stageFrozen,true);
};
$('annotateBtn').onclick=()=>{
  if(!modelReady)return;
  stageAnnot.toggle();
};
$('soundBtn').onclick=()=>{setSoundEnabled(!isSoundEnabled());syncSoundIcon();syncTapeVoice();syncDecayVoice();};
$('soundExample').onclick=()=>previewLabSound(kind,Number($('practicalPanel').querySelector('[data-field="frequency"],[data-tape-field="frequency"]')?.value)||50);
$('soundVolume').oninput=e=>{setSoundVolume(e.target.valueAsNumber/100);syncSoundIcon();syncTapeVoice();syncDecayVoice();};
$('defaultBtn').onclick=()=>{stopLabSounds();practical?.destroy();practical=null;tapeState=null;params=defaultParams(exp);mountPractical();ohmZeroed=false;ohmKnob=null;syncParams();resetClock();if($('partSelect').value!=='')alignSelectedPart(true);toast('Default parameters restored');};
$('speed').onchange=()=>{
  if(playing){advanceClock(performance.now());if(completed)stopClock();}
  speed=Number($('speed').value);resetRateFeedback(performance.now());syncDecayVoice();
};
$('timeControl').onclick=seekTime;
$('stepBtn').onclick=stepSimulation;
$('playBtn').onclick=togglePlay;$('resetBtn').onclick=()=>{stopLabSounds();practical?.reset?.();tapeState=null;resetClock();};$('guideBtn').onclick=showGuide;
$('recordLab').onchange=$('recordSource').onchange=()=>{recordLimit=recordPageSize;renderRecords();};
$('moreRecords').onclick=()=>{
  const list=$('recordsList'),previous=recordLimit;
  recordLimit+=recordPageSize;
  list.insertAdjacentHTML('beforeend',recordCards(listedRows.slice(previous,recordLimit)));
  $('moreRecords').hidden=listedRows.length<=recordLimit;
  list.children[previous]?.querySelector('.record-restore')?.focus({preventScroll:true});
};
$('captureBtn').onclick=capture;$('manualBtn').onclick=manualReading;$('exportBtn').onclick=exportRecords;$('helpBtn').onclick=help;
$('closeModal').onclick=()=>{stopFunTimers();$('modal').close();};
$('modal').addEventListener('click',e=>{if(e.target===$('modal')){stopFunTimers();$('modal').close();}});
const openFunModal=()=>openClassroomModal(kind,{showModal,closeModal:()=>$('modal').close(),readBench:readBenchSnapshot,applyDemo:applyFunDemo});
if($('funModalBtn'))$('funModalBtn').onclick=openFunModal;
if($('lecternFunBtn'))$('lecternFunBtn').onclick=openFunModal;
function ensureCircuitBench(){
  if(!circuitBench)circuitBench=mountCircuitBench($('circuitBench'),{onRecord:saveCircuitReading});
  return circuitBench;
}
$('circuitWorkshop').addEventListener('toggle',()=>{
  if($('circuitWorkshop').open&&kind==='emf')ensureCircuitBench();
});
function openPracticalPanel(){
  const panel=kind==='emf'?$('circuitWorkshop'):kind==='doubleSlit'?$('fringeEyepiece'):$('practicalPanel');
  if(kind==='doubleSlit'||kind==='emf'){
    const details=kind==='emf'?panel:panel.querySelector('details');
    details.open=true;
    if(kind==='emf')ensureCircuitBench();
    details.querySelector('summary').focus({preventScroll:true});
  }else panel.focus({preventScroll:true});
  panel.scrollIntoView({block:'start'});
}
$('practicalJump').onclick=openPracticalPanel;
$('labKnowledge').onclick=()=>{showPage('knowledge');knowledgeRoom.forLab(kind);};
if($('returnProbe'))$('returnProbe').onclick=()=>{showPage('bench');insight.openProbe();};
$('returnQuestion').onclick=()=>{
  if(!originQuestion)return;
  if(originQuestion.lawMode){
    showPage('laws');const b=Array.from($('lawList').querySelectorAll('[data-law-mode]')).find(el=>el.dataset.lawMode===originQuestion.lawMode&&el.dataset.lab===kind);
    if(b){b.focus({preventScroll:true});b.scrollIntoView({block:'nearest'});}
  }else if(originQuestion.library||originQuestion.record){
    const isLib=originQuestion.library,record=originQuestion.record;
    showPage(isLib?'library':'records',isLib?libraryCategory:'');
    const buttons=isLib?$('libList').querySelectorAll('[data-lab]'):$('recordsList').querySelectorAll('[data-restore]');
    const trigger=Array.from(buttons).find(b=>isLib?b.dataset.lab===kind:b.dataset.restore===record);
    if(trigger){trigger.focus({preventScroll:true});trigger.scrollIntoView({block:'nearest'});}
  }else if(originQuestion.knowledge){showPage('knowledge');knowledgeRoom.show(originQuestion.knowledge);}
  else if(originQuestion.mockNo){
    showPage('challenge');
    const question=$('mock-q-'+originQuestion.mockNo);
    question?.focus({preventScroll:true});question?.scrollIntoView({block:'start'});
  }else{
    showPage('guangxi');focusQuestion(originQuestion.year,originQuestion.no);
  }
};
$('shareStateBtn').onclick=()=>{
  if(playing)stopClock();
  practical?.pause?.();
  showStateShare(showModal,()=>({kind,params:Object.fromEntries(exp.params.map(p=>[p.key,displayParams()[p.key]??p.default])),t,ohmZeroed,measurement:currentMeasurement()}),async state=>{
    const target=selection+1;
    $('modal').close();await selectLab(state.kind);
    if(selection!==target||page!=='bench'||!modelReady)return;
    params=kind==='multimeter'?meterState(state.params):state.params;
    if(kind==='analogOhm')ohmZeroed=restoredOhmZero(state.ohmZeroed);
    restoreMeasurement(state.measurement);restoreClock(state.t);
    syncParams();updateMeterAxis();updateStatus();draw();toast(state.measurement?'Lab conditions loaded':'Parameters and time loaded (legacy code without measurement mode).');
  },catalog);
};
$('printTeacher').onclick=()=>window.print();
// Native File > Print and Ctrl/Cmd+P produce a one-time main-bench snapshot.
// Keep the live nodes, active graph selection and session data intact.
let benchPrint=null;
function printNode(tag,text){
  const el=document.createElement(tag);
  if(text!=null)el.textContent=text;
  return el;
}
function benchSheet(sheet){
  sheet.append(printNode('h1',exp.name));
  const snap=modelReady?readBenchSnapshot():null;
  if(!snap){
    const failed=$('benchPage').dataset.instrumentState==='failed';
    sheet.append(printNode('p',failed?'Apparatus failed to load; reload before printing readouts.':'Loading apparatus; wait until ready to print readouts.'));
    return;
  }
  const p=snap.params,s=snap.sample;
  sheet.append(printNode('p','Lab Bench Snapshot · '+(animateSweep.has(kind)?'Sweep Time ':'Simulated Time ')+decimal(s.t,2)+' s · '+measurementLabel(snap.measurement)));
  let snapSrc='',snapCaption='Reference Assembly Plate';
  try{
    const canvas=$('apparatus');
    if(displayMode==='live'&&canvas&&canvas.dataset.renderer!=='static'&&canvas.width>0&&canvas.height>0){
      scene.setActive(true);
      draw(null,false);
      const dataUrl=canvas.toDataURL('image/png');
      if(dataUrl&&dataUrl.length>4000){
        snapSrc=dataUrl;
        snapCaption='Live 3D Bench Snapshot';
      }
    }
  }catch{}
  if(!snapSrc){
    const photo=$('photoImage');
    const selectedPhoto=displayMode==='photo'&&photo?.getAttribute('src');
    snapSrc=selectedPhoto||photoUrl(kind==='pendulum'?'pendulum-studio':kind)||'';
    if(selectedPhoto)snapCaption=$('photoCaption').textContent||'Apparatus Reference Plate';
  }
  if(snapSrc){
    const stageFig=printNode('figure');stageFig.className='print-stage-snap';
    const img=printNode('img');img.src=snapSrc;img.alt=exp.name+' · '+snapCaption;
    stageFig.append(img,printNode('figcaption',img.alt));
    sheet.append(stageFig);
  }
  function table(heading,rows){
    sheet.append(printNode('h2',heading));
    const tbl=printNode('table'),tbody=tbl.createTBody();
    for(const [label,value] of rows){
      const row=tbody.insertRow(),th=printNode('th',label);th.scope='row';
      row.append(th,printNode('td',value));
    }
    sheet.append(tbl);
  }
  function withUnit(value,unit){return String(value)+(unit?' '+unit:'');}
  sheet.append(printNode('h2','Model Conditions'),printNode('p',exp.guide.note));
  if(exp.guide.formula)sheet.append(printNode('p',exp.guide.formula));
  table('Parameters',exp.params.map(field=>{
    const v=p[field.key]??field.default,digits=exp.paramBounds?.(field.key,p)?.digits??field.digits;
    return [field.label,field.choices?field.choices[v]:withUnit(digits==null?v:decimal(v,digits),field.unit)];
  }));
  const readings=exp.metrics.map(field=>{
    const invalid=unavailableReading(field.key,s);
    return [field.label,invalid||withUnit(decimal(field.read?field.read(s):s[field.key],field.digitsFor?.(p)??field.digits),field.unit)];
  });
  if(s.dialText!=null)readings.push(['Meter Reading',s.dialText]);
  table('Simulated Readouts',readings);
  const note=exp.parameterNotice?.(p);if(note)sheet.append(printNode('p',note));
  const metric=graphField(exp,metricKey);
  const points=$('plotRecords').checked?measuredPoints(records,kind,exp,p,metricKey,s.t,sweepChangesWithTime(exp,metricKey)):[];
  const figure=printNode('figure'),chart=modules["chart.js"].printChart(exp,p,s.t,metricKey,points);
  figure.append(printNode('figcaption',metric.label+' · Theoretical Curve'),printNode('p','Y-Axis: '+$('yAxis').textContent+' · X-Axis: '+$('xAxis').textContent));
  if(chart)figure.append(chart);
  if(!chart?.querySelector('polyline'))figure.append(printNode('p','No valid theoretical curve exists under the current conditions.'));
  if(kind==='analogOhm'&&p.connection===0){
    figure.append(printNode('p','Note: The leads are currently open-circuit (Rₓ → ∞), so circuit current remains I = 0 and the theoretical current curve is a flat zero line. Switch "Lead Connection" to "Shorted Leads" to zero the ohmmeter, then connect the test resistor to view the nonlinear current curve.'));
  }
  if(points.length)figure.append(printNode('p','Hollow markers show previously logged readings taken under identical control conditions.'));
  sheet.append(figure);
  const saved=records.filter(row=>row.kind===kind);
  if(saved.length){
    const lines=saved.slice(0,3).map(row=>[
      (row.source==='manual'?'Manual Reading':row.source==='simulation'?'Simulation Capture':'Legacy Record')+' · '+decimal(row.t,2)+' s'+(recordMeasurementLabel(row)?' · '+recordMeasurementLabel(row):''),
      row.metrics.map(m=>m.label+' '+withUnit(m.value,m.unit)).join(', ')
    ]);
    table('Recent Records for This Lab ('+lines.length+' / '+saved.length+')',lines);
    sheet.append(printNode('p','Each entry reflects the parameters active when recorded. Full parameters and history can be printed from Lab Records.'));
  }
}
function prepareBenchPrint(){
  if(benchPrint||page!=='bench'||document.body.classList.contains('reviewing-record-report'))return;
  const sheet=printNode('article');sheet.className='bench-print-sheet';
  const tape=tapeState?.phase==='running';
  const thermal=thermalObserver?.isRunning();
  benchPrint={sheet,ticket:selection,tape,thermal,resumeAllowed:true};
  // Avoid advancing by minutes when the native print dialog blocks animation frames.
  if(playing){cancelAnimationFrame(frameHandle);lastTime=null;}
  if(tape)practical.pause();
  if(thermal)thermalObserver.pause();
  stopLabSounds();
  benchSheet(sheet);document.body.append(sheet);document.body.classList.add('bench-printing');
}
function finishBenchPrint(){
  if(!benchPrint)return;
  const prior=benchPrint;benchPrint=null;
  prior.sheet.remove();document.body.classList.remove('bench-printing');
  if(!prior.resumeAllowed||page!=='bench'||prior.ticket!==selection||document.hidden||stageFrozen)return;
  if(playing){lastTime=performance.now();resetRateFeedback(lastTime);syncDecayVoice();frameHandle=requestAnimationFrame(tick);}
  if(prior.tape&&tapeState?.phase==='paused')practical.resume();
  if(tapeState?.phase==='armed')syncTapeVoice();
  if(prior.thermal&&microPanel.open)thermalObserver?.resume();
}
window.addEventListener('beforeprint',prepareBenchPrint);
window.addEventListener('afterprint',finishBenchPrint);

$('aboutBtn').onclick=()=>showModal('Curriculum Scope','<p>This simulation tool is designed for pre-lab preparation and conceptual reinforcement; it complements rather than replaces hands-on laboratory work.</p><h3>High School &amp; Introductory Physics Curriculum</h3><p>The laboratory library covers all 21 required student experiments—12 in Core Physics and 9 in Elective Physics—alongside '+(entries.length-requiredIds.size)+' extended laboratory investigations across mechanics, electricity &amp; magnetism, optics &amp; waves, thermodynamics, and modern physics.</p><details><summary>View All 21 Required Labs</summary><ol>'+[...requiredIds].map(id=>'<li>'+escapeHtml(labTitles[id]||catalog[id].name)+'</li>').join('')+'</ol></details><h3>3D Apparatuses &amp; Physics Models</h3><p>Each apparatus is modeled in Blender. Three-dimensional geometry, instrument needles, and analytical curves are computed directly from the governing physical equations, with model assumptions documented inside every Lab Guide.</p>');
$('searchInput').oninput=renderCatalog;$('courseFilter').onchange=renderCatalog;
$('libraryChapter').onchange=renderCatalog;
$('exportCurriculum').onclick=()=>exportCurriculum(curriculumData(),catalog,labTitles,requiredIds);
if($('clearLibrary'))$('clearLibrary').onclick=()=>{
  $('searchInput').value='';$('courseFilter').value='';$('libraryChapter').value='';
  renderCatalog();$('searchInput').focus();
};
$('menuBtn').onclick=()=>setRail(true);$('railScrim').onclick=closeRail;
if($('closeRailBtn'))$('closeRailBtn').onclick=closeRail;
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||e.keyCode===229)return;
  if(document.querySelector('dialog[open]'))return;
  if(e.key==='Escape'){if(e.target?.tagName==='SELECT')return;if(stageAnnot?.active){stageAnnot.setActive(false);return;}lectern.close();closeRail();return;}
  if(e.altKey&&e.key==='ArrowLeft'&&!e.metaKey&&!e.ctrlKey){
    if(!document.body.classList.contains('menu-open')&&!e.target?.closest?.('input,select,textarea,[role="textbox"]')){
      e.preventDefault();goBackPage();return;
    }
  }
  if(e.metaKey||e.ctrlKey||e.altKey||document.body.classList.contains('menu-open'))return;
  if(e.target?.isContentEditable||e.target?.closest?.('input,select,textarea,[role="textbox"]'))return;
  if(e.key==='m'||e.key==='M'){
    e.preventDefault();if(!e.repeat)$('soundBtn').click();
    return;
  }
  if(page!=='bench')return;
  const tag=e.target?.tagName;
  if(e.key==='f'||e.key==='F'){e.preventDefault();if(!e.repeat)$('expandBtn').click();return;}
  if(e.key==='.'){e.preventDefault();stepSimulation();return;}
  if(['BUTTON','SUMMARY','A'].includes(tag)||e.target.closest?.('#practicalPanel'))return;
  if(e.key===' '){e.preventDefault();togglePlay();}
  else if(e.key==='r'||e.key==='R'){e.preventDefault();$('resetBtn').click();}
  else if(e.key==='d'||e.key==='D'){e.preventDefault();setDarkroom(!darkroom);}
  else if(e.key==='z'||e.key==='Z'){e.preventDefault();if(!e.repeat)$('freezeBtn').click();}
  else if(e.key==='a'||e.key==='A'){e.preventDefault();if(!e.repeat)$('annotateBtn').click();}
  else if(e.key==='0'){$('homeView').click();if(displayMode==='photo')showPhoto(false);}
  else if(/^[1-9]$/.test(e.key)){
    const idx=Number(e.key)-1;
    if(inspectionParts[kind]?.[idx]){
      if(displayMode!=='live')setDisplayMode('live');
      $('partSelect').value=String(idx);$('partSelect').dispatchEvent(new Event('change'));
    }
  }
});
document.addEventListener('click',event=>{
  if(!event.target.closest?.('[data-sequence]'))stopAcousticSequence();
},true);
document.addEventListener('input',stopAcousticSequence,true);
document.addEventListener('click',event=>{
  const listen=event.target.closest?.('[data-listen]');
  if(!listen)return;
  if(!isSoundEnabled()||soundVolume()===0){toast('Instrument audio is muted. Adjust volume from the top bar or bench panel.');return;}
  if(listen.dataset.sequence){
    const input=listen.closest('.qop-card')?.querySelector('input[type="range"]');
    if(input)playAcousticSequence(listen,input.valueAsNumber);
  }else if(listen.dataset.listen==='timer')previewTape(50);
  else soundCue(listen.dataset.listen,{limit:140});
});
document.addEventListener('visibilitychange',()=>{
  syncSceneActivity();
  if(!document.hidden){reloadRecords();if(page==='bench'){updateStatus();draw();}return;}
  if(benchPrint)benchPrint.resumeAllowed=false;
  setFrozen(false,false);
  stopFunTimers();
  practical?.pause?.();
  if(playing)stopClock();
  stopLabSounds();stopAcousticSequence();
});
window.addEventListener('pagehide',event=>{
  stopFunTimers();
  if(event.persisted){thermalObserver?.pause();return;}
  thermalObserver?.destroy();thermalObserver=null;
});
bindChartInteraction($('graph'), ({x, sweep}) => {
  operated=true;
  if (sweep) {
    const limited = Math.min(sweep.max, Math.max(sweep.min, x));
    const nearest = sweep.min + Math.round((limited - sweep.min) / sweep.step) * sweep.step;
    changeParameter(sweep.key, Number(Math.min(sweep.max, nearest).toFixed(9)));
  } else {
    if (playing) stopClock(false);
    if(tapeState)practical.reset();
    const state = exp.sample(params, Math.max(0, x));
    t = state.t; completed = Boolean(state.finished); lastTime = null;
    updateStatus(); draw();
  }
});
syncSoundIcon();
let stageResizeFrame=0;
new ResizeObserver(()=>{
  if(!metricNodes.length||page!=='bench'||stageResizeFrame)return;
  stageResizeFrame=requestAnimationFrame(()=>{stageResizeFrame=0;if(metricNodes.length&&page==='bench')draw();});
}).observe($('stage'));
mountCompactPanels($('benchGrid'),()=>{if(modelReady)drawGraph(t);});
$('benchGrid').addEventListener('lecternchange',()=>{if(modelReady)draw();});
observeChartSize($('graph'),()=>{if(metricNodes.length&&page==='bench')drawGraph(t);});
// A teacher can bookmark the bench or an individual instrument on the same offline file.
if($('backPageBtn'))$('backPageBtn').onclick=goBackPage;
function applyHashRoute(initial=false){
  let raw=location.hash.slice(1);
  try{raw=decodeURIComponent(raw);}catch{}
  if(raw==='bench'){selectLab(initial?'pendulum':kind);return;}
  if(raw.startsWith('lab=')&&Object.hasOwn(catalog,raw.slice(4))){selectLab(raw.slice(4));return;}
  if(raw==='home'||raw==='library'||raw==='laws'||raw==='knowledge'||raw==='records'||raw==='teacher'||raw==='credits'){
    showPage(raw);return;
  }
  if(initial)showPage('home');
}
applyHashRoute(true);
window.addEventListener('hashchange',()=>applyHashRoute(false));
navReady=true;syncBackButton();

// Classroom settings reuse the current control handlers and their native persistence.
function settingsRenderer(){
  if(page==='knowledge')return $('knCanvas')?.dataset.renderer||'idle';
  if(page!=='bench')return 'idle';
  return displayMode==='photo'?'photo':$('apparatus').dataset.renderer||'idle';
}
function settingsReadings(){
  if(page!=='bench'||!modelReady)return '';
  const readings=exp.metrics.map((metric,index)=>{
    const value=metricNodes[index],unit=value?.nextElementSibling;
    return value?metric.label+' '+value.textContent+(unit&&!unit.hidden&&unit.textContent?' '+unit.textContent:''):'';
  }).filter(Boolean);
  const dial=$('dialReadout');
  if(!dial.hidden&&dial.textContent)readings.unshift(dial.textContent);
  return readings.join('; ');
}
function openSettingsDestination(target){
  if(target==='backup'){
    showPage('records');
    const panel=$('learningBackup').querySelector('details');
    panel.open=true;
    panel.querySelector('summary').focus();
    panel.scrollIntoView({block:'center'});
  }else if(target==='sources'){
    const tab=document.getElementById('gxTab-papers');
    if(!tab)return;
    showPage('guangxi');
    tab.click();
    const source=$('guangxiPage').querySelector('.gx-sources');
    if(source){
      source.open=true;
      source.querySelector('summary').focus();
      source.scrollIntoView({block:'center'});
    }else tab.focus();
  }else if(target==='guide'||target==='projection'){
    if(page!=='bench')showPage('bench');
    if(target==='projection')$('expandBtn').click();
    else{
      showGuide();
      const conditions=Array.from($('modalContent').querySelectorAll('h3')).find(node=>node.textContent==='Model Conditions');
      if(conditions){
        conditions.tabIndex=-1;
        conditions.focus({preventScroll:true});
        conditions.scrollIntoView({block:'start'});
      }
    }
  }
}
mountLabSettings({
  defaults:{sound:false,volume:55,smooth:false,showRate:false},
  read(){
    const rendererCode=settingsRenderer();
    const renderer=({webgl:'WebGL 3D',software:'Software 3D',static:'Static Apparatus Plate',photo:'Studio Reference Plate',idle:'3D Canvas Idle'})[rendererCode]||'Preparing Renderer';
    const temporary=recordsAreTemporary||progressTemporary;
    const storageState=recordsAreTemporary?'Local storage for measurement records is restricted; export a backup before closing.':
      progressTemporary?'Required lab progress is temporary in this session; export a backup before closing.':'Measurement records are managed locally by this browser.';
    return {
      sound:isSoundEnabled(),volume:Math.round(soundVolume()*100),smooth:usesSmoothRendering(),showRate:showPlaybackRate,
      page,labName:labTitles[kind]||exp.name,condition:exp.guide.note,formula:exp.guide.formula,
      readings:settingsReadings(),renderer,rendererCode,lectern:lectern.active,
      hasSources:Boolean(document.getElementById('gxTab-papers')),recordCount:records.length,temporary,storageState
    };
  },
  set(key,value){
    if(key==='sound'&&typeof value==='boolean'){
      if(isSoundEnabled()!==value)$('soundBtn').click();
    }else if(key==='volume'&&Number.isFinite(value)){
      const slider=$('soundVolume'),next=Math.max(0,Math.min(100,Math.round(value)));
      if(next!==Math.round(soundVolume()*100)){
        slider.value=String(next);
        slider.dispatchEvent(new Event('input',{bubbles:true}));
      }
    }else if(key==='smooth'&&typeof value==='boolean'){
      if(usesSmoothRendering()!==value){
        $('smoothOpt').checked=value;
        $('smoothOpt').dispatchEvent(new Event('change',{bubbles:true}));
        if(page==='knowledge')knowledgeRoom?.show();
      }
    }else if(key==='showRate'&&typeof value==='boolean'&&value!==showPlaybackRate){
      showPlaybackRate=value;
      try{localStorage.setItem('physlab:show-playback-rate:v1',value?'1':'0');}catch{}
      resetRateFeedback(performance.now());
    }
  },
  go:openSettingsDestination,
  pauseForSettings(){
    const wasPlaying=playing||tapeState?.phase==='running'||Boolean(microPanel.querySelector('[data-thermal-action="play"][aria-pressed="true"]'));
    if(playing)stopClock();
    practical?.pause?.();
    thermalObserver?.pause();
    stopLabSounds();
    return wasPlaying;
  },
  syncScene:syncSceneActivity
});
document.dispatchEvent(new Event('physlab-navigation-ready'));

return {};
})();
