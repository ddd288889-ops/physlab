modules["lab-display-prefs.js"]=(()=>{
'use strict';
const root = document.documentElement;
const systemContrast = window.matchMedia('(prefers-contrast: more)');
const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let contrast = 'system', motion = 'system', scrollOnTouch = false;

function flag(name, value) {
  if (value) root.setAttribute(name, value);
  else root.removeAttribute(name);
}
function syncSystemAppearance() {
  flag('data-lab-contrast', contrast === 'high' || systemContrast.matches ? 'high' : '');
  flag('data-lab-motion', motion === 'reduce' || systemMotion.matches ? 'reduce' : '');
}
for (const media of [systemContrast, systemMotion]) {
  if (media.addEventListener) media.addEventListener('change', syncSystemAppearance);
  else if (media.addListener) media.addListener(syncSystemAppearance);
}

// Orbit controls capture a pointer at the canvas itself. Leave browser touch defaults
// intact and skip that handler in reading mode. Up/cancel/lostcapture still reach
// the engine to finish any drag begun before the setting was switched.
function allowPageGesture(event) {
  const canvas = event.target;
  if (event.pointerType !== 'touch' ||
      (canvas.id !== 'apparatus' && canvas.id !== 'knCanvas')) return;
  if (canvas.hasPointerCapture && canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
  event.stopPropagation();
}
function applyDisplayPrefs(prefs) {
  contrast = prefs.contrast;
  motion = prefs.motion;
  syncSystemAppearance();
  flag('data-lab-text', prefs.textSize === 'large' ? 'large' : '');
  const next = prefs.touchMode === 'scroll';
  flag('data-lab-touch', next ? 'scroll' : '');
  if (next === scrollOnTouch) return;
  scrollOnTouch = next;
  for (const type of ['pointerdown', 'pointermove']) {
    if (next) document.addEventListener(type, allowPageGesture, {capture:true, passive:true});
    else document.removeEventListener(type, allowPageGesture, true);
  }
}
return {applyDisplayPrefs};
})();

