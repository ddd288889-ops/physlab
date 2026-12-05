modules["record-store.js"]=(()=>{
// Separate keys let two open workbenches save or delete different observations independently.
const legacyKey='physlab:measurements:v1';
const rowPrefix='physlab:measurement:v2:';
const pendingKey='physlab:measurements:pending:v2';

function decode(raw){
  try{return JSON.parse(raw);}catch{return undefined;}
}

function createRecordStore(storage,valid,session=null){
  let rows=new Map(),legacyRows=new Map(),readFailed=false;
  const pending=new Map();
  let backupPresent=false;
  try{
    const backup=decode(session?.getItem(pendingKey));
    if(Array.isArray(backup)){
      backupPresent=true;
      for(const item of backup){
        if(!Array.isArray(item))continue;
        const [id,row]=item;
        if(typeof id==='string'&&(row===null||(valid(row)&&row.id===id)))pending.set(id,row);
      }
    }
  }catch{}
  function apply(target,id,value){
    if(value===null)target.delete(id);
    else if(valid(value)&&value.id===id)target.set(id,value);
  }
  function read(){
    try{
      const saved=decode(storage.getItem(legacyKey)),next=new Map();
      if(Array.isArray(saved))for(const row of saved)if(valid(row))next.set(row.id,row);
      const prior=new Map(next);
      for(let i=0;i<storage.length;i++){
        const key=storage.key(i);
        if(!key?.startsWith(rowPrefix))continue;
        const raw=storage.getItem(key);
        if(raw!==null)apply(next,key.slice(rowPrefix.length),decode(raw));
      }
      rows=next;legacyRows=prior;readFailed=false;
    }catch{readFailed=true;}
    for(const [id,row] of pending)apply(rows,id,row);
  }
  function commit(){
    if(storage)for(const [key,value] of pending){
      try{
        // A tombstone suppresses an old array entry without rewriting unrelated v1 data.
        if(value===null&&!legacyRows.has(key))storage.removeItem(rowPrefix+key);
        else storage.setItem(rowPrefix+key,JSON.stringify(value));
        pending.delete(key);
      }catch{continue;}
    }
    try{
      if(pending.size){
        session?.setItem(pendingKey,JSON.stringify([...pending]));
        backupPresent=true;
      }else if(backupPresent){
        session?.removeItem(pendingKey);
        backupPresent=false;
      }
    }catch{}
  }
  function save(id,row){
    apply(rows,id,row);
    pending.set(id,row);
    commit();
    if(readFailed&&storage)read();
  }
  read();
  if(pending.size)commit();
  return {
    get rows(){return Array.from(rows.values()).sort((a,b)=>b.created-a.created||b.id.localeCompare(a.id));},
    get temporary(){return readFailed||pending.size>0;},
    isPending(id){return pending.has(id);},
    add(row){save(row.id,row);},
    remove(id){save(id,null);},
    sync(key){
      if(key===null||key===legacyKey){read();return true;}
      if(!key?.startsWith(rowPrefix))return false;
      const id=key.slice(rowPrefix.length);
      if(pending.has(id))return true;
      try{
        // A newer write may already exist by the time this event is delivered.
        const raw=storage.getItem(key);
        if(legacyRows.has(id))rows.set(id,legacyRows.get(id));
        else rows.delete(id);
        if(raw!==null)apply(rows,id,decode(raw));
      }catch{readFailed=true;}
      return true;
    }
  };
}

const funLegacyKey='physlab.fun.v1';
const funPrefix='physlab.fun.v2:';
function funMarkKey(group,id){return funPrefix+group+':'+id;}
function createFunMarks(getStorage,ids){
  const pending={badges:new Set(),quizzes:new Set()};
  function read(){
    const result={badges:{},quizzes:{}};
    try{
      const storage=getStorage();
      const legacy=decode(storage.getItem(funLegacyKey));
      for(const group of Object.keys(result))for(const id of ids){
        if(legacy?.[group]?.[id]===true||storage.getItem(funMarkKey(group,id))==='1')result[group][id]=true;
      }
    }catch{}
    for(const group of Object.keys(pending))for(const id of pending[group])result[group][id]=true;
    return result;
  }
  function mark(group,id){
    try{getStorage().setItem(funMarkKey(group,id),'1');pending[group].delete(id);return true;}
    catch{pending[group].add(id);return false;}
  }
  function affects(key){return key===null||key===funLegacyKey||key?.startsWith(funPrefix);}
  return {read,mark,affects};
}

const measurementAlgorithm='instrument-v2';
function validMeasurementContext(value){
  return value!=null&&typeof value==='object'&&!Array.isArray(value)
    &&Object.keys(value).every(key=>['mode','seed','algorithm'].includes(key))
    &&(value.mode==='ideal'||value.mode==='instrument')
    &&Number.isInteger(value.seed)&&value.seed>=1000&&value.seed<=9999
    &&value.algorithm===measurementAlgorithm;
}
function measurementLabel(value){
  if(!validMeasurementContext(value))return 'Measurement conditions not recorded (legacy)';
  return value.mode==='instrument'?'Instrument reading · Seed '+value.seed+' · '+value.algorithm:'Ideal reading';
}
function recordMeasurementLabel(row){
  return row.source==='simulation'&&!row.workshop?measurementLabel(row.measurement):'';
}
return {createRecordStore,createFunMarks,funMarkKey,measurementAlgorithm,validMeasurementContext,measurementLabel,recordMeasurementLabel};
})();
