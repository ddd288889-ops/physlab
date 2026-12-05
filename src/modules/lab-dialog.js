modules["lab-dialog.js"]=(()=>{
// Some older WebKit builds expose <dialog> as a plain element. Give only the
// app's dialogs the missing behavior, including dynamically created exam figures.
const activeDialogs=new WeakMap();
const feedbackRegion=new WeakMap(), openingOrder=new WeakMap();
let nextOpening=0;

// A single live region follows the top layer. Detached figure dialogs may remove
// themselves before their close listeners run, so retain the actual region node.
function dialogFeedback(doc){
  const node=feedbackRegion.get(doc)||doc.getElementById('toast');
  if(!node)return null;
  if(!feedbackRegion.has(doc)){
    feedbackRegion.set(doc,node);
    doc.addEventListener('fullscreenchange',()=>dialogFeedback(doc));
    doc.addEventListener('lecternchange',()=>dialogFeedback(doc),true);
  }
  const lectern=doc.body.classList.contains('lectern-open')&&doc.getElementById('benchGrid');
  let host=doc.fullscreenElement||lectern||doc.body,order=0;
  for(const dialog of doc.querySelectorAll('dialog[open]')){
    const opened=openingOrder.get(dialog)||0;
    if(opened>order){order=opened;host=dialog;}
  }
  if(node.parentNode!==host){
    node.classList.remove('on');node.textContent='';host.append(node);
  }
  return node;
}
function routeFeedback(dialog){
  if(!openingOrder.has(dialog))dialog.addEventListener('close',()=>dialogFeedback(dialog.ownerDocument));
  openingOrder.set(dialog,++nextOpening);dialogFeedback(dialog.ownerDocument);
}
const focusable='button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
function controls(dialog){
  return Array.from(dialog.querySelectorAll(focusable)).filter(el=>el.getClientRects().length&&el.tabIndex>=0);
}

function openLabDialog(dialog){
  if(typeof dialog.showModal==='function'&&typeof dialog.close==='function'){
    dialog.showModal();routeFeedback(dialog);return;
  }
  if(dialog.hasAttribute('open'))return;
  const doc=dialog.ownerDocument,previous=doc.activeElement;
  const stack=activeDialogs.get(doc)||[];stack.push(dialog);activeDialogs.set(doc,stack);
  const isTop=()=>stack[stack.length-1]===dialog;
  const curtain=doc.createElement('div');
  curtain.className='lab-dialog-curtain';
  if(stack.length>1){curtain.style.zIndex=32000+2*stack.length;dialog.style.zIndex=32001+2*stack.length;}
  curtain.setAttribute('aria-hidden','true');
  dialog.before(curtain);
  if(!('open' in dialog))Object.defineProperty(dialog,'open',{get(){return this.hasAttribute('open');}});
  dialog.setAttribute('open','');routeFeedback(dialog);dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
  if(!dialog.hasAttribute('tabindex'))dialog.tabIndex=-1;
  function focusFirst(){(dialog.querySelector('[autofocus]')||controls(dialog)[0]||dialog).focus();}
  function keepFocus(event){if(isTop()&&!dialog.contains(event.target))focusFirst();}
  function close(value){
    if(!dialog.hasAttribute('open'))return;
    if(value!==undefined)dialog.returnValue=String(value);
    doc.removeEventListener('keydown',key);
    doc.removeEventListener('focusin',keepFocus);
    dialog.removeEventListener('submit',submit);
    stack.splice(stack.indexOf(dialog),1);
    dialog.removeAttribute('open');dialog.removeAttribute('aria-modal');dialog.style.removeProperty('z-index');curtain.remove();
    if(previous&&previous.isConnected)previous.focus({preventScroll:true});
    dialog.dispatchEvent(new Event('close'));
  }
  function cancel(){if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))close();}
  function key(event){
    if(!isTop()||event.defaultPrevented||event.isComposing)return;
    if(event.key==='Escape'){event.preventDefault();cancel();return;}
    if(event.key!=='Tab')return;
    const items=controls(dialog),first=items[0],last=items[items.length-1],active=doc.activeElement;
    if(!first||(event.shiftKey&&(active===first||active===dialog))||(!event.shiftKey&&active===last)){
      event.preventDefault();(event.shiftKey?last||dialog:first||dialog).focus();
    }
  }
  function submit(event){
    if(event.defaultPrevented||event.target.getAttribute('method')!=='dialog')return;
    event.preventDefault();close(event.submitter&&event.submitter.value);
  }
  dialog.close=close;
  curtain.onclick=cancel;dialog.addEventListener('submit',submit);
  doc.addEventListener('focusin',keepFocus);doc.addEventListener('keydown',key);
  focusFirst();
}

return {dialogFeedback, openLabDialog};
})();
