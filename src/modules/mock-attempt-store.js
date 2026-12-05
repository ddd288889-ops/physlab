modules["mock-attempt-store.js"]=(()=>({
  mockAttemptStore:()=>({
    allSnapshots:()=>({}),load:()=>null,save:()=>{},clear:()=>{},keys:()=>[],
    storageKey:id=>"physlab.mock."+id,exportData:()=>({}),importData:()=>({added:0,kept:0})
  })
}))();
