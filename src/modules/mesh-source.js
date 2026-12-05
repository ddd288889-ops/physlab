modules["mesh-source.js"]=(()=>{
const {readEmbeddedMesh}=modules["offline-mesh.js"];

// Resolve on a microtask so cached models and first-time decoding use the same API.
function readMesh(id) {
  return Promise.resolve().then(()=>{
    const prefix=id.startsWith('knowledge-')?'physlab-kmesh-':'physlab-mesh-';
    const element=document.getElementById(prefix+id);
    if(!element)throw Error('Apparatus mesh missing from offline bundle');
    return readEmbeddedMesh(element);
  });
}

return {readMesh};
})();
