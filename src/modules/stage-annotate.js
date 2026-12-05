modules["stage-annotate.js"]=(()=>{
// Lightweight, normalized-coordinate classroom vector annotation & whiteboard overlay for #stage.
// Allocates 0 bytes when inactive & empty; preserves vector alignment across resize & Lectern fullscreen.

const COLORS=[
  {hex:'#b03a2e', name:'Cinnabar Red (Force Vectors)'},
  {hex:'#285948', name:'Pine Green (Velocity / Displacement)'},
  {hex:'#1d5bbf', name:'Cobalt Blue (Axes / Field Lines)'},
  {hex:'#1c1b19', name:'Ink Black (Callouts)'}
];
const TOOLS=[
  {id:'arrow', label:'Vector Arrow'},
  {id:'pen',   label:'Freehand Pen'},
  {id:'line',  label:'Dashed Guide'}
];

function mountStageAnnotate(stage, toggleBtn, {onModeChange}={}){
  const doc=stage.ownerDocument;
  const canvas=doc.createElement('canvas');
  canvas.id='stageAnnotCanvas';
  canvas.className='stage-annot-canvas';
  canvas.setAttribute('aria-hidden','true');

  const bar=doc.createElement('div');
  bar.id='stageAnnotBar';
  bar.className='stage-annot-bar';
  bar.setAttribute('role','toolbar');
  bar.setAttribute('aria-label','Stage annotation toolbar');
  bar.hidden=true;

  const toolGroup=doc.createElement('div');
  toolGroup.className='annot-group';
  const toolBtns=new Map();
  for(const t of TOOLS){
    const b=doc.createElement('button');
    b.type='button';b.className='annot-btn';b.textContent=t.label;
    b.dataset.annotTool=t.id;b.setAttribute('aria-pressed',String(t.id==='arrow'));
    b.onclick=()=>setTool(t.id);
    toolBtns.set(t.id,b);toolGroup.append(b);
  }

  const colorGroup=doc.createElement('div');
  colorGroup.className='annot-colors';
  const colorBtns=new Map();
  for(const c of COLORS){
    const b=doc.createElement('button');
    b.type='button';b.className='annot-swatch';b.style.setProperty('--sw',c.hex);
    b.title=c.name;b.setAttribute('aria-label',c.name);
    b.setAttribute('aria-pressed',String(c.hex===COLORS[0].hex));
    b.onclick=()=>setColor(c.hex);
    colorBtns.set(c.hex,b);colorGroup.append(b);
  }

  const actions=doc.createElement('div');
  actions.className='annot-group';
  const undoBtn=doc.createElement('button');
  undoBtn.type='button';undoBtn.className='annot-btn';undoBtn.textContent='Undo';undoBtn.disabled=true;
  const clearBtn=doc.createElement('button');
  clearBtn.type='button';clearBtn.className='annot-btn';clearBtn.textContent='Clear';clearBtn.disabled=true;
  const doneBtn=doc.createElement('button');
  doneBtn.type='button';doneBtn.className='annot-btn annot-done';doneBtn.textContent='Done';
  actions.append(undoBtn,clearBtn,doneBtn);

  bar.append(toolGroup,colorGroup,actions);
  stage.append(canvas,bar);

  const ctx=canvas.getContext('2d');
  let active=false,tool='arrow',color=COLORS[0].hex;
  let strokes=[],draft=null,pointerId=null;
  let cssW=0,cssH=0,dpr=1;

  function setTool(next){
    tool=next;
    for(const [id,b] of toolBtns)b.setAttribute('aria-pressed',String(id===tool));
  }
  function setColor(next){
    color=next;
    for(const [hex,b] of colorBtns)b.setAttribute('aria-pressed',String(hex===color));
  }
  function syncButtons(){
    const has=strokes.length>0;
    undoBtn.disabled=!has;
    clearBtn.disabled=!has;
    toggleBtn?.setAttribute('aria-pressed',String(active));
    toggleBtn?.classList.toggle('has-strokes',has);
    stage.classList.toggle('annotating',active);
    canvas.classList.toggle('interactive',active);
    bar.hidden=!active;
  }

  function resize(){
    if(!active&&!strokes.length){
      if(canvas.width||canvas.height){canvas.width=0;canvas.height=0;cssW=0;cssH=0;}
      return false;
    }
    const rect=stage.getBoundingClientRect();
    const w=Math.round(rect.width),h=Math.round(rect.height);
    if(w<20||h<20)return false;
    dpr=Math.min(window.devicePixelRatio||1,2);
    const pw=Math.max(1,Math.round(w*dpr)),ph=Math.max(1,Math.round(h*dpr));
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
    cssW=w;cssH=h;
    return true;
  }

  function drawStroke(s){
    if(!ctx)return;
    const dark=stage.classList.contains('darkroom');
    const col=dark&&s.color==='#1c1b19'?'#f4f1e8':s.color;
    ctx.save();
    ctx.strokeStyle=col;
    ctx.fillStyle=col;
    ctx.lineCap='round';
    ctx.lineJoin='round';
    ctx.lineWidth=s.tool==='line'?2.0:2.6;
    // Crisp subtle halo so annotations read cleanly against both dark anodized parts and bright studio sweeps
    ctx.shadowColor=dark?'rgba(0,0,0,0.55)':'rgba(255,254,250,0.72)';
    ctx.shadowBlur=3;

    if(s.tool==='pen'){
      const pts=s.pts;
      if(pts.length===1){
        ctx.beginPath();ctx.arc(pts[0][0]*cssW,pts[0][1]*cssH,1.6,0,Math.PI*2);ctx.fill();
      }else if(pts.length>1){
        ctx.beginPath();
        ctx.moveTo(pts[0][0]*cssW,pts[0][1]*cssH);
        for(let i=1;i<pts.length-1;i++){
          const mx=(pts[i][0]+pts[i+1][0])*0.5*cssW;
          const my=(pts[i][1]+pts[i+1][1])*0.5*cssH;
          ctx.quadraticCurveTo(pts[i][0]*cssW,pts[i][1]*cssH,mx,my);
        }
        const last=pts[pts.length-1];
        ctx.lineTo(last[0]*cssW,last[1]*cssH);
        ctx.stroke();
      }
    }else if(s.tool==='line'){
      ctx.setLineDash([7,5]);
      ctx.beginPath();
      ctx.moveTo(s.x1*cssW,s.y1*cssH);
      ctx.lineTo(s.x2*cssW,s.y2*cssH);
      ctx.stroke();
    }else if(s.tool==='arrow'){
      const x1=s.x1*cssW,y1=s.y1*cssH,x2=s.x2*cssW,y2=s.y2*cssH;
      const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);
      if(len>3){
        const ang=Math.atan2(dy,dx);
        const head=Math.min(15,Math.max(9,len*0.24));
        const sx=x2-Math.cos(ang)*(head*0.72),sy=y2-Math.sin(ang)*(head*0.72);
        ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(sx,sy);ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x2,y2);
        ctx.lineTo(x2-head*Math.cos(ang-0.42),y2-head*Math.sin(ang-0.42));
        ctx.lineTo(x2-head*Math.cos(ang+0.42),y2-head*Math.sin(ang+0.42));
        ctx.closePath();ctx.fill();
      }
    }
    ctx.restore();
  }

  function redraw(){
    if(!ctx)return;
    if(!resize())return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,cssW,cssH);
    for(const s of strokes)drawStroke(s);
    if(draft)drawStroke(draft);
  }

  function normPt(e){
    const r=stage.getBoundingClientRect();
    return [
      Math.max(0,Math.min(1,(e.clientX-r.left)/Math.max(1,r.width))),
      Math.max(0,Math.min(1,(e.clientY-r.top)/Math.max(1,r.height)))
    ];
  }

  canvas.addEventListener('pointerdown',e=>{
    if(!active||e.button>0||pointerId!==null)return;
    e.preventDefault();e.stopPropagation();
    pointerId=e.pointerId;
    try{canvas.setPointerCapture(pointerId);}catch{}
    const [nx,ny]=normPt(e);
    if(tool==='pen')draft={tool:'pen',color,pts:[[nx,ny]]};
    else draft={tool,color,x1:nx,y1:ny,x2:nx,y2:ny};
    redraw();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!draft||e.pointerId!==pointerId)return;
    e.preventDefault();
    const [nx,ny]=normPt(e);
    if(draft.tool==='pen'){
      const prev=draft.pts[draft.pts.length-1];
      if(Math.hypot((nx-prev[0])*cssW,(ny-prev[1])*cssH)>=2.5)draft.pts.push([nx,ny]);
    }else{
      draft.x2=nx;draft.y2=ny;
    }
    redraw();
  });
  function finishStroke(e){
    if(!draft||e.pointerId!==pointerId)return;
    const s=draft;draft=null;pointerId=null;
    const valid=s.tool==='pen'?s.pts.length>0:Math.hypot((s.x2-s.x1)*cssW,(s.y2-s.y1)*cssH)>=6;
    if(valid)strokes.push(s);
    syncButtons();
    redraw();
  }
  function cancelStroke(event){
    if(event.pointerId!==pointerId)return;
    draft=null;pointerId=null;
    redraw();
  }
  canvas.addEventListener('pointerup',finishStroke);
  canvas.addEventListener('pointercancel',cancelStroke);
  canvas.addEventListener('lostpointercapture',cancelStroke);

  undoBtn.onclick=()=>{strokes.pop();syncButtons();redraw();};
  clearBtn.onclick=()=>{strokes=[];draft=null;syncButtons();redraw();};
  doneBtn.onclick=()=>setActive(false);

  function setActive(next){
    const target=Boolean(next);
    if(target===active)return;
    active=target;
    draft=null;pointerId=null;
    syncButtons();
    redraw();
    onModeChange?.(active);
  }

  if(typeof ResizeObserver==='function'){
    let raf=0;
    new ResizeObserver(()=>{
      if(!active&&!strokes.length)return;
      if(raf)cancelAnimationFrame(raf);
      raf=requestAnimationFrame(()=>{raf=0;redraw();});
    }).observe(stage);
  }
  if(typeof MutationObserver==='function'){
    new MutationObserver(()=>{if(strokes.length)redraw();}).observe(stage,{attributes:true,attributeFilter:['class']});
  }

  syncButtons();
  return {
    get active(){return active;},
    toggle(){setActive(!active);},
    setActive,
    clear(){strokes=[];draft=null;syncButtons();redraw();},
    redraw
  };
}

return {mountStageAnnotate};
})();
