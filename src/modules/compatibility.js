modules["compatibility.js"]=(()=>{
// Keep the offline build usable in Chromium 86, shipped before these two APIs.
function installCompatibility(){
  if(typeof Object.hasOwn!=='function'){
    Object.defineProperty(Object,'hasOwn',{configurable:true,writable:true,value(object,key){
      return Object.prototype.hasOwnProperty.call(object,key);
    }});
  }
  if(typeof Array.prototype.at!=='function'){
    Object.defineProperty(Array.prototype,'at',{configurable:true,writable:true,value(index){
      const offset=Math.trunc(Number(index)||0);
      const position=offset<0?this.length+offset:offset;
      return position<0||position>=this.length?undefined:this[position];
    }});
  }
  if(typeof document==='undefined')return;
  const test=document.createElement('dialog');
  if(typeof test.showModal!=='function'||typeof test.close!=='function')document.documentElement.classList.add('lab-dialog-fallback');
}

function setNavInactive(element,inactive){
  if('inert' in HTMLElement.prototype){
    element.inert=inactive;
    return;
  }
  element.toggleAttribute('data-nav-inactive',inactive);
  if(inactive)element.setAttribute('aria-hidden','true');
  else element.removeAttribute('aria-hidden');
}

return {installCompatibility, setNavInactive};
})();
