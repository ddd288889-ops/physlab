modules["welcome.js"]=(()=>{
const {catalog, labTitles, englishNames, requiredIds, curriculumTitle}=modules["catalog.js"];
const {knowledgeTopics}=modules["knowledge-room.js"];
const {gxPapers}=modules["gx-papers.js"];
const {canonicalNumber,queryParts}=modules["guangxi.js"];
const {photoUrl,syncHomeCovers}=modules["catalog-photo.js"];

const greetings=[
  [
    'Good morning. Start with a single question—what would you like to uncover today?',
    'A quiet morning is ideal for careful observation. Pick an apparatus and test your intuition.',
    'Good morning. Inspect an instrument up close, then decide what you want to measure.'
  ],
  [
    'Give curiosity room to breathe—begin with the phenomenon that intrigues you most.',
    'You do not have to grasp everything at once. Change one parameter and watch how the readout responds.',
    'Which hypothesis will you test today? Make a prediction first, then let the experiment speak.'
  ],
  [
    'Good afternoon. Choose an experiment that sparks your curiosity and explore at your own pace.',
    'Stuck on a tricky problem? Reset with a single curve and one clean measurement.',
    'Even an unexpected reading is worth logging—it often points right to what matters next.'
  ],
  [
    'Good evening. Still thinking about a concept from today? Test it gently on the bench.',
    'Tonight, master just one idea. A single clear observation goes a long way.',
    'Welcome to the lab. Note your prediction before you begin, then compare it with the data.'
  ],
];
const folded=text=>String(text??'').normalize('NFKC').toLowerCase().replace(/[\u0300-\u036f\u20d0-\u20ff\s=·×*^()]/g,'').replaceAll('λ','lambda').replaceAll('ω','omega');
const resultLimits={lab:3,knowledge:3,question:3};
function matchScore(query,name,rest){
  if(name===query)return 30;
  if(name.startsWith(query))return 15;
  if(name.includes(query))return 8;
  return rest.includes(query)?2:0;
}
let searchIndex;
const homePapers=new Map();
function index(){
  if(searchIndex)return searchIndex;
  const items=[];
  function add(type,id,title,description,aliases='',year=0,no=''){
    const row={type,id,title,description,name:folded(title),rest:folded(aliases+' '+description),year,no};
    items.push(row);
    if(year){
      row.number=canonicalNumber(no);
      row.subject=folded(description);
      if(!homePapers.has(year))homePapers.set(year,[]);
      homePapers.get(year).push(row);
    }
  }
  for(const [id,exp] of Object.entries(catalog))
    add('lab',id,labTitles[id]||exp.name,exp.category+' · '+exp.course,[exp.name,curriculumTitle(id),englishNames[id],exp.description,...exp.params.map(p=>p.label)].join(' '));
  for(const t of knowledgeTopics())add('knowledge',t.id,t.name,t.book+' · '+t.chapter,t.formula+' '+t.terms);
  for(const p of gxPapers)for(const q of p.questions)
    add('question',p.year+'/'+q.no,p.year+' · Q'+q.no,q.topic,p.paper+' '+q.type,p.year,String(q.no));
  return searchIndex=items;
}
function homeMatches(text){
  if(!text.trim())return [];
  const query=folded(text),parts=queryParts(text),scores=[];
  if(!query)return [];
  const items=index(),terms=parts.year?parts.terms.map(folded):[];
  for(const row of (parts.year?(homePapers.get(parts.year)||[]):items)){
    let score=0;
    if(parts.year){
      if(parts.number){
        if(row.number===parts.number)score=40;
        else if(row.number.startsWith(parts.number+'('))score=20;
      }else if(!terms.length)score=4;
      else if(terms.every(term=>row.subject.includes(term)))score=8;
    }else score=matchScore(query,row.name,row.rest);
    if(score)scores.push({row,score});
  }
  const counts={lab:0,knowledge:0,question:0};
  return scores.sort((a,b)=>b.score-a.score).filter(({row})=>++counts[row.type]<=resultLimits[row.type]).slice(0,7).map(hit=>hit.row);
}

// Serene interactive RK4 pendulum stage (L=1.00 m, g=9.80 m/s^2, <=30fps, auto-pauses when hidden/offscreen/reduced-motion)
function mountHeroPendulum(root,canvas,note){
  if(!canvas||!canvas.getContext)return {show(){},hide(){}};
  const doc=root.ownerDocument,ctx=canvas.getContext('2d');
  if(!ctx)return {show(){},hide(){}};
  const L=1.00,G=9.80,MAX_ANGLE=65*Math.PI/180,INIT_ANGLE=18*Math.PI/180;
  let theta=INIT_ANGLE,omega=0,dragging=false,pointerId=null;
  let active=false,inView=true,raf=0,lastTick=0,lastDraw=0;
  let w=360,h=250,dpr=1,pivX=180,pivY=34,armLen=152;
  const trail=[];
  const mediaMotion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
  const reducedMotion=()=>Boolean((mediaMotion&&mediaMotion.matches)||doc.documentElement.getAttribute('data-lab-motion')==='reduce');

  function rk4Step(dt){
    const k=G/L;
    const f1t=omega, f1w=-k*Math.sin(theta);
    const t2=theta+.5*dt*f1t, w2=omega+.5*dt*f1w;
    const f2t=w2, f2w=-k*Math.sin(t2);
    const t3=theta+.5*dt*f2t, w3=omega+.5*dt*f2w;
    const f3t=w3, f3w=-k*Math.sin(t3);
    const t4=theta+dt*f3t, w4=omega+dt*f3w;
    const f4t=w4, f4w=-k*Math.sin(t4);
    theta+=dt*(f1t+2*f2t+2*f3t+f4t)/6;
    omega+=dt*(f1w+2*f2w+2*f3w+f4w)/6;
    // Gentle numerical damping only if user releases from a large perturbation
    if(Math.abs(theta)>.55||Math.abs(omega)>1.4)omega*=Math.exp(-0.045*dt);
  }

  let resizeQueued=false;
  function resize(){
    resizeQueued=false;
    const host=canvas.parentElement||canvas;
    const rect=host.getBoundingClientRect();
    if(rect.width<20||rect.height<20)return;
    dpr=Math.min(window.devicePixelRatio||1,2);
    w=rect.width;h=rect.height;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    pivX=w*.5;
    pivY=Math.max(22,Math.min(40,h*.145));
    armLen=Math.max(66,Math.min(h-pivY-44,w*.42));
    paint();
  }
  function scheduleResize(){
    if(resizeQueued)return;
    resizeQueued=true;
    requestAnimationFrame(resize);
  }

  function setCaption(){
    if(!note)return;
    if(dragging){
      const deg=(theta*180/Math.PI).toFixed(1);
      note.textContent='θ = '+(theta>=0?'+':'')+deg+'° · Release to swing';
    }else{
      const period=2*Math.PI*Math.sqrt(L/G)*(1+Math.pow(Math.max(Math.abs(theta),INIT_ANGLE),2)/16);
      note.textContent='L = 1.00 m · T ≈ '+period.toFixed(2)+' s · Drag to test';
    }
  }

  function paint(){
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    const highContrast=doc.documentElement.getAttribute('data-lab-contrast')==='high';
    const muted=highContrast?'#4a4842':'rgba(20,20,19,.24)';
    const accent=highContrast?'#834025':'#c96442';

    // Subtle engraved notebook grid
    ctx.strokeStyle=highContrast?'rgba(20,20,19,.08)':'rgba(20,20,19,.042)';
    ctx.lineWidth=1;
    const step=22;
    ctx.beginPath();
    for(let x=pivX%step;x<w;x+=step){ctx.moveTo(x,0);ctx.lineTo(x,h);}
    for(let y=pivY%step;y<h;y+=step){ctx.moveTo(0,y);ctx.lineTo(w,y);}
    ctx.stroke();

    // Vertical reference equilibrium dashed line
    ctx.save();
    ctx.setLineDash([3,4]);
    ctx.strokeStyle=highContrast?'rgba(20,20,19,.28)':'rgba(20,20,19,.15)';
    ctx.beginPath();ctx.moveTo(pivX,pivY+8);ctx.lineTo(pivX,pivY+armLen+20);ctx.stroke();
    ctx.restore();

    // Engraved protractor arc (-35 deg to +35 deg)
    const arcR=Math.min(armLen*.44,74);
    ctx.strokeStyle=muted;ctx.lineWidth=1.1;
    ctx.beginPath();
    ctx.arc(pivX,pivY,arcR,Math.PI/2-35*Math.PI/180,Math.PI/2+35*Math.PI/180);
    ctx.stroke();
    for(let deg=-30;deg<=30;deg+=5){
      const a=Math.PI/2+deg*Math.PI/180;
      const major=deg%15===0;
      const r0=arcR-(major?6:3),r1=arcR+(major?2:0);
      ctx.beginPath();
      ctx.moveTo(pivX+r0*Math.cos(a),pivY+r0*Math.sin(a));
      ctx.lineTo(pivX+r1*Math.cos(a),pivY+r1*Math.sin(a));
      ctx.stroke();
    }

    // Active angle sector fill
    if(Math.abs(theta)>.012){
      ctx.fillStyle=highContrast?'rgba(131,64,37,.16)':'rgba(201,100,66,.12)';
      ctx.beginPath();
      ctx.moveTo(pivX,pivY);
      const a0=Math.PI/2,a1=Math.PI/2-theta;
      ctx.arc(pivX,pivY,arcR*.92,Math.min(a0,a1),Math.max(a0,a1));
      ctx.closePath();ctx.fill();
    }

    // Precision dark-slate gantry crossbar & pivot boss
    const barW=Math.min(w*.54,196);
    ctx.fillStyle='#2c3034';
    ctx.beginPath();
    ctx.roundRect?ctx.roundRect(pivX-barW/2,pivY-10,barW,10,3):ctx.rect(pivX-barW/2,pivY-10,barW,10);
    ctx.fill();
    ctx.fillStyle='#c5a468';
    ctx.fillRect(pivX-barW/2+10,pivY-2,barW-20,1.5);

    // Faint motion trail along arc
    if(trail.length>1){
      for(let i=1;i<trail.length;i++){
        const frac=i/trail.length;
        ctx.strokeStyle=`rgba(201,100,66,${(frac*frac*0.42).toFixed(3)})`;
        ctx.lineWidth=1.8+frac*1.2;
        ctx.beginPath();
        ctx.moveTo(trail[i-1][0],trail[i-1][1]);
        ctx.lineTo(trail[i][0],trail[i][1]);
        ctx.stroke();
      }
    }

    const bobX=pivX+armLen*Math.sin(theta);
    const bobY=pivY+armLen*Math.cos(theta);
    const bobR=Math.max(10.5,Math.min(14.5,armLen*.09));

    // Ground datum rule & soft cast shadow
    const baseY=pivY+armLen+bobR+16;
    if(baseY<h-14){
      ctx.strokeStyle=muted;ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(pivX-barW*.62,baseY);ctx.lineTo(pivX+barW*.62,baseY);ctx.stroke();
      for(let k=-6;k<=6;k++){
        const tx=pivX+k*(barW*.09);
        ctx.beginPath();ctx.moveTo(tx,baseY);ctx.lineTo(tx,baseY+(k%3===0?5:3));ctx.stroke();
      }
      const lift=Math.max(0,(pivY+armLen-bobY)/(armLen*.5));
      ctx.fillStyle=`rgba(20,20,19,${(0.11*(1-lift*.5)).toFixed(3)})`;
      ctx.beginPath();ctx.ellipse(bobX,baseY-1,bobR*(1.1+lift*.35),3.2,0,0,Math.PI*2);ctx.fill();
    }

    // Taut stainless suspension wire
    ctx.strokeStyle='#52575c';ctx.lineWidth=1.55;
    ctx.beginPath();ctx.moveTo(pivX,pivY);ctx.lineTo(bobX,bobY);ctx.stroke();

    // Brass pivot collar
    ctx.fillStyle='#c5a468';ctx.beginPath();ctx.arc(pivX,pivY,4.6,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#26282a';ctx.beginPath();ctx.arc(pivX,pivY,1.9,0,Math.PI*2);ctx.fill();

    // Turned Leica-brass bob with radial highlight
    const grad=ctx.createRadialGradient(bobX-bobR*.35,bobY-bobR*.38,bobR*.12,bobX,bobY,bobR);
    grad.addColorStop(0,'#f5e4b8');
    grad.addColorStop(.42,'#cfa65b');
    grad.addColorStop(.86,'#8d682a');
    grad.addColorStop(1,'#624618');
    ctx.fillStyle=grad;
    ctx.beginPath();ctx.arc(bobX,bobY,bobR,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=dragging?accent:'rgba(60,42,14,.42)';
    ctx.lineWidth=dragging?2:1;
    ctx.stroke();
    // Tiny top suspension eyelet
    ctx.fillStyle='#d8b774';
    ctx.beginPath();ctx.arc(bobX-Math.sin(theta)*bobR,bobY-Math.cos(theta)*bobR,2.4,0,Math.PI*2);ctx.fill();
    // Tiny live angle tick on protractor
    const tipX=pivX+arcR*Math.sin(theta),tipY=pivY+arcR*Math.cos(theta);
    ctx.fillStyle=accent;
    ctx.beginPath();ctx.arc(tipX,tipY,2.6,0,Math.PI*2);ctx.fill();
  }

  let timer=0,idleUntil=0;
  const FRAME_MS=34,IDLE_MS=18000;
  function scheduleNext(){
    if(timer||raf||!active||doc.hidden||root.hidden||!inView||reducedMotion())return;
    timer=setTimeout(()=>{
      timer=0;
      if(!active||doc.hidden||root.hidden||!inView||reducedMotion())return;
      raf=requestAnimationFrame(step);
    },FRAME_MS);
  }
  function step(now){
    raf=0;
    if(!active||doc.hidden||root.hidden||!inView||reducedMotion())return;
    if(!lastTick)lastTick=now;
    const elapsed=Math.min(.06,(now-lastTick)/1000);
    lastTick=now;lastDraw=now;
    if(!dragging){
      rk4Step(elapsed*.5);rk4Step(elapsed*.5);
      trail.push([pivX+armLen*Math.sin(theta),pivY+armLen*Math.cos(theta)]);
      if(trail.length>22)trail.shift();
    }
    paint();
    if(!dragging&&idleUntil&&now>=idleUntil){return;}
    scheduleNext();
  }
  function kick(refreshIdle=false){
    if(refreshIdle)idleUntil=performance.now()+IDLE_MS;
    if(!active||doc.hidden||root.hidden||!inView)return;
    if(reducedMotion()){paint();setCaption();return;}
    if(!idleUntil)idleUntil=performance.now()+IDLE_MS;
    if(raf||timer)return;
    lastTick=0;lastDraw=0;raf=requestAnimationFrame(step);
  }
  function stop(){
    if(timer){clearTimeout(timer);timer=0;}
    if(raf){cancelAnimationFrame(raf);raf=0;}
  }

  function angleFromPointer(e){
    const r=canvas.getBoundingClientRect();
    const dx=(e.clientX-r.left)-pivX, dy=Math.max(12,(e.clientY-r.top)-pivY);
    return Math.max(-MAX_ANGLE,Math.min(MAX_ANGLE,Math.atan2(dx,dy)));
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button&&e.button!==0)return;
    dragging=true;pointerId=e.pointerId;
    if(canvas.setPointerCapture)try{canvas.setPointerCapture(pointerId);}catch{}
    theta=angleFromPointer(e);omega=0;trail.length=0;
    setCaption();paint();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!dragging||e.pointerId!==pointerId)return;
    theta=angleFromPointer(e);omega=0;
    setCaption();paint();
  });
  function releaseDrag(e){
    if(!dragging||(e&&e.pointerId!==pointerId))return;
    if(canvas.hasPointerCapture&&canvas.hasPointerCapture(pointerId))try{canvas.releasePointerCapture(pointerId);}catch{}
    dragging=false;pointerId=null;
    setCaption();paint();kick(true);
  }
  canvas.addEventListener('pointerenter',()=>kick(true));
  canvas.addEventListener('focus',()=>kick(true));
  canvas.addEventListener('pointerup',releaseDrag);
  canvas.addEventListener('pointercancel',releaseDrag);
  canvas.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      theta=Math.max(-MAX_ANGLE,Math.min(MAX_ANGLE,theta+(e.key==='ArrowRight'?1:-1)*5*Math.PI/180));
      omega=0;trail.length=0;setCaption();paint();kick(true);
    }else if(e.key===' '||e.key==='Enter'){
      e.preventDefault();theta=INIT_ANGLE;omega=0;trail.length=0;setCaption();paint();kick(true);
    }
  });

  if(typeof ResizeObserver==='function')new ResizeObserver(scheduleResize).observe(canvas.parentElement||canvas);
  if(typeof IntersectionObserver==='function'){
    new IntersectionObserver(entries=>{
      inView=entries.some(en=>en.isIntersecting);
      if(inView)kick();else stop();
    },{threshold:.05}).observe(canvas);
  }
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop();else kick();});
  if(mediaMotion){
    const onMotion=()=>{if(reducedMotion()){stop();paint();}else kick();};
    if(mediaMotion.addEventListener)mediaMotion.addEventListener('change',onMotion);
    else if(mediaMotion.addListener)mediaMotion.addListener(onMotion);
  }
  new MutationObserver(()=>{if(reducedMotion()){stop();paint();}else kick();})
    .observe(doc.documentElement,{attributes:true,attributeFilter:['data-lab-motion','data-lab-contrast']});

  setCaption();
  return {
    show(){active=true;resize();setCaption();kick(true);},
    hide(){active=false;dragging=false;stop();}
  };
}

function mountWelcome(root,{openResult}){
  const count=root.querySelector('#homeKnowledgeCount');if(count)count.textContent=knowledgeTopics().length+' Topics';
  const labCount=root.querySelector('#homeLabCount');if(labCount)labCount.textContent=Object.keys(catalog).length+' Labs';
  const get=id=>root.querySelector('#'+id);
  const input=get('homeQuery'),list=get('homeResults'),status=get('homeSearchStatus'),form=get('homeSearch');
  root.querySelectorAll('img[data-cover]').forEach(img=>{img.src=photoUrl(img.dataset.cover);});

  // Dynamic subject filter strip derived directly from live catalog (zero hardcoded counts)
  const subjectsHost=get('homeSubjects');
  if(subjectsHost){
    const byCat=new Map();
    for(const exp of Object.values(catalog))byCat.set(exp.category,(byCat.get(exp.category)||0)+1);
    subjectsHost.replaceChildren();
    for(const [cat,n] of byCat.entries()){
      const btn=document.createElement('button');
      btn.type='button';btn.className='home-subject-pill';
      btn.dataset.nav='library';btn.dataset.category=cat;
      btn.innerHTML='<span>'+cat+'</span><small>'+n+'</small>';
      subjectsHost.append(btn);
    }
  }

  // 21-tick calibrated ruler progress visualization
  const rulerHost=get('homeRuler');
  const totalReq=requiredIds.size||21;
  if(rulerHost){
    rulerHost.replaceChildren();
    for(let i=0;i<totalReq;i++){
      const tick=document.createElement('span');
      tick.className='home-ruler-tick'+((i+1)%5===0?' major':'');
      rulerHost.append(tick);
    }
  }

  // Version & offline/session trust strip (strictly guarded for file:// and iOS WKWebView sandboxes!)
  const trust=get('homeTrustMeta');
  if(trust){
    const ver=document.querySelector('meta[name="application-version"]')?.content||'';
    let isWebAuth=false;
    try{
      const proto=window.location?.protocol||'';
      if(proto==='http:'||proto==='https:')isWebAuth=/\bphyslab_user=/.test(document.cookie||'');
    }catch{}
    trust.textContent=(isWebAuth?'Secure Online Session · Export Personal Backups Anytime':'Works Offline · Stored Locally Only')+(ver?' · v'+ver:'');
  }

  const pendulumStage=mountHeroPendulum(root,get('homePendulumCanvas'),get('homePendulumNote'));

  let greetingIndex=-1,period=-1,results=[],active=-1;
  function greet(next=false){
    const now=new Date(),hour=now.getHours(),current=hour<6||hour>=18?3:hour<11?0:hour<14?1:2;
    if(period!==current){period=current;greetingIndex=(now.getDate()+now.getMonth())%3;}
    else if(next)greetingIndex=(greetingIndex+1)%3;
    get('homeGreeting').textContent=greetings[period][greetingIndex];
  }
  function close(){
    list.hidden=true;status.hidden=true;input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');active=-1;
  }
  function highlight(i){
    const nodes=list.querySelectorAll('[role=option]');
    if(!nodes.length)return;
    active=(i+nodes.length)%nodes.length;
    nodes.forEach((node,n)=>node.setAttribute('aria-selected',String(n===active)));
    input.setAttribute('aria-activedescendant',nodes[active].id);
    nodes[active].scrollIntoView({block:'nearest'});
  }
  function open(i){
    if(!results[i])return;
    const row=results[i];close();openResult(row);
  }
  function search(){
    results=homeMatches(input.value);list.replaceChildren();active=-1;
    input.removeAttribute('aria-activedescendant');
    if(!input.value.trim()){close();return;}
    status.hidden=results.length>0;
    status.textContent=results.length?'':'No matches found. Try "Pendulum", "Ohmmeter", or "F=ma".';
    list.hidden=!results.length;input.setAttribute('aria-expanded',String(Boolean(results.length)));
    results.forEach((row,i)=>{
      const option=document.createElement('li'),label=document.createElement('small'),content=document.createElement('span'),title=document.createElement('strong'),detail=document.createElement('span');
      option.id='homeHit'+i;option.setAttribute('role','option');option.setAttribute('aria-selected','false');
      label.textContent={lab:'Lab',knowledge:'Concept',question:'Question'}[row.type];
      title.textContent=row.title;detail.textContent=row.description;content.append(title,detail);option.append(label,content);
      option.addEventListener('click',()=>open(i));list.append(option);
    });
  }
  form.onsubmit=e=>{
    e.preventDefault();
    if(!results.length)search();
    if(results.length)open(active<0?0:active);
    else input.focus();
  };
  input.oninput=search;input.onfocus=()=>{if(input.value.trim())search();};
  input.onkeydown=e=>{
    if(e.isComposing||e.keyCode===229)return;
    if(e.key==='Escape'){close();return;}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      if(list.hidden)search();if(!results.length)return;
      e.preventDefault();highlight(active<0?(e.key==='ArrowDown'?0:results.length-1):(active+(e.key==='ArrowDown'?1:-1)));
    }
  };
  form.addEventListener('focusout',e=>{if(e.relatedTarget&&!form.contains(e.relatedTarget))close();});
  root.ownerDocument.addEventListener('pointerdown',e=>{if(!root.hidden&&!form.contains(e.target))close();});
  get('nextGreeting').onclick=()=>greet(true);
  return {
    show(finished,last){
      greet();close();
      if(input===root.ownerDocument.activeElement&&input.value.trim())search();
      get('homeProgress').textContent=finished+' / '+totalReq;
      get('homeMeter').value=finished;get('homeMeter').max=totalReq;
      if(rulerHost){
        Array.from(rulerHost.children).forEach((el,idx)=>el.classList.toggle('done',idx<finished));
      }
      const hint=get('homeProgressHint');
      if(hint)hint.textContent=finished===0?'Pick an apparatus to light up your first tick':finished>=totalReq?'All required labs completed':Math.round(finished/totalReq*100)+'% complete';
      const back=get('homeResume'),startBtn=get('homeStartPendulum');
      const hasLast=Boolean(last&&catalog[last]);
      back.hidden=!hasLast;
      if(hasLast)back.textContent='Resume · '+(labTitles[last]||catalog[last].name)+' →';
      if(startBtn)startBtn.hidden=hasLast;
      pendulumStage.show();
      syncHomeCovers(root,true);
    },
    hide(){pendulumStage.hide();syncHomeCovers(root,false);}
  };
}

return {homeMatches, mountWelcome};
})();
