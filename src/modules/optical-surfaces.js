modules["optical-surfaces.js"]=(()=>{
// The screen strips carry sampled illuminance, while the drawn light cone and oil
// film are visual aids. None of these surfaces is a polished glass instrument.
function opticalSurface(name) {
  if (/^strip\d+$/.test(name)) return 'screen';
  if (name === 'beam' || name === 'IvHalo' || name === 'SensorHalo') return 'lightVolume';
  if (name === 'film') return 'film';
  return null;
}

function normalReflectance(index) {
  return ((index - 1) / (index + 1)) ** 2;
}

function srgb(linear) {
  return linear <= .0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - .055;
}

// fringePose encodes each spectral channel as 15 + 238 × hue × √(I/Imax).
// Decode it once per possible input byte, with neutral ambient light on the
// diffusing screen. The same display transfer is used on both rendering paths.
const screenResponse = new Map();
function response(darkroom) {
  if (!screenResponse.has(darkroom)) {
    const ambient = darkroom ? .002 : .031;
    const levels = Float32Array.from({length:256}, (_, value) => {
      const amplitude = Math.max(0, Math.min(1, (value - 15) / 238));
      return srgb(ambient + (.89 - ambient) * amplitude ** 2);
    });
    screenResponse.set(darkroom, levels);
  }
  return screenResponse.get(darkroom);
}

function projectedColor(kind, material, darkroom) {
  if (kind === 'screen') {
    const levels = response(darkroom);
    return [levels[Math.round(material[0] * 255)], levels[Math.round(material[1] * 255)],
      levels[Math.round(material[2] * 255)], 1];
  }
  if (kind === 'lightVolume') return [material[0], material[1], material[2], material[3] * .72];
  // Colour wash marks the monolayer's area, leaving the counting grid readable.
  const exposure = darkroom ? .61 : .91;
  return [material[0] * exposure, material[1] * exposure, material[2] * exposure, material[3] * .42];
}

// In the front-on inspection camera, register an enhanced reading strip to the
// exported ruler and each physical graduation. Its five ranges follow the
// same engraved scale assemblies selected by fringePose.
const scaleRanges=[['scaleHalf',.5],['scaleOne',1],['scaleTwo',2],['scaleFive',5],['scaleTen',10]];
function drawScreenRule(ctx,nodes,graduations,project){
  const plate=nodes['Calibrated screen rule'];
  const range=scaleRanges.find(([name])=>nodes[name]?.shown);
  if(!plate||graduations.length!==37||!range)return;
  const [hw,hd,hh]=plate.bounds.half;
  const a=project(plate,-hw,-hd,hh),b=project(plate,hw,-hd,hh);
  const c=project(plate,hw,-hd,-hh),d=project(plate,-hw,-hd,-hh);
  if(Math.abs(d[1]-a[1])<10)return;
  ctx.save();
  const metal=ctx.createLinearGradient(a[0],a[1],d[0],d[1]);
  metal.addColorStop(0,'#d6dad8');metal.addColorStop(.11,'#c0c8c5');metal.addColorStop(1,'#a7b2af');
  ctx.fillStyle=metal;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.lineTo(...d);ctx.closePath();ctx.fill();
  const width=Math.hypot(b[0]-a[0],b[1]-a[1]),size=Math.min(16,Math.max(8,width*.023));
  ctx.font='600 '+size+'px Consolas, "Liberation Mono", monospace';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle=ctx.strokeStyle='#243130';ctx.lineWidth=Math.max(.85,width*.0021);ctx.beginPath();
  graduations.forEach((tick,i)=>{
    const h=tick.bounds.half[2],from=project(tick,0,0,-h),to=project(tick,0,0,h);
    ctx.moveTo(...from);ctx.lineTo(...to);
    if(i%6===0){
      const value=(i/2-9)*range[1];
      ctx.fillText(String(value),to[0],to[1]-size*.69);
    }
  });
  ctx.stroke();
  ctx.restore();
}

return {opticalSurface, normalReflectance, projectedColor, drawScreenRule};
})();
