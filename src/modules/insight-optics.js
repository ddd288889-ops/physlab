modules["insight-optics.js"]=(()=>{
const {interferenceIntensity, diffractionIntensity}=modules["slit-physics.js"];
const {line, mark, label, arrow}=modules["insight-draw.js"];

const jade='#216c61', amber='#9b5937', slate='#375c76', pale='#e4ebe3';
const caption={'font-size':14};
const rad=a=>a*Math.PI/180;
const format=(n,d=2)=>Number(n.toFixed(d)).toString();
function fringe(isDouble) {
  const profile=isDouble?interferenceIntensity:diffractionIntensity;
  const length=s=>isDouble?s.spacing:s.minimum;
  const phase=(s,y)=>Math.PI*y/length(s);
  return {
    title:isDouble?'How Two Light Waves Form Bright & Dark Fringes':'How a Single Narrow Slit Produces Dark Fringes',
    screenProbe:true,
    describe(p,s,y){
      const u=phase(s,y);
      return 'At '+format(y)+' mm from screen center under small-angle uniform illumination, '+
        (isDouble?'optical path difference ≈ '+format(y/s.spacing*p.wavelength,1)+' nm, I/Iₘₐₓ = cos²(πdy/λL)':'center to 1st dark fringe is '+format(s.minimum)+' mm, I/I₀ = (sin u/u)² with u = πay/(λL)')+
        '. Relative intensity here is '+format(profile(u)*100,1)+'%.';
    },
    draw(svg,p,s,y){
      const extent=8, left=45,right=347,top=34,bottom=141,px=x=>left+(right-left)*(x+extent)/(2*extent),py=v=>bottom-(bottom-top)*v;
      label(svg,left,22,'Relative intensity I/I₀',caption);
      for(const value of [0,.5,1]){
        line(svg,left,py(value),right,py(value),{stroke:'#bdcbc5','stroke-width':.9});
        label(svg,left-8,py(value)+4,format(value),{'text-anchor':'end','font-size':13});
      }
      for(const mm of [-8,-4,0,4,8]){
        line(svg,px(mm),bottom,px(mm),bottom+4);
        label(svg,px(mm),bottom+19,String(mm),{'text-anchor':'middle','font-size':13});
      }
      let path='';
      for(let i=0;i<=420;i++){
        const x=2*extent*i/420-extent;
        path+=(i?' L ':'M ')+px(x).toFixed(2)+' '+py(profile(phase(s,x))).toFixed(2);
      }
      mark(svg,'path',{d:path,fill:'none',stroke:jade,'stroke-width':2.7});
      line(svg,px(y),top,px(y),bottom,{stroke:amber,'stroke-dasharray':'4 4'});
      mark(svg,'circle',{cx:px(y),cy:py(profile(phase(s,y))),r:4.5,fill:amber});
      label(svg,(left+right)/2,187,'Screen position y / mm',{'text-anchor':'middle',...caption});
      line(svg,364,20,364,178,{stroke:'#c0c9bc','stroke-width':1});
      label(svg,460,28,isDouble?'Phasor sum of 2 slits':'Aperture phasor sum',{'text-anchor':'middle',...caption});
      // Equal sources are drawn head to tail. For one slit, equal-width strips approximate the aperture integral.
      const u=phase(s,y),count=isDouble?2:32,segment=68/count,ox=454,oy=102;
      let x=ox,z=oy;
      for(let j=0;j<count;j++){
        const q=isDouble?(2*j-1)*u:2*u*((j+.5)/count-.5);
        const nx=x+segment*Math.cos(q),nz=z-segment*Math.sin(q);
        if(isDouble)arrow(svg,x,z,nx,nz,{stroke:j?slate:amber,'stroke-width':2.8});
        else line(svg,x,z,nx,nz,{stroke:slate,'stroke-width':2.5});
        x=nx;z=nz;
      }
      mark(svg,'circle',{cx:ox,cy:oy,r:3,fill:'#283e38'});
      line(svg,ox,148,x,148,{stroke:jade,'stroke-width':4});
      mark(svg,'circle',{cx:x,cy:148,r:2.7,fill:jade});
      const v=profile(u);
      label(svg,460,179,isDouble?(v<.005?'Destructive':v>.995?'Constructive':'Partial overlap'):'Amp. / peak = '+format(Math.sqrt(v)),{'text-anchor':'middle',...caption});
    }
  };
}
function boundary(internal){
  return {
    title:internal?'Energy Split Across the Critical Angle':'Direction Change Upon Refraction',
    describe(p,s){
      if(internal)return 'From a medium of index '+p.index+' into air, the critical angle is '+format(s.critical)+'°. Unpolarized power reflectance is '+format(s.reflectance,1)+'%, transmittance '+format(s.transmittance,1)+'%.';
      return 'Monochromatic light entering glass from air keeps its frequency constant. Speed and wavelength drop to '+format(1/p.index,3)+'× their air values; '+p.angle+'° incidence gives '+format(s.refracted)+'° refraction.';
    },
    draw(svg,p,s){
      const cx=248,cy=99,inc=rad(p.angle),ref=rad(s.refracted),len=70;
      mark(svg,'rect',{x:28,y:cy,width:495,height:76,rx:2,fill:pale});
      line(svg,28,cy,523,cy);line(svg,cx,15,cx,175,{stroke:'#798b84','stroke-dasharray':'4 4','stroke-width':1.2});
      const ray=(a,dir,stroke)=>arrow(svg,cx,cy,cx+len*Math.sin(a),cy+dir*len*Math.cos(a),{stroke,'stroke-width':2.8});
      arrow(svg,cx-len*Math.sin(inc),cy-len*Math.cos(inc),cx,cy,{stroke:amber,'stroke-width':3});
      if(internal)ray(inc,-1,slate);
      if(!internal||(!s.total&&s.transmittance>1e-8))ray(ref,1,jade);
      label(svg,36,30,internal?'Glass':'Air',caption);label(svg,36,165,internal?'Air':'Glass',caption);
      label(svg,359,57,'Incident  '+p.angle+'°',caption);
      label(svg,359,135,internal&&s.total?(s.atCritical?'Critical · grazing':'Total reflection'):('Refracted  '+format(s.refracted,1)+'°'),caption);
      label(svg,28,192,internal?'Arrows show propagation; power split is shown below.':'Shows incident & refracted rays only; angles from normal.',caption);
    }
  };
}
const opticalInsights={doubleSlit:fringe(true),diffraction:fringe(false),refraction:boundary(false),totalReflection:boundary(true)};

return {opticalInsights};
})();
