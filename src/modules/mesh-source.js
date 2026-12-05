modules["mesh-source.js"]=(()=>{
const {readEmbeddedMesh, resolveRemoteMesh}=modules["offline-mesh.js"];
const SAFE_ID=/^[a-zA-Z0-9-]+$/;
const SAFE_BASE=/^\.\/assets\/[a-zA-Z0-9._-]+$/;
const SAFE_REL_JSON=/^(?:audio\/sound-samples\.json|i18n\/(?:zh|ja|ko|es|fr|de|pt)\.json)$/;
const meshPacketCache=new Map();
const jsonAssetCache=new Map();
let fieldPoolPromise=null;

function getAssetBase(){
  if(typeof document==='undefined')return '';
  const meta=document.querySelector('meta[name="physlab-assets"]');
  const base=meta?String(meta.getAttribute('content')||'').trim():'';
  return SAFE_BASE.test(base)?base:'';
}

function fetchFieldPool(base){
  if(!fieldPoolPromise){
    fieldPoolPromise=fetch(base+'/fields-pool.json',{credentials:'same-origin'})
      .then(res=>{if(!res.ok)throw Error('Shared geometry pool HTTP '+res.status);return res.json();})
      .catch(err=>{fieldPoolPromise=null;throw err;});
  }
  return fieldPoolPromise;
}

function fetchMeshPacket(base, key){
  let pending=meshPacketCache.get(key);
  if(!pending){
    pending=fetch(base+'/meshes/'+key+'.json',{credentials:'same-origin'})
      .then(res=>{if(!res.ok)throw Error('Apparatus mesh HTTP '+res.status);return res.json();})
      .catch(err=>{meshPacketCache.delete(key);throw err;});
    meshPacketCache.set(key,pending);
  }
  return pending;
}

// Register the versioned offline Service Worker strictly in Web Split Mode after load.
if(typeof window!=='undefined'&&typeof navigator!=='undefined'&&'serviceWorker' in navigator){
  const assetBase=getAssetBase();
  const secureOrigin=location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1';
  if(assetBase&&secureOrigin){
    window.addEventListener('load',()=>{
      navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
    },{once:true});
  }
}

// Resolve on a microtask so cached models and first-time decoding use the same API.
function readMesh(id) {
  return Promise.resolve().then(async ()=>{
    if(typeof id!=='string'||!SAFE_ID.test(id))throw Error('Invalid apparatus identifier');
    const prefix=id.startsWith('knowledge-')?'physlab-kmesh-':'physlab-mesh-';
    const key=prefix+id;
    const element=typeof document!=='undefined'?document.getElementById(key):null;
    if(element)return readEmbeddedMesh(element);
    const base=getAssetBase();
    if(!base)throw Error('Apparatus mesh missing from offline bundle');
    const [pkt, pool]=await Promise.all([fetchMeshPacket(base, key), fetchFieldPool(base)]);
    return resolveRemoteMesh(pkt.lz4, pkt.bytes, async page=>{
      if(!Array.isArray(pool)||typeof pool[page]!=='string')throw Error('Shared geometry page missing');
      return pool[page];
    });
  });
}

function fetchAssetJson(relPath){
  if(typeof relPath!=='string'||!SAFE_REL_JSON.test(relPath))return Promise.reject(Error('Invalid asset path'));
  const base=getAssetBase();
  if(!base)return Promise.resolve(null);
  let pending=jsonAssetCache.get(relPath);
  if(!pending){
    pending=fetch(base+'/'+relPath,{credentials:'same-origin'})
      .then(res=>{if(!res.ok)throw Error('Asset HTTP '+res.status);return res.json();})
      .catch(err=>{jsonAssetCache.delete(relPath);throw err;});
    jsonAssetCache.set(relPath,pending);
  }
  return pending;
}

return {readMesh, fetchAssetJson};
})();
