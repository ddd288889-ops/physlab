modules["offline-mesh.js"]=(()=>{
// Decode one LZ4 block only when its instrument is selected.
function unpackMesh(encoded, size){
  if(!Number.isInteger(size)||size<1||size>32*1024*1024)throw Error('Invalid apparatus data size');
  const source=atob(encoded),out=new Uint8Array(size);
  let read=0,write=0;
  const next=()=>{if(read>=source.length)throw Error('Apparatus data truncated');return source.charCodeAt(read++);};
  function length(n){
    if(n<15)return n;
    let part;
    do{part=next();n+=part;}while(part===255);
    return n;
  }
  while(read<source.length){
    const token=next(),literals=length(token>>>4);
    if(write+literals>size||read+literals>source.length)throw Error('Invalid apparatus literal length');
    for(let i=0;i<literals;i++)out[write++]=source.charCodeAt(read++);
    if(read===source.length)break;
    const distance=next()+(next()<<8);
    const count=4+length(token&15);
    if(!distance||distance>write||write+count>size)throw Error('Invalid apparatus match sequence');
    for(let i=0;i<count;i++){out[write]=out[write-distance];write++;}
  }
  if(write!==size)throw Error('Incomplete apparatus data');
  return new TextDecoder().decode(out);
}

// Resolve geometry shared-field slice references from a preloaded page map.
function hydrateSharedFields(model, pages){
  const fields=new Map();
  for(const geometry of model.geometry){
    for(const key of ['p','n','i']){
      const ref=geometry[key];
      if(typeof ref==='string')continue;
      const [offset,length]=ref;
      if(!Number.isSafeInteger(offset)||offset<0||!Number.isInteger(length)||length<1)
        throw Error('Invalid shared apparatus data address');
      let value=fields.get(offset);
      if(value===undefined){
        const page=Math.floor(offset/32768),start=offset%32768;
        const text=pages.get(page);
        if(text===undefined)throw Error('Shared geometry data missing from bundle');
        if(start+length>text.length)throw Error('Shared apparatus data truncated');
        value=text.slice(start,start+length);
        fields.set(offset,value);
      }else if(value.length!==length){
        throw Error('Shared apparatus data length conflict');
      }
      geometry[key]=value;
    }
  }
  return model;
}

// Addresses refer to slices of the original base64 fields, never to re-encoded geometry.
// Buffers, DOM references and temporary strings here last only for this model load.
function readEmbeddedMesh(element){
  const model=JSON.parse(element.dataset.bytes
    ? unpackMesh(element.textContent,Number(element.dataset.bytes))
    : element.textContent);
  const pages=new Map();
  for(const geometry of model.geometry){
    for(const key of ['p','n','i']){
      const ref=geometry[key];
      if(typeof ref==='string')continue;
      const [offset,length]=ref;
      if(!Number.isSafeInteger(offset)||offset<0||!Number.isInteger(length)||length<1)
        throw Error('Invalid shared apparatus data address');
      const page=Math.floor(offset/32768);
      if(!pages.has(page)){
        const block=element.ownerDocument.getElementById('physlab-field-'+page);
        if(!block)throw Error('Shared geometry data missing from offline bundle');
        pages.set(page,block.textContent);
      }
    }
  }
  return hydrateSharedFields(model, pages);
}

// Async resolver for split web builds: fetches only the shared pages referenced by this mesh in parallel.
async function resolveRemoteMesh(encoded, bytes, fetchFieldPage){
  const model=JSON.parse(bytes ? unpackMesh(encoded, Number(bytes)) : encoded);
  const needed=new Set();
  for(const geometry of model.geometry){
    for(const key of ['p','n','i']){
      const ref=geometry[key];
      if(typeof ref==='string')continue;
      const [offset,length]=ref;
      if(!Number.isSafeInteger(offset)||offset<0||!Number.isInteger(length)||length<1)
        throw Error('Invalid shared apparatus data address');
      needed.add(Math.floor(offset/32768));
    }
  }
  const pages=new Map();
  if(needed.size){
    const entries=await Promise.all([...needed].map(async page=>[page, await fetchFieldPage(page)]));
    for(const [page, text] of entries)pages.set(page, text);
  }
  return hydrateSharedFields(model, pages);
}

return {unpackMesh, readEmbeddedMesh, resolveRemoteMesh};
})();
