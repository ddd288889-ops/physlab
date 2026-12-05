modules["lab-settings.js"]=(()=>{
const {openLabDialog}=modules["lab-dialog.js"];
const {icon}=modules["icons.js"];
const {applyDisplayPrefs}=modules["lab-display-prefs.js"];
const i18n=modules["i18n.js"];
const key='physlab:preferences:v1', backupKey='physlab:last-json-export:v1';
const defaults={textSize:'standard',contrast:'system',motion:'system',touchMode:'orbit',conditions:false,backupReminder:true};
const choices={textSize:['standard','large'],contrast:['system','high'],motion:['system','reduce'],touchMode:['orbit','scroll']};
// These are the learning stores written by this release, including migrated v1 rows.
const resetKey='physlab:learning-reset:v1';
const learningNames=new Set(['physlab:measurements:v1','physlab:measurements:pending:v2','physlab:practice:v1','physlab.fun.v1','physlab.digital-meter.ma-fuse.v1',backupKey]);
const learningPrefixes=['physlab:measurement:v2:','physlab:practice:v1:','physlab:inquiry:v1:','physlab.fun.v2:'];
function learningKeys(store){
  const keys=[];
  for(let i=0;i<store.length;i++){
    const name=store.key(i);
    if(name&&(learningNames.has(name)||learningPrefixes.some(prefix=>name.startsWith(prefix))))keys.push(name);
  }
  return keys;
}
function clearSessionLearning(epoch){
  const storage=window.sessionStorage;
  for(const name of learningKeys(storage))storage.removeItem(name);
  storage.setItem(resetKey,epoch);
}
let currentEpoch=null;
// Run before app.js can restore a previous tab's pending measurements.
try{
  currentEpoch=window.localStorage.getItem(resetKey);
  if(currentEpoch&&window.sessionStorage.getItem(resetKey)!==currentEpoch)clearSessionLearning(currentEpoch);
}catch{}
function checkClassChange(){
  let latest;
  try{latest=window.localStorage.getItem(resetKey);}catch{return;}
  if(!latest||latest===currentEpoch)return;
  currentEpoch=latest;
  try{clearSessionLearning(latest);}catch{}
  window.location.reload();
}
window.addEventListener('storage',event=>{if(event.key===resetKey)checkClassChange();});
window.addEventListener('pageshow',checkClassChange);
window.addEventListener('focus',checkClassChange);
const tabs=[['display','Display & Controls','sliders'],['classroom','Classroom Tools','book'],['data','Local Data','notebook']];
function sanitize(input){
  const prefs={...defaults};
  if(input && typeof input==='object'){
    for(const k of Object.keys(choices))if(choices[k].includes(input[k]))prefs[k]=input[k];
    for(const k of ['conditions','backupReminder'])if(typeof input[k]==='boolean')prefs[k]=input[k];
  }
  return prefs;
}
function row(key,title,hint,control){
  return '<div class="ls-row"><div class="ls-row-copy"><span class="ls-row-label" id="ls-label-'+key+'">'+title+'</span><span class="ls-row-note" id="ls-note-'+key+'">'+hint+'</span></div>'+control+'</div>';
}
function choice(key,title,hint,labels){
  const buttons=choices[key].map((v,i)=>'<button type="button" data-pref="'+key+'" data-value="'+v+'" aria-pressed="false">'+labels[i]+'</button>').join('');
  return row(key,title,hint,'<div class="ls-choice" role="group" aria-labelledby="ls-label-'+key+'" aria-describedby="ls-note-'+key+'">'+buttons+'</div>');
}
function toggle(key,title,hint){
  return row(key,title,hint,'<button type="button" class="ls-switch" role="switch" aria-checked="false" data-toggle="'+key+'" aria-labelledby="ls-label-'+key+'" aria-describedby="ls-note-'+key+'"><span aria-hidden="true"></span></button>');
}
function action(go,label,symbol){
  return '<button type="button" class="ls-action" data-go="'+go+'">'+icon(symbol)+'<span>'+label+'</span>'+icon('chevronRight')+'</button>';
}
function panel(name,title,body){
  return '<section class="ls-panel" id="ls-panel-'+name+'" role="tabpanel" aria-labelledby="ls-tab-'+name+'" tabindex="0" hidden>'+(title?'<h3 class="ls-panel-title">'+title+'</h3>':'')+body+'</section>';
}
function mountLabSettings(adapter){
  let prefs,storageOK=true,lastBackup=null,activeTab='display',opener=null;
  function load(k){
    let value;
    try{value=localStorage.getItem(k);}catch{storageOK=false;return null;}
    try{return JSON.parse(value);}catch{return null;}
  }
  prefs=sanitize(load(key));applyDisplayPrefs(prefs);
  function readBackup(){
    const saved=load(backupKey);
    if(saved&&Number.isSafeInteger(saved.time)&&saved.time>0&&saved.time<=Date.now()+60000)lastBackup=saved.time;
  }
  readBackup();
  const doc=document,byId=id=>doc.getElementById(id);
  const modal=doc.createElement('dialog');modal.id='labSettingsDialog';modal.className='lab-settings-dialog';
  modal.setAttribute('aria-labelledby','ls-title');
  modal.innerHTML='<div class="ls-shell"><header class="ls-head"><div class="ls-heading"><span class="ls-symbol" aria-hidden="true">'+icon('sliders')+'</span><h2 id="ls-title">Lab Settings</h2></div><button type="button" data-settings-close class="ls-close" aria-label="Close settings">'+icon('close')+'</button></header>'+
    '<div class="ls-tabs" role="tablist" aria-label="Settings categories">'+tabs.map(([id,name,symbol])=>'<button class="ls-tab" type="button" role="tab" id="ls-tab-'+id+'" data-tab="'+id+'" aria-controls="ls-panel-'+id+'">'+icon(symbol)+name+'</button>').join('')+'</div>'+
    '<div class="ls-scroll">'+panel('display','Reading & Touch',
      row('language','Language','Switch interface language. Defaults to English.',
        '<select id="labSettingsLanguage" class="ls-select" data-i18n-skip="1" aria-labelledby="ls-label-language" aria-describedby="ls-note-language">'+
        (i18n?i18n.LANGUAGES.map(l=>'<option value="'+l.code+'">'+l.label+'</option>').join(''):'<option value="en">English</option>')+
        '</select>')+
      choice('textSize','Text Size','Enlarge navigation, lab parameters, and readings.',['Standard','Large'])+
      choice('contrast','Text Contrast','Increase contrast for text, borders, and keyboard focus.',['System','High Contrast'])+
      choice('motion','Interface Motion','Reduce UI transitions while keeping simulations at your chosen speed.',['System','Reduced'])+
      choice('touchMode','Canvas Touch','Choose what dragging a finger across the stage does.',['Orbit Apparatus','Scroll Page'])+
      '<h3 class="ls-panel-title">Rendering & Performance</h3>'+toggle('smooth','Smooth Mode','Lower dynamic drawing load for slower school computers.')+
      toggle('showRate','Show Actual Playback Rate','Display live speed multiplier and frame rate while running.')+
      '<p class="ls-fact">'+icon('signal')+'<span>Current Renderer</span><strong data-renderer></strong></p>')+
    panel('classroom','Apparatus Audio',
      toggle('sound','Apparatus Audio','Play mechanical and instrument sounds during experiments.')+
      row('volume','Volume','Adjustable while apparatus audio is enabled.','<div class="ls-volume"><input type="range" min="0" max="100" step="1" id="labSettingsVolume" aria-labelledby="ls-label-volume" aria-describedby="ls-note-volume"><output for="labSettingsVolume"></output></div>')+
      '<h3 class="ls-panel-title">Lab & Model</h3>'+toggle('conditions','Show Model Assumptions on Bench','Display the physical assumptions above the parameter controls.')+
      '<div class="ls-study"><h4 data-lab-title></h4><p data-condition></p><p class="ls-formula" data-formula></p></div>'+
      '<button type="button" data-read class="ls-action">'+icon('activity')+'<span>View Current Readings</span>'+icon('down')+'</button><div class="ls-readout" role="status" aria-live="polite" hidden data-reading></div>'+
      action('guide','Open Lab Guide','book')+action('projection','Enter Presenter Mode','expand')+'')+
    panel('data','',
      '<div class="ls-data-overview"><div><h4>Lab Records</h4><p data-storage-state></p></div><span class="ls-count"><b data-count></b> records</span></div>'+
      '<button type="button" class="ls-action" data-usage>'+icon('signal')+'<span>Check Local Storage Usage</span>'+icon('down')+'</button><p class="ls-readout" data-usage-result role="status" hidden></p>'+
      toggle('backupReminder','Backup Reminder','Remind you on the Records page if you have measurements and no backup in the last 7 days.')+
      '<p class="ls-last">Last learning backup<span data-last-backup></span></p>'+action('backup','Backup & Transfer','download')+
      '<p class="ls-data-note">JSON backups transfer your measurements, core lab progress, and inquiry drafts. CSV files can be exported from the Records page for spreadsheet analysis. Anyone sharing the same browser profile can see local records. Save a JSON backup before switching computers.</p>'+
      '<details class="ls-erase"><summary>Shared Computer · Clear Lab Data</summary><p>This clears all measurements, inquiry drafts, core lab progress, and exploration badges in this browser storage, and resets the multimeter fuse. Downloaded files, audio, and display settings are kept. Other PhysLab tabs using this storage will reload.</p>'+
      '<label><input type="checkbox" data-erase-consent> I have handled my backups and want to clear this data</label><div><button type="button" data-erase-cancel>Cancel</button><button type="button" data-erase disabled>Clear & Reload</button></div><p data-erase-status role="status"></p></details>')+
    '</div><div class="ls-feedback" aria-live="polite" role="status" hidden></div>'+
    '<footer class="ls-foot"><button type="button" class="ls-reset" data-reset>Reset to Defaults</button><button type="button" class="ls-done" data-settings-close>Done</button></footer>'+
    '<div class="ls-confirm" hidden><span>Reset display, audio, and reminder settings to defaults? Your lab records and progress will be kept.</span><div><button type="button" data-cancel-reset>Cancel</button><button type="button" class="ls-done" data-confirm-reset>Confirm Reset</button></div></div></div>';
  doc.body.append(modal);
  const find=s=>modal.querySelector(s),all=s=>Array.from(modal.querySelectorAll(s));
  const infoPanel=doc.createElement('aside');infoPanel.className='ls-model-note';infoPanel.hidden=true;
  infoPanel.innerHTML='<strong>Model Assumptions</strong><p></p>';
  byId('parameterBody').prepend(infoPanel);
  const reminder=doc.createElement('aside');reminder.className='ls-backup-note';reminder.hidden=true;
  reminder.innerHTML='<p></p><button type="button">Backup & Transfer</button>';
  byId('learningBackup').before(reminder);
  reminder.querySelector('button').onclick=()=>adapter.go('backup');
  let usageTimer=null;
  function cancelUsage(){
    clearTimeout(usageTimer);usageTimer=null;find('[data-usage]').disabled=false;
  }
  function inspectUsage(){
    const out=find('[data-usage-result]'),button=find('[data-usage]');
    cancelUsage();out.hidden=false;out.textContent='Calculating local PhysLab storage…';button.disabled=true;
    let next=0,bytes=0;
    function batch(){
      try{
        const store=window.localStorage,end=store.length,stop=Math.min(next+64,end);
        while(next<stop){
          const name=store.key(next++);
          if(!name||!/^physlab[.:-]/i.test(name))continue;
          const value=store.getItem(name);
          if(value!==null)bytes+=2*(name.length+value.length);
        }
        if(next<end){usageTimer=setTimeout(batch,0);return;}
        const size=bytes<1024?'under 1 KiB':bytes<1048576?Math.round(bytes/1024)+' KiB':(bytes/1048576).toFixed(2)+' MiB';
        out.textContent='PhysLab local data uses about '+size+' (UTF-16 estimate). '+
          (bytes>=3*1048576?'Storage usage is growing; consider exporting a learning backup.':'Browser storage quotas vary by device.');
      }catch{out.textContent='Browser storage access is restricted. Export a learning backup while this page is open.';}
      cancelUsage();
    }
    batch();
  }
  function persist(){
    try{localStorage.setItem(key,JSON.stringify(prefs));storageOK=true;}
    catch{storageOK=false;}
  }
  const temporaryMessage='Browser cannot save preferences right now; settings apply to this session only.';
  function message(text){
    const el=find('.ls-feedback');el.textContent=text;el.hidden=!text;
  }
  function external(state){
    infoPanel.hidden=!prefs.conditions||!state.condition;
    if(!infoPanel.hidden)infoPanel.querySelector('p').textContent=state.condition;
    const due=state.recordCount>0&&(!lastBackup||Date.now()-lastBackup>=7*86400000);
    reminder.hidden=!(state.page==='records'&&(state.temporary||(prefs.backupReminder&&due)));
    if(!reminder.hidden)reminder.querySelector('p').textContent=state.temporary?'This page has temporary records. Save a learning backup before closing.':'You have local lab records; consider saving a learning backup.';
  }
  function sync(){
    const state=adapter.read();
    external(state);
    if(!modal.hasAttribute('open'))return;
    for(const b of all('[data-pref]'))b.setAttribute('aria-pressed',String(prefs[b.dataset.pref]===b.dataset.value));
    for(const b of all('[data-toggle]')){
      const k=b.dataset.toggle;
      b.setAttribute('aria-checked',String(k in prefs?prefs[k]:Boolean(state[k])));
    }
    const langSel=find('#labSettingsLanguage');
    if(langSel&&i18n)langSel.value=i18n.getLanguage();
    const volume=find('#labSettingsVolume');volume.value=String(state.volume);volume.disabled=!state.sound;
    find('output[for="labSettingsVolume"]').textContent=state.volume+'%';
    find('[data-renderer]').textContent=state.renderer;
    find('[data-lab-title]').textContent=state.labName;
    find('[data-condition]').textContent=state.condition||'See the lab guide for model assumptions.';
    const formula=find('[data-formula]');formula.textContent=state.formula;formula.hidden=!state.formula;
    find('[data-count]').textContent=String(state.recordCount);
    find('[data-storage-state]').textContent=state.storageState;
    find('[data-last-backup]').textContent=lastBackup?new Date(lastBackup).toLocaleDateString('en-US'):'No backup created yet';
    const srcBtn=find('[data-go="sources"]');if(srcBtn)srcBtn.hidden=!state.hasSources;
    find('[data-go="projection"] span').textContent=state.lectern?'Return to Presenter Mode':'Enter Presenter Mode';
    find('[data-read]').disabled=state.page!=='bench';
    find('[data-read]').title=state.page==='bench'?'Show live experiment readings':'Open the lab bench to view live readings';
  }
  function cancelErase(){
    find('.ls-erase').open=false;find('[data-erase-consent]').checked=false;
    find('[data-erase]').disabled=true;find('[data-erase-status]').textContent='';
  }
  function eraseLearning(){
    if(!find('.ls-erase').open||!find('[data-erase-consent]').checked)return;
    try{
      const local=window.localStorage,session=window.sessionStorage;
      const localKeys=learningKeys(local),tabKeys=learningKeys(session);
      const epoch=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
      for(const k of tabKeys)session.removeItem(k);
      for(const k of localKeys)local.removeItem(k);
      session.setItem(resetKey,epoch);local.setItem(resetKey,epoch);
      currentEpoch=epoch;window.location.reload();
    }catch{
      find('[data-erase-status]').textContent='Browser storage access is restricted, so full erasure cannot be confirmed. Back up any visible records first, then clear site data in your browser or close this private session.';
    }
  }
  find('[data-erase-consent]').addEventListener('change',e=>{find('[data-erase]').disabled=!e.target.checked;});
  find('.ls-erase').addEventListener('toggle',e=>{if(!e.target.open)cancelErase();});
  function selectTab(id,focus=false){
    cancelErase();
    activeTab=id;
    for(const [name] of tabs){
      const b=byId('ls-tab-'+name),on=name===id;
      b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;
      byId('ls-panel-'+name).hidden=!on;
    }
    find('.ls-scroll').scrollTop=0;
    if(focus)byId('ls-tab-'+id).focus({preventScroll:true});
  }
  function restorePrompt(show){
    find('.ls-confirm').hidden=!show;find('.ls-foot').hidden=show;
    if(show)find('[data-cancel-reset]').focus();
  }
  let openedInFullscreen=null;
  doc.addEventListener('fullscreenchange',()=>{
    if(!modal.open||!openedInFullscreen||doc.fullscreenElement)return;
    // Some browsers reserve Escape for exiting native fullscreen. Dismiss its
    // child dialog as well and return keyboard focus to the visible toolbar.
    opener=doc.body.classList.contains('lectern-open')?byId('lecternSettingsBtn'):byId('labSettingsBtn');
    modal.close();
  });
  function open(button){
    if(modal.open)return;
    opener=button;openedInFullscreen=doc.fullscreenElement;
    const parent=doc.fullscreenElement||(doc.body.classList.contains('lectern-open')&&byId('benchGrid'))||doc.body;
    if(modal.parentNode!==parent)parent.append(modal);
    const paused=adapter.pauseForSettings();
    selectTab(activeTab);restorePrompt(false);
    const readout=find('[data-reading]');readout.hidden=true;readout.textContent='';
    openLabDialog(modal);adapter.syncScene();sync();
    message([paused?'Simulation paused; return to the bench to resume.':'',storageOK?'':temporaryMessage].filter(Boolean).join(' '));
    byId('ls-tab-'+activeTab).focus({preventScroll:true});
  }
  function launch(id,anchor,projected){
    const b=doc.createElement('button');b.type='button';b.id=id;b.title='Lab Settings';
    b.setAttribute('aria-label','Lab Settings');b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls',modal.id);
    b.className='icon-button ls-launch'+(projected?' ls-projected':'');
    b.innerHTML=icon('sliders')+'<span>Settings</span>';
    anchor.before(b);b.onclick=()=>open(b);
  }
  launch('labSettingsBtn',byId('helpBtn'),false);launch('lecternSettingsBtn',byId('expandBtn'),true);
  // Restore focus only on dismissal. A command leaving this dialog sets focus at its destination.
  let destination=null;
  modal.addEventListener('close',()=>{
    openedInFullscreen=null;cancelErase();cancelUsage();find('[data-usage-result]').hidden=true;
    const go=destination;destination=null;
    if(modal.parentNode!==doc.body)doc.body.append(modal);
    adapter.syncScene();
    if(go)adapter.go(go);
    else if(opener&&opener.isConnected&&opener.getClientRects().length)opener.focus({preventScroll:true});
    opener=null;
  });
  function goTo(name){
    // Requesting fullscreen needs the original trusted click; waiting for the dialog's close event loses it.
    if(name==='projection'){
      const already=adapter.read().lectern;
      opener=null;
      modal.close();
      if(!already)adapter.go(name);
      else byId('expandBtn').focus({preventScroll:true});
    }else{destination=name;modal.close();}
  }
  modal.addEventListener('click',event=>{
    if(event.target===modal){
      const r=modal.getBoundingClientRect();
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)modal.close();
      return;
    }
    const b=event.target.closest('button');if(!b||b.disabled)return;
    if(b.hasAttribute('data-settings-close')){modal.close();return;}
    if(b.dataset.tab){selectTab(b.dataset.tab,true);return;}
    if(b.dataset.go){goTo(b.dataset.go);return;}
    if(b.hasAttribute('data-erase-cancel')){cancelErase();find('.ls-erase summary').focus();return;}
    if(b.hasAttribute('data-erase')){eraseLearning();return;}
    if(b.hasAttribute('data-usage')){inspectUsage();return;}
    if(b.hasAttribute('data-read')){
      const r=find('[data-reading]');r.hidden=false;r.textContent=adapter.read().readings||'No readings available for the current lab yet.';return;
    }
    if(b.hasAttribute('data-reset')){restorePrompt(true);return;}
    if(b.hasAttribute('data-cancel-reset')){restorePrompt(false);find('[data-reset]').focus();return;}
    if(b.hasAttribute('data-confirm-reset')){
      prefs={...defaults};applyDisplayPrefs(prefs);
      if(i18n&&i18n.getLanguage()!=='en')i18n.setLanguage('en').catch(()=>{});
      for(const k of Object.keys(adapter.defaults))adapter.set(k,adapter.defaults[k]);
      persist();restorePrompt(false);find('[data-reset]').focus();sync();
      message(storageOK?'Restored default settings.':temporaryMessage);return;
    }
    if(b.dataset.pref){
      const k=b.dataset.pref;prefs[k]=b.dataset.value;applyDisplayPrefs(prefs);
    }else if(b.dataset.toggle){
      const k=b.dataset.toggle;
      if(Object.hasOwn(prefs,k))prefs[k]=!prefs[k];
      else adapter.set(k,!adapter.read()[k]);
    }else return;
    persist();sync();message(storageOK?'':temporaryMessage);
  });
  const langSelect=find('#labSettingsLanguage');
  if(langSelect&&i18n){
    langSelect.addEventListener('change',async ()=>{
      const target=langSelect.value;
      langSelect.disabled=true;
      message('Switching language\u2026');
      try{
        await i18n.setLanguage(target);
        sync();
        message('Language switched');
      }catch{
        langSelect.value=i18n.getLanguage();
        message('Unable to load language pack right now.');
      }finally{
        langSelect.disabled=false;
      }
    });
    doc.addEventListener('physlab:language-change',()=>{langSelect.value=i18n.getLanguage();});
  }
  find('#labSettingsVolume').addEventListener('input',e=>{
    adapter.set('volume',e.target.valueAsNumber);sync();
  });
  find('#labSettingsVolume').addEventListener('change',()=>{persist();message(storageOK?'':temporaryMessage);});
  find('.ls-tabs').addEventListener('keydown',e=>{
    const ids=tabs.map(t=>t[0]),i=ids.indexOf(activeTab);
    const next={ArrowRight:ids[(i+1)%ids.length],ArrowLeft:ids[(i+ids.length-1)%ids.length],Home:ids[0],End:ids.at(-1)}[e.key];
    if(next){e.preventDefault();selectTab(next,true);}
  });
  doc.addEventListener('physlab:settings-context',sync);
  doc.addEventListener('physlab:backup-generated',()=>{
    lastBackup=Date.now();
    try{localStorage.setItem(backupKey,JSON.stringify({time:lastBackup}));}catch{}
    sync();
  });
  window.addEventListener('storage',e=>{
    if(e.key===key||e.key===null){
      prefs=sanitize(load(key));applyDisplayPrefs(prefs);sync();
    }
    if(e.key===backupKey||e.key===null){lastBackup=null;readBackup();sync();}
  });
  selectTab(activeTab);sync();
}
return {mountLabSettings};
})();

