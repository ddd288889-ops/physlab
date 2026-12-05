modules["probe-directory.js"]=(()=>{
const {catalog, labTitles, subjects}=modules["catalog.js"];
const {photoShelf}=modules["catalog-photo.js"];
const {gxPapers}=modules["gx-papers.js"];
const {lawProbes, probeReferences}=modules["probe-catalog.js"];

const norm=text=>text.normalize('NFKC').toLowerCase();
function mountProbeDirectory(root){
  const doc=root.ownerDocument;
  function el(tag,text,cls){
    const n=doc.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;
  }
  const search=root.querySelector('#lawQuery'),subject=root.querySelector('#lawSubject'),list=root.querySelector('#lawList'),count=root.querySelector('#lawCount'),clear=root.querySelector('#lawClear');
  const updatePhotos=photoShelf(list);
  for(const name of Object.keys(subjects))subject.add(new Option(name,name));
  const papers=new Map(gxPapers.map(p=>[p.year,p.paper]));
  const rows=Object.entries(catalog).map(([id,lab])=>{
    const refs=probeReferences(id);
    const bibliography=refs.map(q=>[q.year+'/'+q.no,q.year+' Q'+q.no,papers.get(q.year),q.relation,q.reason].join(' ')).join(' ');
    return {id,lab,title:labTitles[id]||lab.name,terms:norm([labTitles[id],lab.name,lab.category,bibliography].join(' ')),modes:lawProbes[id]};
  });
  function render(){
    const text=norm(search.value.trim()).replace(/(\d{4})\s*(?:q|#)\s*(\d+)/g,'$1/$2');
    const words=text.split(/\s+/).filter(Boolean);let found=0,benches=0;
    const cards=doc.createDocumentFragment();
    for(const row of rows){
      if(subject.value&&row.lab.category!==subject.value)continue;
      const chosen=row.modes.filter(m=>{
        const haystack=row.terms+' '+norm([m.title,m.question,m.condition,m.control.label].join(' '));
        return words.every(w=>haystack.includes(w));
      });
      if(!chosen.length)continue;
      benches++;found+=chosen.length;
      const card=el('article',null,'law-catalog-card'),head=el('header'),img=el('img'),body=el('div');
      img.alt='';img.decoding='async';img.dataset.studioView=row.id;
      body.append(el('small',row.lab.category),el('h2',row.title));head.append(img,body);card.append(head);
      for(const m of chosen){
        const b=el('button');b.type='button';b.dataset.lab=row.id;b.dataset.lawMode=m.id;
        b.append(el('strong',m.title),el('span',m.question));card.append(b);
      }
      cards.append(card);
    }
    if(!found)cards.append(el('p','No matching physics laws found. Try a physical quantity, lab name, or year/item.','empty'));
    list.replaceChildren(cards);updatePhotos();count.textContent=benches+(benches===1?' lab · ':' labs · ')+found+(found===1?' probe':' probes');
    clear.hidden=!search.value&&!subject.value;
  }
  search.oninput=subject.onchange=render;
  clear.onclick=()=>{search.value='';subject.value='';render();search.focus();};
  render();
}

return {mountProbeDirectory};
})();
