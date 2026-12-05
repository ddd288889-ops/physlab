modules["optical-screen.js"]=(()=>{
const {interferenceIntensity, diffractionIntensity}=modules["slit-physics.js"];

const spectrum = wavelength => {
  let rgb;
  if(wavelength < 440) rgb = [(440-wavelength)/40,0.16,1];
  else if(wavelength < 490) rgb = [0,(wavelength-440)/50,1];
  else if(wavelength < 510) rgb = [0,1,(510-wavelength)/20];
  else if(wavelength < 580) rgb = [(wavelength-510)/70,1,.08];
  else if(wavelength < 645) rgb = [1,(645-wavelength)/65,.03];
  else rgb = [1,.05,.03];
  return rgb;
};
function color(rgb, brightness=1){
  return '#' + rgb.map(v=>Math.round(15+238*Math.max(0,Math.min(1,v*brightness))).toString(16).padStart(2,'0')).join('');
}

const scaleRules=new Map([[.5,'scaleHalf'],[1,'scaleOne'],[2,'scaleTwo'],[5,'scaleFive'],[10,'scaleTen']]);

// Each engraved ruler spans 18 scale units. Keep six double-slit periods or four first-minimum offsets visible.
function slitScreenScale(spacing,double) {
  const needed=(double?6:4)*spacing;
  for(const factor of scaleRules.keys())if(18*factor+1e-8>=needed)return factor;
  return 10;
}

function poseSlitScreen(nodes,p,s,double){
  const shade = spectrum(p.wavelength);
  const spacing = double ? s.spacing : s.width/2;
  const fieldScale=slitScreenScale(spacing,double);
  const activeRule=scaleRules.get(fieldScale);
  const intensityAtPhase=double?interferenceIntensity:diffractionIntensity;
  for(const rule of scaleRules.values()) nodes[rule].visible=rule===activeRule;
  for(let i=0;i<145;i++){
    const x=(i-72)*.125*fieldScale;
    const u=Math.PI*x/spacing;
    const intensity=intensityAtPhase(u);
    const strip=nodes['strip'+i];
    // The screen is continuously illuminated; adjacent samples must meet even
    // when a software rasterizer has no multisample antialiasing.
    strip.scale.x=.01925/.0191;
    strip.color=color(shade,Math.sqrt(intensity));
  }
  const slitWidth=.035;
  const halfOpening=double ? (p.gap+slitWidth)/2 : p.slit*(.10/.12);
  nodes.maskLeft.position.x=-(.38+halfOpening);
  nodes.maskRight.position.x=.38+halfOpening;
  if(double) nodes.maskMiddle.scale.x*=(p.gap-slitWidth)/.14;
  nodes.beam.color=color(shade);
  // Slit y=-.320 and screen y=1.066 before pose; 0.900 Blender unit represents one metre of rail.
  nodes.screenStage.position.y+=.90*p.distance-1.386;
}

return {spectrum, color, slitScreenScale, poseSlitScreen};
})();
