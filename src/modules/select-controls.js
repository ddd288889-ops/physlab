modules["select-controls.js"]=(()=>{
// Use the actual select as the single source of state. Pointer users get a DOM list,
// including in embedded browsers that cannot paint the operating system's popup.
function mountSelectControls() {
  if (!window.PointerEvent) return;
  const list = document.createElement('div');
  list.id = 'lab-choice-list';
  list.tabIndex = -1;
  list.setAttribute('role', 'listbox');
  let owner = null, options = [], items = [], active = -1, press = null;
  let search = '', searchTime = 0, previousControls = null, previousExpanded = null;
  const observer = new MutationObserver(() => {
    if (owner && (!owner.isConnected || !owner.getClientRects().length || owner.disabled ||
        options.length !== owner.options.length || options.some((option, i) => option !== owner.options[i]))) close(false);
  });
  const available = (option) => option && option.parentElement && !option.disabled && !option.hidden &&
    !(option.parentElement.tagName === 'OPTGROUP' && (option.parentElement.disabled || option.parentElement.hidden));
  const single = target => target instanceof HTMLSelectElement && !target.matches(':disabled') &&
    !target.multiple && target.size <= 1 && target.options.length > 0;
  function close(restore) {
    if (!owner) return;
    const previous = owner;
    owner = null;
    observer.disconnect();
    list.remove();
    list.textContent = '';
    for (const [key,value] of [['aria-expanded',previousExpanded],['aria-controls',previousControls]]) {
      if (value == null) previous.removeAttribute(key); else previous.setAttribute(key,value);
    }
    items = []; options = []; active = -1;
    if (restore && previous.isConnected && !previous.disabled) previous.focus({preventScroll:true});
  }
  function highlight(index) {
    if (index < 0 || !items[index] || items[index].getAttribute('aria-disabled') === 'true') return;
    if (items[active]) items[active].classList.remove('current');
    active = index;
    items[index].classList.add('current');
    list.setAttribute('aria-activedescendant', items[index].id);
    const item = items[index].getBoundingClientRect(), box = list.getBoundingClientRect();
    if (item.top < box.top + 4) list.scrollTop -= box.top + 4 - item.top;
    else if (item.bottom > box.bottom - 4) list.scrollTop += item.bottom - box.bottom + 4;
  }
  function commit(index) {
    const control = owner, option = options[index];
    if (!control || !control.isConnected || control.matches(':disabled') || !available(option) ||
        control.options[option.index] !== option) { close(false); return; }
    const changed = control.selectedIndex !== option.index;
    control.selectedIndex = option.index;
    close(true);
    if (changed) {
      control.dispatchEvent(new Event('input', {bubbles:true}));
      control.dispatchEvent(new Event('change', {bubbles:true}));
    }
  }
  function position() {
    if (!owner) return;
    const r = owner.getBoundingClientRect(), view = window.visualViewport;
    const left = view ? view.offsetLeft : 0, top = view ? view.offsetTop : 0;
    const width = view ? view.width : document.documentElement.clientWidth;
    const height = view ? view.height : document.documentElement.clientHeight;
    if (!r.width || !r.height || r.bottom <= top || r.top >= top+height) { close(false); return; }
    const below = top + height - r.bottom - 8, above = r.top - top - 8;
    list.style.width = Math.min(width - 16, Math.max(196, r.width)) + 'px';
    const desired = Math.min(360, list.scrollHeight + 2);
    const up = below < desired && above > below;
    list.style.maxHeight = Math.max(48, Math.min(360, up ? above : below)) + 'px';
    list.style.left = Math.max(left+8, Math.min(r.left,left+width-list.offsetWidth-8)) + 'px';
    list.style.top = Math.max(top+4, up ? r.top-list.offsetHeight-3 : r.bottom+3) + 'px';
  }
  function open(control) {
    close(false);
    owner = control;
    previousControls = control.getAttribute('aria-controls');
    previousExpanded = control.getAttribute('aria-expanded');
    options = Array.from(control.options);
    const label = control.getAttribute('aria-label') ||
      Array.from(control.labels || []).map(el => {
        const copy = el.cloneNode(true);
        copy.querySelectorAll('select').forEach(node => node.remove());
        return copy.textContent.trim();
      }).filter(Boolean).join(' ') || 'Select an option';
    list.setAttribute('aria-label', label);
    list.removeAttribute('aria-activedescendant');
    list.style.visibility = 'hidden';
    let group = null;
    options.forEach((option, index) => {
      const parent = option.parentElement;
      if (option.hidden || parent.hidden) return;
      if (parent.tagName === 'OPTGROUP' && group !== parent) {
        const heading = document.createElement('div');
        heading.className = 'choice-group'; heading.textContent = parent.label;
        list.append(heading);
      }
      group = parent;
      const item = document.createElement('div');
      item.id = 'lab-choice-' + index;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(option.selected));
      if (!available(option)) item.setAttribute('aria-disabled', 'true');
      item.dataset.index = index;
      item.textContent = option.label;
      items[index] = item;
      list.append(item);
    });
    const dialog = control.closest('dialog[open]');
    const parent = dialog || document.fullscreenElement || document.body;
    parent.append(list);
    if (typeof list.showPopover === 'function') {
      list.setAttribute('popover', 'manual');
      try { list.showPopover(); } catch (_) { list.removeAttribute('popover'); }
    }
    position();
    if (!owner) return;
    list.style.visibility = '';
    control.setAttribute('aria-expanded', 'true');
    control.setAttribute('aria-controls', list.id);
    list.focus({preventScroll:true});
    search = ''; searchTime = 0;
    highlight(available(options[control.selectedIndex]) ? control.selectedIndex : options.findIndex(available));
    observer.observe(control, {childList:true, subtree:true, attributes:true, attributeFilter:['disabled','hidden','label','value']});
    for (let el=control.parentElement; el; el=el.parentElement)
      observer.observe(el,{childList:true, attributes:true, attributeFilter:['hidden','disabled','open']});
  }
  // Intercept pointer taps and keyboard open keys so single-choice selects work consistently
  // across Safari/WebKit, Chromium/Edge, and embedded browsers without OS popup failures.
  document.addEventListener('keydown', event => {
    if (owner || event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
    if (event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (!single(target)) return;
    if (event.key !== ' ' && event.key !== 'Enter' && event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    event.stopPropagation();
    open(target);
  }, true);
  document.addEventListener('pointerdown', event => {
    if (list.contains(event.target)) return;
    const target = event.target;
    if (!single(target) || event.button !== 0 || !event.isPrimary) { close(false); return; }
    const same = owner === target;
    close(false);
    press = {target, id:event.pointerId, x:event.clientX, y:event.clientY, same};
    event.preventDefault();
  }, true);
  document.addEventListener('mousedown', event => {
    if (event.button === 0 && single(event.target)) event.preventDefault();
  }, true);
  document.addEventListener('pointerup', event => {
    if (!press || press.id !== event.pointerId) return;
    const {target, x, y, same} = press;
    press = null;
    if (event.target !== target || Math.hypot(x-event.clientX,y-event.clientY)>10) return;
    event.preventDefault();
    if (same) target.focus({preventScroll:true});
    else open(target);
  }, true);
  document.addEventListener('pointercancel', () => { press = null; }, true);
  document.addEventListener('click', event => {
    if (event.detail && single(event.target)) event.preventDefault();
  }, true);
  list.addEventListener('click', event => {
    const item = event.target.closest('[role="option"]');
    if (item && item.getAttribute('aria-disabled') !== 'true') commit(Number(item.dataset.index));
  });
  list.addEventListener('keydown', event => {
    if (event.key === 'Tab') { close(true); return; }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Escape') close(true);
    else if (event.key === 'Enter' || event.key === ' ') { if (active >= 0) commit(active); }
    else if (['ArrowUp','ArrowDown','Home','End'].includes(event.key)) {
      const backwards = event.key === 'End' || event.key === 'ArrowUp';
      let i = event.key === 'Home' ? 0 : event.key === 'End' ? options.length-1 : active+(backwards?-1:1);
      while (i>=0 && i<options.length && !available(options[i])) i += backwards?-1:1;
      highlight(i);
    } else if (event.key.length === 1) {
      const now = Date.now(); search = (now-searchTime<700 ? search : '') + event.key.toLowerCase(); searchTime=now;
      highlight(options.findIndex(option=>available(option) && option.label.toLowerCase().startsWith(search)));
    } else return;
    event.preventDefault(); event.stopPropagation();
  });
  document.addEventListener('focusin', event => { if (owner && event.target !== owner && !list.contains(event.target)) close(false); });
  document.addEventListener('scroll', event => { if (owner && !list.contains(event.target)) position(); }, true);
  document.addEventListener('fullscreenchange', () => close(false));
  window.addEventListener('resize', position);
  window.addEventListener('blur', () => { press=null; close(false); });
}

return {mountSelectControls};
})();
