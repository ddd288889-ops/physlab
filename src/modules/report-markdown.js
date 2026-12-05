modules["report-markdown.js"]=(()=>{
const {recordMeasurementLabel}=modules["record-store.js"];
// Records and investigation notes can come from an imported classroom backup.
function literal(value){
  return String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/[\\`*_{}\[\]#|~!]/g,'\\$&').replace(/[\r\n]+/g,' ');
}
function readings(items){
  if(!items.length)return 'Not recorded';
  return items.map(item=>literal(item.label)+' '+literal(item.value)+(item.unit?' '+literal(item.unit):'')).join('; ');
}

function reportMarkdown({scope,name,studentClass,groups,statistics,formatDate,sourceName}){
  const lines=['# Personal Lab Report','',scope,'','Name: '+literal(name||'________')+' | Class: '+literal(studentClass||'________'),''];
  for(const group of groups){
    lines.push('## '+literal(group.name)+' · '+group.rows.length+(group.rows.length===1?' trial':' trials'),'');
    for(const [label,text] of group.notes){
      if(text){lines.push('**'+label+'**','',...text.split(/\r?\n/).map(line=>'> '+literal(line)),'');}
    }
    lines.push('| Recorded | Source | Sim Time | Conditions | Measured / Simulated Readings |','| --- | --- | --- | --- | --- |');
    for(const row of group.rows){
      lines.push('| '+[formatDate(row.created),[sourceName(row.source),recordMeasurementLabel(row)].filter(Boolean).join(' · '),Number(row.t.toFixed(3))+' s',readings(row.params),readings(row.metrics)].join(' | ')+' |');
    }
    lines.push('');
  }
  if(statistics){
    lines.push('## Repeated Measurements & Error Analysis','','**'+literal(statistics.title)+'**','',
      ...statistics.lines.map(line=>'- '+literal(line)),'');
  }
  lines.push('## Conclusion','','Which data set supports your conclusion? State your findings, primary sources of error, and how the measurement could be improved.','','© 2026 PhysLab · Interactive Physics Laboratory','');
  return lines.join('\n');
}

return {reportMarkdown};
})();
