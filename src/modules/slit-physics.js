modules["slit-physics.js"]=(()=>{
// Paraxial screen geometry for a coherent monochromatic source and an ideal slit aperture.
// The parameter controls are in nm (wavelength), m (screen distance) and mm (slit dimensions).
function wavelengthFromSpacing(spacingMm,gapMm,distanceM) {
  return spacingMm*gapMm/distanceM*1000;
}

function sampleDoubleSlit(p,t) {
  const spacing=p.wavelength*p.distance/p.gap*.001;
  return {t,spacing,span:5*spacing,measured:wavelengthFromSpacing(spacing,p.gap,p.distance)};
}

function sampleSingleSlit(p,t) {
  const sineOfFirstMinimum=p.wavelength*1e-6/p.slit;
  const minimum=p.distance*1000*sineOfFirstMinimum;
  return {t,minimum,width:2*minimum,angle:Math.asin(Math.max(-1,Math.min(1,sineOfFirstMinimum)))*180/Math.PI};
}

// Half the phase difference in radians is πx/Δx for two slits, πx/x₁ for one slit.
function interferenceIntensity(phase) {
  return Math.cos(phase)**2;
}

function sinc(phase) {
  return phase===0?1:Math.sin(phase)/phase;
}

function diffractionIntensity(phase) {
  return sinc(phase)**2;
}

return {wavelengthFromSpacing, sampleDoubleSlit, sampleSingleSlit, interferenceIntensity, sinc, diffractionIntensity};
})();
