modules["lab-acoustics.js"]=(()=>{
// Each preview identifies a physical source. Only corresponding manual controls emit it.
const {soundCue, previewTape}=modules["sound.js"];

function source(label,example,keys={},note='Recorded clip of equivalent mechanical action'){
  return {label,example,keys,note};
}
const tape=()=>source('Ticker-timer reed vibration','timer',{},'Synthesized at the selected ticker frequency; 25 Hz and 50 Hz are audibly distinct');
const optics=()=>source('Optical bench carriage slide','slide',{distance:'slide'},'Procedural sliding friction along the rail; light propagation remains silent');
const labAcoustics={
  pendulum:source('Pendulum length clamp latch','clasp',{length:'clasp'}),
  projectile:source('Ball impact on benchtop','strike',{height:'clasp'},'Recorded collision clip, triggered on landing'),
  spring:source('Hanging metal mass','metal',{mass:'metal'}),
  instantVelocity:tape(),newton:tape(),mechanicalEnergy:tape(),
  hooke:source('Attaching slotted mass','metal',{mass:'metal'}),
  forceAddition:source('Locking dynamometer hook','clasp',{angle:'clasp'}),
  centripetal:source('Adjusting counterweight','metal',{radius:'clasp',mass:'metal'}),
  momentum:source('Two-cart collision','strike',{firstMass:'metal',secondMass:'metal'},'Recorded collision clip triggered on contact, scaled by impact speed'),
  lengthTools:source('Sliding measuring jaws','slide',{width:'slide',tool:'clasp'},'Friction sound for moving jaws; recorded mechanical contact when switching tools'),
  friction:source('Block sliding across surface','slide',{mass:'metal'},'Procedural sliding friction; recorded metallic contact when adding weights'),
  analogOhm:source('Switching ohmmeter range','clasp',{range:'clasp',connection:'clasp',external:'clasp',battery:'clasp'}),
  capacitor:source('Toggling charge/discharge switch','switchOn',{mode:'switchOn'}),
  resistivity:source('Adjusting wire clamp','clasp',{length:'clasp'}),
  multimeter:source('Turning selector dial','clasp',{mode:'clasp',range:'clasp',jack:'clasp',wiring:'clasp',power:'switchOn',polarity:'clasp',fuse:'clasp'}),
  emf:source('Moving rheostat slider','slide',{load:'slide'},'Procedural friction sound of the rheostat wiper'),
  induction:source('Moving magnet guide','slide',{motion:'slide',pole:'clasp'},'Friction sound for the guide; recorded mechanical click when flipping the holder'),
  transformer:source('Changing coil tap','clasp',{primary:'clasp',secondary:'clasp'}),
  sensor:source('Relay contact closure','switchOn',{},'Recorded switch clip simulating relay click when crossing the illuminance threshold'),
  lamp:source('Adjusting power supply knob','clasp',{voltage:'clasp'}),
  refraction:source('Adjusting light-source angle lock','clasp',{angle:'clasp'}),
  doubleSlit:optics(),
  oilFilm:source('Droplet hitting liquid surface','drop',{},'Recorded water-drop clip triggered during pipette calibration and film spreading'),
  boyle:source('Pushing/pulling syringe plunger','slide',{volume:'slide'},'Procedural short-stroke piston friction sound'),
  diffraction:optics(),
  travelingWave:source('Adjusting drive-rod clamp','clasp',{amp:'clasp'}),
  totalReflection:source('Rotating angle-dial detent','clasp',{angle:'clasp'}),
  photoelectric:source('Adjusting monochromator selector','clasp',{frequency:'clasp'},'Recorded mechanical detent clip; photoelectron emission remains silent'),
  isochoric:source('Latching gas-chamber lid','clasp',{volume:'clasp'}),
  decay:source('Geiger tube electronic pulse','geiger',{},'Synthesized detector pulse. Sample detection efficiency is 1%; each parent nucleus decays randomly according to its half-life.')
};
function previewLabSound(id,hz=50){
  const key=labAcoustics[id]?.example;
  if(key==='timer')previewTape(hz);
  else if(key)soundCue(key);
}
function parameterSound(id,key,prev,next){
  if(prev[key]===next[key])return;
  if(id==='sensor'){
    const before=prev.light<prev.threshold,after=next.light<next.threshold;
    if(before!==after)soundCue(after?'switchOn':'switchOff');
    return;
  }
  let cue=labAcoustics[id]?.keys[key];
  if(cue==='switchOn'&&!next[key])cue='switchOff';
  if(cue)soundCue(cue,{limit:cue==='slide'?150:115});
}

return {labAcoustics, previewLabSound, parameterSound};
})();
