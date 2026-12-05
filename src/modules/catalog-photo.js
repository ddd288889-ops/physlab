modules["catalog-photo.js"]=(()=>{
const mediaMotion=typeof window!=='undefined'&&window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
const SAFE_BASE=/^\.\/assets\/[a-zA-Z0-9._-]+$/;
const ANIM_IDS=new Set([
  'analogOhm','boyle','capacitor','centripetal','decay','diffraction','doubleSlit','emf',
  'forceAddition','friction','hooke','induction','instantVelocity','isochoric','lamp',
  'lengthTools','mechanicalEnergy','momentum','multimeter','newton','oilFilm','pendulum',
  'photoelectric','projectile','refraction','resistivity','sensor','spring',
  'totalReflection','transformer','travelingWave'
]);

function getAssetBase(){
  if(typeof document==='undefined')return '';
  const meta=document.querySelector('meta[name="physlab-assets"]');
  const base=meta?String(meta.getAttribute('content')||'').trim():'';
  return SAFE_BASE.test(base)?base:'';
}

function motionReduced(){
  if(typeof document==='undefined')return true;
  const root=document.documentElement;
  if(root.dataset.labMotion==='reduce'||root.classList.contains('smooth-ui'))return true;
  if(mediaMotion&&mediaMotion.matches)return true;
  return false;
}

// Each studio view is either an inline inert data block (single-file mode)
// or a content-hashed binary WebP file under ./assets/<hash>/photos/ (web split mode).
function photoUrl(id){
  const key=id==='home-pendulum'?'pendulum-studio':id;
  const image=typeof document!=='undefined'?document.getElementById('physlab-photo-'+key):null;
  if(image)return image.textContent;
  const base=getAssetBase();
  return base ? base+'/photos/'+key+'.webp' : './catalog-images/'+key+'.webp';
}

function animPhotoUrl(id){
  if(motionReduced())return photoUrl(id);
  const baseKey=id==='home-pendulum'?'pendulum':id;
  const anim=typeof document!=='undefined'?document.getElementById('physlab-photo-'+baseKey+'-anim'):null;
  if(anim)return anim.textContent;
  const assetBase=getAssetBase();
  if(assetBase&&ANIM_IDS.has(baseKey))return assetBase+'/photos/'+baseKey+'-anim.webp';
  return photoUrl(id);
}

const syncCallbacks=new Set();
let hooksBound=false;
function ensureHooks(){
  if(hooksBound||typeof document==='undefined')return;
  hooksBound=true;
  const fire=()=>{for(const cb of syncCallbacks)cb();};
  document.addEventListener('visibilitychange',fire);
  if(mediaMotion){
    if(mediaMotion.addEventListener)mediaMotion.addEventListener('change',fire);
    else if(mediaMotion.addListener)mediaMotion.addListener(fire);
  }
  if(typeof MutationObserver==='function'){
    new MutationObserver(fire).observe(document.documentElement,{
      attributes:true,attributeFilter:['data-lab-motion','class']
    });
  }
}

// Swap visible catalog cards to real-3D Animated WebP while in viewport,
// and revert off-screen cards to static WebP so background decoders release immediately.
function photoShelf(root){
  ensureHooks();
  const visible=new Set();
  function apply(img,wantAnim){
    const id=img.dataset.studioView;
    const next=wantAnim&&!document.hidden?animPhotoUrl(id):photoUrl(id);
    if(img.getAttribute('src')!==next)img.src=next;
  }
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(items=>{
    for(const item of items){
      const img=item.target;
      if(item.isIntersecting){
        visible.add(img);
        apply(img,true);
      }else{
        visible.delete(img);
        if(img.hasAttribute('src'))apply(img,false);
      }
    }
  },{rootMargin:'180px 0px'}):null;

  function syncVisible(){
    const hidden=document.hidden||Boolean(root.closest('section[hidden]'));
    for(const img of Array.from(visible)){
      if(!img.isConnected){visible.delete(img);continue;}
      apply(img,!hidden);
    }
  }
  syncCallbacks.add(syncVisible);

  return ()=>{
    observer?.disconnect();
    visible.clear();
    root.querySelectorAll('img[data-studio-view]').forEach((img,i)=>{
      if(i<3||!observer){
        visible.add(img);
        apply(img,!document.hidden);
      }
      if(observer)observer.observe(img);
    });
  };
}

function syncHomeCovers(root,active){
  ensureHooks();
  const imgs=root.querySelectorAll('img[data-cover]');
  function update(){
    const live=active&&!root.hidden&&!document.hidden;
    imgs.forEach(img=>{
      const next=live?animPhotoUrl(img.dataset.cover):photoUrl(img.dataset.cover);
      if(img.getAttribute('src')!==next)img.src=next;
    });
  }
  root._physlabHomeCoverSync=update;
  if(!root._physlabHomeCoverHooked){
    root._physlabHomeCoverHooked=true;
    syncCallbacks.add(()=>root._physlabHomeCoverSync?.());
  }
  update();
}

return {photoUrl, animPhotoUrl, photoShelf, syncHomeCovers};
})();
