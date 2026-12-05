modules["compact-panels.js"]=(()=>{
// Keep a student's phone layout when rotating the device or returning from projection.
function mountCompactPanels(grid,onGraphReveal){
  const doc=grid.ownerDocument;
  const narrow=doc.defaultView.matchMedia('(max-width:600px)');
  const panels=Array.from(grid.querySelectorAll('[data-fold-panel]'),button=>({
    button,body:doc.getElementById(button.getAttribute('aria-controls')),
    panel:button.closest('section'),collapsed:false,
  }));
  function sync(){
    const compact=narrow.matches&&!doc.body.classList.contains('lectern-open');
    for(const item of panels){
      const folded=compact&&item.collapsed;
      const revealed=item.body.hidden&&!folded;
      item.button.hidden=!compact;
      item.button.setAttribute('aria-expanded',String(!folded));
      item.button.setAttribute('aria-label',(folded?'Expand ':'Collapse ')+item.button.dataset.foldPanel);
      item.button.textContent=folded?'Expand':'Collapse';
      item.body.hidden=folded;
      item.panel.classList.toggle('panel-folded',folded);
      if(revealed&&item.body.id==='graphBody')onGraphReveal();
    }
  }
  for(const item of panels){
    item.button.addEventListener('click',()=>{item.collapsed=!item.collapsed;sync();});
    const shortcut=doc.querySelector('.bench-shortcuts a[href="#'+item.panel.id+'"]');
    if(shortcut)shortcut.addEventListener('click',()=>{item.collapsed=false;sync();});
  }
  if(narrow.addEventListener)narrow.addEventListener('change',sync);
  else narrow.addListener(sync);
  grid.addEventListener('benchreveal',event=>{
    const item=panels.find(p=>p.panel.contains(event.target));
    if(item&&item.collapsed){item.collapsed=false;sync();}
  });
  grid.addEventListener('lecternchange',sync);
  sync();
}

return {mountCompactPanels};
})();
