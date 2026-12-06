modules["i18n.js"]=(()=>{
const STORAGE_KEY='physlab:lang:v1';
// Native language labels encoded with escapes so the default English bundle keeps zero raw CJK bytes.
const LANGUAGES=[
  {code:'en',label:'English'},
  {code:'zh',label:'\u7b80\u4f53\u4e2d\u6587'},
  {code:'ja',label:'\u65e5\u672c\u8a9e'},
  {code:'ko',label:'\ud55c\uad6d\uc5b4'},
  {code:'es',label:'Espa\u00f1ol'},
  {code:'fr',label:'Fran\u00e7ais'},
  {code:'de',label:'Deutsch'},
  {code:'pt',label:'Portugu\u00eas'}
];
const SUPPORTED=new Set(LANGUAGES.map(l=>l.code));
const ATTRS=['placeholder','title','aria-label'];
const SKIP_TAGS=new Set(['SCRIPT','STYLE','NOSCRIPT','TEXTAREA']);
const HAS_LETTERS=/[A-Za-z]{2}/;

const packCache=new Map();
const origText=new WeakMap();
const appliedText=new WeakMap();
const origAttrs=new WeakMap();
const appliedAttrs=new WeakMap();

let currentLang='en';
let currentPack=null;
let origDocTitle=typeof document!=='undefined'?document.title:'';
let appliedDocTitle='';
let observer=null;
let applying=false;
let pendingNodes=new Set();
let flushQueued=false;
let switchSeq=0;

function readSavedLang(){
  try{
    const saved=localStorage.getItem(STORAGE_KEY);
    return saved&&SUPPORTED.has(saved)?saved:'en';
  }catch{return 'en';}
}

function saveLang(code){
  try{localStorage.setItem(STORAGE_KEY,code);}catch{}
}

function normalize(s){
  return s.replace(/\s+/g,' ').trim();
}

function lookupDirect(dict, key){
  if(!dict||!key)return null;
  if(Object.hasOwn(dict,key))return dict[key];
  return null;
}

function translateString(raw, pack){
  if(!pack||!raw||!HAS_LETTERS.test(raw))return null;
  const lead=(raw.match(/^\s*/)||[''])[0];
  const trail=(raw.match(/\s*$/)||[''])[0];
  const core=normalize(raw);
  if(!core)return null;
  const dict=pack.strings;
  const pats=pack.patterns||{};

  const direct=lookupDirect(dict, core);
  if(direct!==null)return lead+direct+trail;

  // Parameterized dynamic UI templates
  let m;
  if((m=/^Step\s+(.+)$/.exec(core))&&pats.step){
    return lead+pats.step.replace('{val}',m[1])+trail;
  }
  if((m=/^Loading\s+"(.+)"\.\.\.$/.exec(core))&&pats.loading){
    const inner=lookupDirect(dict,m[1])||m[1];
    return lead+pats.loading.replace('{name}',inner)+trail;
  }
  if((m=/^(\d+)\s+Labs$/.exec(core))&&pats.labsCount){
    return lead+pats.labsCount.replace('{n}',m[1])+trail;
  }
  if((m=/^(\d+)\s+logged$/.exec(core))&&pats.loggedCount){
    return lead+pats.loggedCount.replace('{n}',m[1])+trail;
  }
  if((m=/^(\d+)\s+models$/.exec(core))&&pats.modelsCount){
    return lead+pats.modelsCount.replace('{n}',m[1])+trail;
  }
  if((m=/^(\d+)\s+records$/.exec(core))&&pats.recordsCount){
    return lead+pats.recordsCount.replace('{n}',m[1])+trail;
  }
  if((m=/^Resume\s*\u00b7\s*(.+?)\s*\u2192$/.exec(core))&&pats.resumeLab){
    const inner=lookupDirect(dict,m[1])||m[1];
    return lead+pats.resumeLab.replace('{name}',inner)+trail;
  }
  if((m=/^(\d+)\s*\/\s*(\d+)\s+Explorer Badges$/.exec(core))&&pats.badgesRatio){
    return lead+pats.badgesRatio.replace('{n}',m[1]).replace('{total}',m[2])+trail;
  }
  if((m=/^Explore\s+(.+)$/.exec(core))&&pats.exploreLab){
    const inner=lookupDirect(dict,m[1])||m[1];
    return lead+pats.exploreLab.replace('{name}',inner)+trail;
  }
  if((m=/^Works Offline\s*\u00b7\s*Stored Locally Only\s*\u00b7\s*(.+)$/.exec(core))&&pats.offlineFooter){
    return lead+pats.offlineFooter.replace('{ver}',m[1])+trail;
  }
  if((m=/^(.+?)\s*\u00b7\s*Stories \/ Poll \/ Challenge\s*\u00b7\s*Badges\s*(\d+)\/(\d+)$/.exec(core))&&pats.funSummary){
    const inner=lookupDirect(dict,m[1])||m[1];
    return lead+pats.funSummary.replace('{tag}',inner).replace('{n}',m[2]).replace('{total}',m[3])+trail;
  }
  if((m=/^Launch 3D Demo\s*\u00b7\s*(.+)$/.exec(core))&&pats.launchDemo){
    const inner=lookupDirect(dict,m[1])||m[1];
    return lead+pats.launchDemo.replace('{label}',inner)+trail;
  }
  if((m=/^Displacement of A rel\. to B:\s*(.+)$/.exec(core))&&pats.relDisp){
    return lead+pats.relDisp.replace('{val}',m[1])+trail;
  }
  if((m=/^Velocity of A rel\. to B \(m\/s\)\s*=\s*(.+)$/.exec(core))&&pats.relVel){
    return lead+pats.relVel.replace('{val}',m[1])+trail;
  }
  if((m=/^(\d+)\s+labs\s*\u00b7\s*(\d+)\s+probes$/.exec(core))&&pats.labsProbes){
    return lead+pats.labsProbes.replace('{labs}',m[1]).replace('{probes}',m[2])+trail;
  }
  if(core.includes(' \u00b7 ')){
    const parts=core.split(' \u00b7 ');
    let changed=false;
    const mapped=parts.map(p=>{
      const tr=lookupDirect(dict,p);
      if(tr!==null){changed=true;return tr;}
      return p;
    });
    if(changed)return lead+mapped.join(' \u00b7 ')+trail;
  }
  if(core.includes(' / ')){
    const parts=core.split(' / ');
    let changed=false;
    const mapped=parts.map(p=>{
      const tr=lookupDirect(dict,p);
      if(tr!==null){changed=true;return tr;}
      return p;
    });
    if(changed)return lead+mapped.join(' / ')+trail;
  }
  return null;
}

function isSkippedElement(el){
  if(!el||el.nodeType!==1)return true;
  if(SKIP_TAGS.has(el.tagName))return true;
  if(el.closest&&el.closest('[data-i18n-skip]'))return true;
  return false;
}

function processTextNode(node, pack){
  const parent=node.parentElement;
  if(!parent||isSkippedElement(parent))return;
  const val=node.nodeValue;
  if(val===null||val==='')return;

  // Detect fresh English updates written by app logic while another language is active
  if(!origText.has(node)||(appliedText.has(node)&&val!==appliedText.get(node))){
    origText.set(node,val);
  }
  const source=origText.get(node);
  if(!pack){
    if(val!==source)node.nodeValue=source;
    appliedText.delete(node);
    return;
  }
  const translated=translateString(source,pack);
  if(translated!==null&&translated!==val){
    node.nodeValue=translated;
    appliedText.set(node,translated);
  }else if(translated!==null){
    appliedText.set(node,translated);
  }else if(val!==source){
    node.nodeValue=source;
    appliedText.delete(node);
  }
}

function processElementAttrs(el, pack){
  if(isSkippedElement(el))return;
  let oMap=origAttrs.get(el);
  let aMap=appliedAttrs.get(el);
  for(const attr of ATTRS){
    if(!el.hasAttribute(attr))continue;
    const val=el.getAttribute(attr);
    if(!val)continue;
    if(!oMap){oMap=new Map();origAttrs.set(el,oMap);}
    if(!aMap){aMap=new Map();appliedAttrs.set(el,aMap);}
    if(!oMap.has(attr)||(aMap.has(attr)&&val!==aMap.get(attr))){
      oMap.set(attr,val);
    }
    const source=oMap.get(attr);
    if(!pack){
      if(val!==source)el.setAttribute(attr,source);
      aMap.delete(attr);
      continue;
    }
    const translated=translateString(source,pack);
    if(translated!==null){
      if(val!==translated)el.setAttribute(attr,translated);
      aMap.set(attr,translated);
    }else if(val!==source){
      el.setAttribute(attr,source);
      aMap.delete(attr);
    }
  }
}

function translateSubtree(root, pack){
  if(!root||typeof document==='undefined')return;
  if(root.nodeType===3){
    processTextNode(root,pack);
    return;
  }
  if(root.nodeType===1){
    if(isSkippedElement(root))return;
    processElementAttrs(root,pack);
  }
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
  let cur=walker.nextNode();
  while(cur){
    if(cur.nodeType===3)processTextNode(cur,pack);
    else if(cur.nodeType===1)processElementAttrs(cur,pack);
    cur=walker.nextNode();
  }
}

function syncTitle(pack){
  if(typeof document==='undefined')return;
  const cur=document.title;
  if(!origDocTitle||(appliedDocTitle&&cur!==appliedDocTitle)){
    origDocTitle=cur;
  }
  if(!pack){
    if(cur!==origDocTitle)document.title=origDocTitle;
    appliedDocTitle='';
    return;
  }
  const tr=translateString(origDocTitle,pack);
  if(tr){
    if(cur!==tr)document.title=tr;
    appliedDocTitle=tr;
  }
}

function flushPending(){
  flushQueued=false;
  if(!pendingNodes.size||currentLang==='en'||!currentPack){pendingNodes.clear();return;}
  const nodes=Array.from(pendingNodes);
  pendingNodes.clear();
  applying=true;
  try{
    for(const n of nodes){
      if(n.isConnected)translateSubtree(n,currentPack);
    }
    syncTitle(currentPack);
  }finally{applying=false;}
}

function ensureObserver(){
  if(typeof MutationObserver!=='function'||typeof document==='undefined')return;
  if(!observer){
    observer=new MutationObserver(mutations=>{
      if(applying||currentLang==='en'||!currentPack)return;
      for(const m of mutations){
        if(m.type==='characterData'){
          pendingNodes.add(m.target);
        }else if(m.type==='attributes'){
          pendingNodes.add(m.target);
        }else if(m.type==='childList'){
          for(const added of m.addedNodes)pendingNodes.add(added);
        }
      }
      if(pendingNodes.size&&!flushQueued){
        flushQueued=true;
        queueMicrotask(flushPending);
      }
    });
  }
  observer.observe(document.body,{
    childList:true,subtree:true,characterData:true,
    attributes:true,attributeFilter:ATTRS
  });
}

function stopObserver(){
  if(observer)observer.disconnect();
  pendingNodes.clear();
  flushQueued=false;
}

async function loadPack(code){
  if(code==='en')return null;
  if(packCache.has(code))return packCache.get(code);
  // 1. Offline single-file embedded JSON block
  if(typeof document!=='undefined'){
    const el=document.getElementById('physlab-i18n-'+code);
    if(el&&el.textContent){
      const parsed=JSON.parse(el.textContent);
      packCache.set(code,parsed);
      return parsed;
    }
  }
  // 2. Web split mode audited same-origin asset fetch
  const loader=modules["mesh-source.js"];
  if(!loader||typeof loader.fetchAssetJson!=='function'){
    throw Error('Language pack loader unavailable');
  }
  const data=await loader.fetchAssetJson('i18n/'+code+'.json');
  if(!data||!data.strings)throw Error('Invalid language pack');
  packCache.set(code,data);
  return data;
}

function applyPack(code, pack){
  currentLang=code;
  currentPack=pack;
  if(typeof document==='undefined')return;
  document.documentElement.lang=code;
  applying=true;
  try{
    if(code==='en')stopObserver();
    translateSubtree(document.body,pack);
    syncTitle(pack);
    if(code!=='en')ensureObserver();
  }finally{applying=false;}
  document.dispatchEvent(new CustomEvent('physlab:language-change',{detail:{lang:code}}));
}

async function setLanguage(code, options={}){
  const next=SUPPORTED.has(code)?code:'en';
  const seq=++switchSeq;
  if(next==='en'){
    if(options.persist!==false)saveLang('en');
    applyPack('en',null);
    return 'en';
  }
  const pack=await loadPack(next);
  if(seq!==switchSeq)return currentLang;
  if(options.persist!==false)saveLang(next);
  applyPack(next,pack);
  return next;
}

function getLanguage(){return currentLang;}

function initI18n(){
  const saved=readSavedLang();
  if(saved!=='en'){
    setLanguage(saved,{persist:false}).catch(()=>{applyPack('en',null);});
  }
}

if(typeof document!=='undefined'){
  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',initI18n,{once:true});
  }else{
    queueMicrotask(initI18n);
  }
}

return {LANGUAGES, getLanguage, setLanguage, initI18n};
})();
