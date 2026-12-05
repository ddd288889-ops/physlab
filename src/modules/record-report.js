modules["record-report.js"]=(()=>{
const {recordMeasurementLabel}=modules["record-store.js"];
const {catalog, labTitles}=modules["catalog.js"];
const {inquiryDraft}=modules["inquiry-draft.js"];
const {reportMarkdown}=modules["report-markdown.js"];

const labName=id=>labTitles[id]||catalog[id]?.name||id;
const sourceName=source=>source==='manual'?'Manual Entry':source==='simulation'?'Simulated Sample':'Unspecified';

function mountRecordReport(trigger,options){
  const doc=trigger.ownerDocument,win=doc.defaultView;
  const timeFormat=new Intl.DateTimeFormat('en-US',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
  let preview=null,returnY=0;
  function element(tag,value,className){
    const item=doc.createElement(tag);
    if(value!=null)item.textContent=value;
    if(className)item.className=className;
    return item;
  }
  function close(){
    if(!preview)return;
    preview.remove();preview=null;
    doc.body.classList.remove('reviewing-record-report');
    doc.removeEventListener('keydown',onKey);
    win.scrollTo(0,returnY);
    if(trigger.isConnected&&!trigger.disabled)trigger.focus({preventScroll:true});
  }
  function onKey(e){
    if(e.key==='Escape'){e.preventDefault();close();}
  }
  function button(label,action){
    const node=element('button',label,'sub-button');
    node.type='button';node.onclick=action;return node;
  }
  function identity(label){
    const group=element('label',null,'report-identity');
    group.append(element('span',label));
    const field=doc.createElement('input'),printed=element('span','','report-printed-identity');
    field.maxLength=40;field.autocomplete='off';field.placeholder='Optional';
    field.oninput=()=>{printed.textContent=field.value;};
    group.append(field,printed);return group;
  }
  function readings(cells){
    const cell=element('td');
    if(!cells.length){cell.textContent='Not recorded';return cell;}
    for(const entry of cells){
      const line=element('div',null,'report-value');
      line.append(element('span',entry.label),element('strong',String(entry.value)+(entry.unit?' '+entry.unit:'')));
      cell.append(line);
    }
    return cell;
  }
  function group({name,rows,notes}){
    const section=element('section',null,'report-group');
    section.append(element('h2',name+' · '+rows.length+(rows.length===1?' trial':' trials')));
    if(notes.some(([,text])=>text)){
      const block=element('dl',null,'report-inquiry');
      for(const [title,text] of notes){
        if(text)block.append(element('dt',title),element('dd',text));
      }
      section.append(block);
    }
    const table=element('table'),head=table.createTHead().insertRow();
    for(const name of ['Timestamp & Source','Conditions','Measured / Simulated Readings']){
      const column=element('th',name);column.scope='col';head.append(column);
    }
    const body=table.createTBody();
    for(const row of rows){
      const tr=body.insertRow(),meta=tr.insertCell();
      const date=element('time',timeFormat.format(row.created));date.dateTime=new Date(row.created).toISOString();
      meta.append(date,element('span',[sourceName(row.source),recordMeasurementLabel(row)].filter(Boolean).join(' · ')),element('span','Sim time '+Number(row.t.toFixed(3))+' s'));
      tr.append(readings(row.params),readings(row.metrics));
    }
    section.append(table);return section;
  }
  function open(){
    const rows=[...options.getRows()].sort((a,b)=>a.created-b.created||a.id.localeCompare(b.id));
    if(!rows.length){trigger.disabled=true;return;}
    const scope=options.getScope(),groups=new Map();
    for(const row of rows){
      if(!groups.has(row.kind))groups.set(row.kind,[]);
      groups.get(row.kind).push(row);
    }
    const sections=Array.from(groups,([lab,observations])=>{
      const draft=inquiryDraft(lab);
      return {name:labName(lab),rows:observations,notes:[['Current Prediction',draft.get('prediction')],['Current Reasoning',draft.get('reasoning')]]};
    });
    const statistics=options.getStatistics?.();
    returnY=win.scrollY;
    preview=element('main',null,'record-report-shell');
    const toolbar=element('div',null,'record-report-toolbar');
    const feedback=element('span');feedback.setAttribute('role','status');
    const print=button('Print / Save PDF',()=>{
      try{win.print();}catch{feedback.textContent='Unable to open print dialog automatically. Use your browser menu to print this report.';}
    });

    const paper=element('article',null,'record-report-sheet');
    const title=element('h1','Personal Lab Report');title.tabIndex=-1;
    const scopeText=(scope.lab?labName(scope.lab):'All Labs')+' · '+(scope.source?sourceName(scope.source):'All Sources');
    paper.append(title,element('p',scopeText,'report-scope'));
    const who=element('div',null,'report-identities');
    who.append(identity('Name'),identity('Class'));paper.append(who);
    paper.append(element('p',rows.length+(rows.length===1?' trial':' trials')+' across '+groups.size+(groups.size===1?' lab.':' labs.'),'report-summary'));
    const first=timeFormat.format(rows[0].created),last=timeFormat.format(rows[rows.length-1].created);
    paper.append(element('p','Recorded: '+first+(first!==last?' to '+last:''),'report-clock'));
    if(options.isTemporary?.())paper.append(element('p','Some records are stored only in temporary browser memory. Print this report or export a learning backup.','report-temporary'));
    for(const part of sections)paper.append(group(part));
    if(statistics){
      const block=element('section',null,'report-statistics');
      block.append(element('h2','Repeated Measurements & Error Analysis'),element('p',statistics.title));
      for(const line of statistics.lines)block.append(element('p',line));
      paper.append(block);
    }
    const download=button('Download Markdown Draft',()=>{
      const [name,studentClass]=Array.from(who.querySelectorAll('input'),field=>field.value.trim());
      const text=reportMarkdown({scope:scopeText,name,studentClass,groups:sections,statistics,formatDate:timeFormat.format,sourceName});
      const file=new Blob([text],{type:'text/markdown;charset=utf-8'});
      const link=doc.createElement('a');
      const url=win.URL.createObjectURL(file);
      link.href=url;link.download='PhysLab-Lab-Report-Draft.md';link.hidden=true;
      toolbar.append(link);link.click();link.remove();
      win.setTimeout(()=>win.URL.revokeObjectURL(url),3000);
    });
    toolbar.append(button('Back to Records',close),print,download,feedback);
    paper.append(element('footer','© 2026 PhysLab · Interactive Physics Laboratory'));
    const bottom=button('Back to Records',close);bottom.classList.add('report-end');
    preview.append(toolbar,paper,bottom);doc.body.append(preview);
    doc.body.classList.add('reviewing-record-report');doc.addEventListener('keydown',onKey);
    win.scrollTo(0,0);title.focus({preventScroll:true});
  }
  trigger.onclick=open;
  return {update(count){trigger.disabled=!count;},close};
}

return {mountRecordReport};
})();
