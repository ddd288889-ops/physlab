modules["parts.js"]=(()=>{
// Node names refer to exported Blender assemblies. Scene3D resolves their visible
// mesh descendants after applying the current experiment pose.
// Azimuth from the front (-Y), elevation in degrees, and optional near-plane distance.
// On the optics bench, place the close-up camera between the slit and screen to read the pattern.
// Keep scales square to the eye
// and give light paths or horizontal specimens a clear sightline past nearby components.
const inspectionAngles={
  'Nonlinear Ohm Scale':[2,7], 'Scale Reading Area':[2,7],
  'Voltmeter':[3,9], 'Wire Voltmeter':[3,9], 'Pressure Gauge':[4,9],
  'Photocurrent Ammeter':[4,10], 'Ammeter':[4,9], 'Angle Protractor':[2,6],
  'Glass Slab & Normal':[3,8], 'Semicircular Glass Block':[4,8],
  'First Force Gauge':[3,8], 'Second Force Gauge':[3,8],
  'Interference Fringe Screen':[0,4,.35], 'Diffraction Fringe Screen':[0,4,.35],
  'Double Slit & Adjuster':[-22,26], 'Single Slit & Adjuster':[-22,26],
  'Oil Film & Grid Tray':[6,78], 'Thermometer':[5,8], 'Gas Volume Scale':[5,9],
  'Charge-Discharge Switch':[12,42], 'Geiger Tube Window':[-48,24],
};
const part = (label, zoom, ...nodes) => ({label, nodes, zoom,view:inspectionAngles[label]});

const inspectionParts = {
  pendulum: [
    part("Pivot & Angle Protractor", 2.8, "Instrument pivot bearing", "Protractor enamel face", "Moving angle index"),
    part("Pendulum Bob & Cord Eyelet", 3.2, "Turned solid brass bob", "Cord eyelet", "Threaded bob crown"),
    part("Stand Clamp", 3.2, "Machined bosshead", "Star clamp handwheel", "Bosshead spindle")
  ],
  projectile: [
    part("Horizontal Launch Rail", 2.7, "Ground parallel launchway", "Rail mounting cheek", "Plunger breech"),
    part("Height Adjustment Clamp", 3.3, "Elevation slide block", "Release height thumbwheel"),
    part("Impact Recording Strip", 1.9, "Impact recording strip", "Landing paper hold-down")
  ],
  spring: [
    part("Spring & Suspension Loop", 1.95, "Steel spring winding", "Suspension loop"),
    part("Weights & Displacement Pointer", 3.0, "SpringLoad", "Displacement index"),
    part("Displacement Scale", 2.0, "Screen-printed metrology face", "Displacement unit")
  ],
  instantVelocity: [
    part("Light Interrupter Flag", 3.0, "Photogate interrupter", "Flag slide housing"),
    part("Photogate", 2.4, "Emitter lens", "Machined fork upright", "Cast fork bridge"),
    part("Interval Timer", 3.2, "Interval counter", "Counter bezel")
  ],
  hooke: [
    part("Spring & Hook", 2.1, "Drawn wire helix", "Suspension hook"),
    part("Weights & Reading Pointer", 2.8, "MassCarrier", "Knife-edge reading index"),
    part("Length Scale", 2.0, "Vertical rule", "Scale extrusion")
  ],
  forceAddition: [
    part("First Force Gauge", 2.7, "GaugeA", "GaugeAIndex"),
    part("Second Force Gauge", 2.7, "GaugeB", "GaugeBIndex"),
    part("Force Application Point", 3.2, "Shared clevis pivot")
  ],
  newton: [
    part("Cart & Inertia Weights", 2.6, "NewtonCart", "Removable inertia block"),
    part("Traction Capstan", 3.0, "Grooved traction capstan", "Axle hub locking bolt", "Capstan winding")
  ],
  mechanicalEnergy: [
    part("Electromagnetic Release", 2.8, "ReleaseHead", "Upper pole piece"),
    part("Optical Speed Sensor", 3.0, "Optical fork", "IR receiver", "Timing head saddle"),
    part("Cushioned Catch Cup", 3.2, "Shock absorbing catcher", "Catch cup rim")
  ],
  centripetal: [
    part("Rotating Sphere & Saddle", 2.8, "RotatingMass", "RadialSaddle"),
    part("Spindle & Bearing", 3.3, "Spindle bearing"),
    part("Speed Controller", 3.0, "Speed controller", "Motor speed dial")
  ],
  momentum: [
    part("Collision Cart 1", 2.7, "CartOne"),
    part("Collision Cart 2", 2.7, "CartTwo")
  ],
  lengthTools: [
    // Each measuring-tool mode has its own visible pair of contact features.
    part("Specimen & Contact Faces", 1.7, "Gauge specimen", "CaliperSample", "Hardened fixed exterior jaw",
         "Sliding exterior jaw", "MicroSample", "Carbide anvil", "Moving carbide spindle"),
    part("Scale Reading Area", 2.8, "Scale 10", "Lapped vernier plate", "Conical scale thimble", "Sleeve reference")
  ],
  friction: [
    part("Slider Block & Contact Sole", 2.8, "Weighted sliding shoe", "Replaceable contact sole"),
    part("Force Gauge & Pointer", 2.9, "Calibrated force gauge", "Spring scale face", "TowGaugeIndex")
  ],
  capacitor: [
    part("Capacitor & Terminals", 2.7, "Rolled aluminium capacitor can", "Cap plus", "Cap minus"),
    part("Charge-Discharge Switch", 3.0, "Double throw knife switch", "CapLever", "Charge contact", "Discharge contact"),
    part("Voltmeter", 2.8, "CapNeedle dial plate", "CapNeedle jeweled pointer")
  ],
  resistivity: [
    part("Sliding Contact & Cursor", 3.0, "WireJaw", "Cursor sight glass"),
    part("Wire Tensioner", 3.1, "Wire preload spring", "Tension micrometer wheel", "Tension end bracket"),
    part("Wire Voltmeter", 2.8, "WireNeedle dial plate", "WireNeedle jeweled pointer")
  ],
  multimeter: [
    part("Function Selector Dial", 3.1, "Dial", "Selector socket bezel"),
    part("LCD Display", 2.8, "LCD bezel", "LCD panel"),
    part("Test Component", 3.0, "DUT lacquered resistor", "DUT tinned lead"),
    part("Probe Input Jacks", 3.0, "Recessed 4 mm jack", "Fused current jack", "Fused current jack.001", "Recessed 4 mm jack.001")
  ],
  analogOhm: [
    part("Nonlinear Ohm Scale", 2.8, "Ohm dial plate", "Ohm needle assembly"),
    part("Zero-Adjust Knob & Index", 4.0, "Ohm zero control", "Ohm zero control bezel"),
    part("Mode Selector & Test Resistor", 2.5, "Ohm selector deck", "Ohm test selector", "Ohm reference body")
  ],
  emf: [
    part("Slide Rheostat", 2.6, "Emf porcelain barrel", "Emf nickel slide rail", "EmfSlider"),
    part("Voltmeter", 2.9, "EmfVolt dial plate", "EmfVolt jeweled pointer"),
    part("Ammeter", 2.9, "EmfAmp dial plate", "EmfAmp jeweled pointer")
  ],
  induction: [
    part("Bar Magnet", 2.7, "BarMagnet"),
    part("Induction Coil", 3.0, "Enamelled copper solenoid", "Open-bore solenoid bobbin"),
    part("Galvanometer", 2.8, "Galvanometer dial plate", "Galvanometer jeweled pointer")
  ],
  transformer: [
    part("Primary Coil & Tap", 2.8, "PrimaryTurn0", "PrimaryTurnTap", "PrimaryTurn wiper shoe"),
    part("Secondary Coil & Tap", 2.8, "SecondaryTurn0", "SecondaryTurnTap", "SecondaryTurn wiper shoe"),
    part("Output Voltmeter", 2.8, "TransformNeedle dial plate", "TransformNeedle jeweled pointer")
  ],
  sensor: [
    part("Photoresistor", 3.1, "Photocell housing", "Photoconductor", "Photoresistor meander"),
    part("Relay Contacts", 3.0, "RelayArmature", "Fixed relay contact", "Electromagnetic relay coil"),
    part("Threshold Control Knob", 3.1, "Threshold control knob", "Threshold index", "Controller dial plate")
  ],
  lamp: [
    part("Bulb & Filament", 3.0, "IvBulb", "IvFilament", "Iv screw cap"),
    part("Slide Rheostat", 2.6, "Iv porcelain barrel", "Iv nickel slide rail", "IvSlider"),
    part("Ammeter", 2.8, "IvAmp dial plate", "IvAmp jeweled pointer")
  ],
  refraction: [
    part("Glass Slab & Normal", 2.4, "Parallel glass slab", "Normal reference"),
    part("Incident Light Source", 3.0, "laserHead", "Focusing collar", "Aperture"),
    part("Angle Protractor", 2.0, "Dial insert", "Machined dial rim")
  ],
  doubleSlit: [
    part("Double Slit & Adjuster", 2.35, "Cassette frame", "maskMiddle", "Micrometer drum"),
    part("Interference Fringe Screen", 1.8, "Viewing area", "Calibrated screen rule"),
    part("Collimated Light Source", 2.9, "Collimator barrel", "Exit lens")
  ],
  oilFilm: [
    part("Dropper & Capillary Tip", 2.8, "Graduated barrel", "Capillary", "Solution meniscus"),
    part("Oil Film & Grid Tray", 1.45, "Spreading tray", "filmBoundary")
  ],
  boyle: [
    part("Piston & Seal Ring", 2.6, "piston", "Piston seal", "Piston crown"),
    part("Gas Volume Scale", 2.4, "Volume scale backing", "Volume unit"),
    part("Pressure Gauge", 2.8, "Meter scale plate", "Gauge pointer", "Meter bezel")
  ],
  diffraction: [
    part("Single Slit & Adjuster", 2.35, "Cassette frame", "maskLeft", "maskRight", "Micrometer drum"),
    part("Diffraction Fringe Screen", 1.8, "Viewing area", "Calibrated screen rule"),
    part("Collimated Light Source", 2.9, "Collimator barrel", "Exit lens")
  ],
  travelingWave: [
    part("Drive Flywheel", 3.0, "Drive flywheel", "Wheel rim", "Drive crank pin"),
    part("Oscillating Rod & Tracer Bead", 2.7, "waveArm24", "bead24"),
    part("End Damping Sleeve", 3.0, "Damping sleeve")
  ],
  totalReflection: [
    part("Semicircular Glass Block", 2.5, "Semicircular glass", "Polished prism edge"),
    part("Incident Light Source", 3.0, "laserHead", "Aperture", "Focusing collar"),
    part("Angle Protractor", 2.0, "Dial insert", "Machined dial rim")
  ],
  photoelectric: [
    part("Photocathode & Anode", 2.7, "Photocathode", "Anode collector", "Collector grid"),
    part("Monochromatic Light Source", 2.8, "Monochromator", "Lamp focusing sleeve", "Light source lens"),
    part("Photocurrent Ammeter", 2.8, "Meter scale plate", "Gauge pointer", "Meter bezel")
  ],
  isochoric: [
    part("Sealed Gas Chamber", 2.3, "vesselShell", "Lid gasket"),
    part("Thermometer", 2.8, "Thermometer capillary", "Thermometer backing", "temperatureColumn"),
    part("Pressure Gauge", 2.8, "Meter scale plate", "Gauge pointer", "Meter bezel")
  ],
  decay: [
    part("Sealed Radioactive Source", 3.0, "Sealed specimen", "Specimen holder"),
    part("Geiger Tube Window", 3.1, "Mica window", "Window protector", "Window grid"),
    part("Remaining Nuclei Display", 1.85, "Matrix aperture", "Counting display enclosure")
  ]
};

return {inspectionParts};
})();
