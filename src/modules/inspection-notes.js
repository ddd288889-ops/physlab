modules["inspection-notes.js"]=(()=>{
// Match the visible specimen by name so changing the order of close-ups cannot swap instructions.
const inspectionNotes = {
  pendulum: {
    'Pivot & Angle Protractor':'View the moving index square to the pivot axis so the resting string aligns with the zero mark, then read the release angle from vertical.',
    'Pendulum Bob & Cord Eyelet':'Locate the eyelet where the cord attaches; measure pendulum length all the way from the pivot to the center of the bob, including the section below the eyelet.',
    'Stand Clamp':'Trace the crossbar to the bosshead and star handwheel; tighten the wheel against the upright rod so the recorded pivot point cannot shift vertically.'
  },
  projectile: {
    'Horizontal Launch Rail':'Sight along the parallel rails to the exit mouth; the ball leaves along the tangent to the rail end, so a level exit ensures zero initial vertical velocity.',
    'Height Adjustment Clamp':'Locate the sliding elevation block held by the clamp; after changing launch height, re-measure the vertical drop from the ball center at exit to its first impact on the strip.',
    'Impact Recording Strip':'Use the plumb projection directly beneath the launch exit as x = 0, and take the first mark on the recording strip as the landing point.'
  },
  spring: {
    'Spring & Suspension Loop':'Look downward from the fixed upper suspension loop: the top stays stationary while the bottom oscillates, and the distance between them gives the instantaneous spring length.',
    'Weights & Displacement Pointer':'Track the pointer moving with the hanging load; as it passes through the equilibrium position, displacement is zero and speed reaches its maximum.',
    'Displacement Scale':'Read the pointer straight-on against the scale face, subtracting the same equilibrium reading every time while preserving the sign above or below equilibrium.'
  },
  instantVelocity: {
    'Light Interrupter Flag':'Measure the flag width along the cart\'s direction of travel; dividing that width by the beam-interruption time yields the average velocity as the flag passes.',
    'Photogate':'Identify the opposing emitter and receiver across the fork; an optical trigger signal is generated only when the interrupter flag passes between them.',
    'Interval Timer':'Follow the photogate lead to the timer: photogate timing measures the interval between beam break and clear, whereas ticker-tape timing relies on the period between consecutive dots.'
  },
  hooke: {
    'Spring & Hook':'Identify the top suspension point and bottom hook; record the unloaded distance between them as the natural length L₀ before comparing loaded equilibrium lengths.',
    'Weights & Reading Pointer':'View the knife-edge pointer moving with the weights head-on and wait until oscillations stop; at rest, spring tension equals the weight of the hanging load.',
    'Length Scale':'Read both the unloaded and loaded pointer positions on the same vertical scale; the difference between the two readings is the spring extension.'
  },
  forceAddition: {
    'First Force Gauge':'Draw the first component force along the axis of this gauge with length proportional to its reading; this axis serves as the 0° angle reference.',
    'Second Force Gauge':'When changing the included angle, measure along the new axis of the second gauge while verifying that its force magnitude remains unchanged.',
    'Force Application Point':'Locate the shared clevis pivot where both pulling lines meet; construct both component vectors from this point and draw the diagonal of the parallelogram.'
  },
  newton: {
    'Cart & Inertia Weights':'Inspect the removable inertia block mounted on the cart; when comparing runs under the same driving force, total mass includes both the cart body and all onboard weights.',
    'Traction Capstan':'Trace the pull cord from the grooved capstan to the cart; the cord pulls parallel to the track, and uncoupling it lets you verify friction compensation from uniform dot spacing.'
  },
  mechanicalEnergy: {
    'Electromagnetic Release':'Locate the upper pole piece above the sphere; take the sphere\'s center at the moment the magnet releases as the initial height, then measure the vertical drop of the center.',
    'Optical Speed Sensor':'Identify the fixed detection plane across the optical fork; when comparing kinetic and potential energy, both speed and height must be evaluated at that exact same elevation.',
    'Cushioned Catch Cup':'Find the rim where the free-fall zone ends; both positions chosen for testing mechanical energy conservation must lie above the point where the sphere contacts the cup.'
  },
  centripetal: {
    'Rotating Sphere & Saddle':'Measure the radial distance along the saddle from the spindle axis to the sphere\'s center of mass; increase this radius at constant angular velocity to compare centripetal forces.',
    'Spindle & Bearing':'Locate the true rotation axis through the bearing bore; at every point along the orbit, the centripetal force points from the rotating sphere directly toward this axis.',
    'Speed Controller':'Vary the rotation speed with the dial while holding radius and mass fixed; doubling the angular velocity quadruples the required centripetal force.'
  },
  momentum: {
    'Collision Cart 1':'Track the same reference mark on Cart 1 before and after impact, dividing each displacement by elapsed time; if the cart rebounds, record its velocity as negative.',
    'Collision Cart 2':'Confirm that Cart 2 starts at rest, then measure its post-collision direction and speed, multiplying by Cart 2\'s own mass to find its momentum.'
  },
  lengthTools: {
    'Specimen & Contact Faces':'After switching tools, check both specimen faces: align the ruler edge flush, seat the caliper\'s exterior jaws snugly, or close the micrometer\'s anvil and spindle gently against the faces.',
    'Scale Reading Area':'For the ruler, subtract end readings; for the caliper, read the main scale left of the vernier zero and find the aligned mark; for the micrometer, check first whether the 0.5 mm mark is visible.'
  },
  friction: {
    'Slider Block & Contact Sole':'Inspect the bottom sole contacting the track; increase the horizontal pull gradually and note the force bracket where the block transitions from rest to motion.',
    'Force Gauge & Pointer':'Read the applied tension along the pulling line; while the block accelerates, subtract mass times acceleration from the pulling force to obtain kinetic friction.'
  },
  capacitor: {
    'Capacitor & Terminals':'Trace the leads from the marked positive and negative posts; voltage across the capacitor must be measured directly across these two terminals.',
    'Charge-Discharge Switch':'Follow the moving knife blade between its two fixed contacts to see when the capacitor connects to the power supply versus the discharge branch.',
    'Voltmeter':'Read the capacitor voltage straight-on from the dial plate at matching elapsed times during charging and discharging, noting the opposite directions of change.'
  },
  resistivity: {
    'Sliding Contact & Cursor':'Locate where the sliding contact presses the wire and measure from the fixed tap to this point; each volt-ampere pair corresponds to that active wire length.',
    'Wire Tensioner':'Inspect the preload spring at the end bracket to see how it keeps the wire taut and straight so the scale span equals the true wire length.',
    'Wire Voltmeter':'Keep wire diameter and test current constant while moving the sliding tap, then compare voltmeter readings against the corresponding active lengths.'
  },
  multimeter: {
    'Function Selector Dial':'Check the dial pointer against DC voltage, DC current, or resistance mode, then match the display unit to the active range.',
    'LCD Display':'Record the digits together with the decimal point, unit, and minus sign; if OL appears, recheck the selected range and circuit wiring for that mode.',
    'Test Component':'Trace the leads at both ends of the test resistor; disconnect the external power source before measuring resistance so no other path biases the reading.',
    'Probe Input Jacks':'Keep the black lead in COM and move the red lead to VΩ or a current jack (mA / 10A) according to the mode; verify both leads whenever changing function.'
  },
  analogOhm: {
    'Nonlinear Ohm Scale':'Read right-to-left from 0 Ω through center-scale to ∞, then multiply the needle\'s dial mark by the selected range multiplier.',
    'Zero-Adjust Knob & Index':'Short the probes together first and turn the knob until the needle reaches 0 Ω on the right; recheck zero after every range change or battery adjustment.',
    'Mode Selector & Test Resistor':'Identify the Open, Short, and Test Resistor positions on the selector deck; the same resistor should yield the same resistance value across properly zeroed ranges.'
  },
  emf: {
    'Slide Rheostat':'Locate the wiper sliding along the resistance wire and trace back to the fixed terminal; more wire included in the loop yields a smaller circuit current.',
    'Voltmeter':'Confirm the voltmeter is connected across the source terminals, recording terminal voltage U paired with the simultaneous current I at each load step.',
    'Ammeter':'Follow the series branch to the ammeter and record current as load changes; compute internal resistance from two U–I pairs using −ΔU/ΔI.'
  },
  induction: {
    'Bar Magnet':'Identify which magnetic pole faces the coil and compare the galvanometer deflection direction when that same pole approaches versus recedes along the axis.',
    'Induction Coil':'Sight along the central bore as the magnet moves; whenever the magnetic flux threading the turns changes, an induced current flows in the closed winding.',
    'Galvanometer':'Locate the center-zero mark first, then note which side the needle deflects toward; compare signs at the same position when reversing the magnet\'s motion.'
  },
  transformer: {
    'Primary Coil & Tap':'Locate the common terminal and movable tap on the input winding to see which coil turns are actively connected across the primary.',
    'Secondary Coil & Tap':'Keep the primary unchanged, compare the active secondary turns before and after moving the tap, and check the matching change in output voltage.',
    'Output Voltmeter':'Note the AC symbol on the dial; the reading is the RMS secondary voltage, which should be divided by the RMS primary voltage to verify the turns ratio.'
  },
  sensor: {
    'Photoresistor':'Inspect the serpentine photoconductive track on the sensor face; lower ambient light and compare how photoresistor resistance and sampled divider voltage rise together.',
    'Relay Contacts':'Follow the movable armature to the fixed contact; as illuminance drops past the threshold, observe the contact closing simultaneously with current appearing in the lamp branch.',
    'Threshold Control Knob':'Check the knob index while holding ambient light constant and turning the threshold dial, noting the relay state as the two levels cross.'
  },
  lamp: {
    'Bulb & Filament':'View the filament through the glass envelope; raise the bulb voltage and compare U/I at each step to see how resistance grows as the filament heats up.',
    'Slide Rheostat':'Note the wiper position along the winding; after each adjustment of the lamp voltage, record both voltage and current together at that setting.',
    'Ammeter':'Trace the series branch through the ammeter and compare current increments for equal voltage steps to judge whether filament resistance stays constant.'
  },
  refraction: {
    'Glass Slab & Normal':'Identify the normal perpendicular to the glass face at the entry point, and measure both the incident and refracted angles from this line.',
    'Incident Light Source':'Follow the beam leaving the aperture; after changing the angle, verify that the ray stays in the dial plane and strikes the intersection of the normal and interface.',
    'Angle Protractor':'Align the entry point with the protractor center, read angles on both sides with the normal at 0°, and compare the sines of the two angles.'
  },
  doubleSlit: {
    'Double Slit & Adjuster':'Identify the two narrow transmitting slits in the cassette; turning the micrometer changes the center-to-center slit separation d that controls fringe spacing.',
    'Interference Fringe Screen':'Measure from the center of the 1st bright fringe to the center of the 6th bright fringe, then divide that span by 5 to find the adjacent fringe spacing.',
    'Collimated Light Source':'Check optical alignment along the collimator barrel and exit lens so one uniform beam illuminates both slits, then compare fringe spacing before and after changing wavelength.'
  },
  oilFilm: {
    'Dropper & Capillary Tip':'Inspect the meniscus and capillary nozzle; count the drops in a known solution volume, then apply the concentration to convert one drop into pure oleic acid volume.',
    'Oil Film & Grid Tray':'Count grid squares inside the film boundary from above, combining partial edge squares by area, and divide pure oleic acid volume by area once the film has fully spread.'
  },
  boyle: {
    'Piston & Seal Ring':'Locate the seal ring seated against the cylinder wall; keep the gas sealed and move the piston slowly so the gas remains isothermal before reading pressure.',
    'Gas Volume Scale':'Read the scale straight-on at the gas-facing piston face; if tube dead volume is enabled in practical mode, add that dead volume to the cylinder scale reading.',
    'Pressure Gauge':'Read the absolute gas pressure and multiply by the corresponding total gas volume, comparing this pV product across trials at constant temperature.'
  },
  diffraction: {
    'Single Slit & Adjuster':'Observe the clear gap between the two slit jaws; narrow the slit width and watch how the two borders of the central bright fringe spread apart on the screen.',
    'Diffraction Fringe Screen':'Locate the first dark minimum on each side of the central maximum and take the difference between their positions to obtain the full central maximum width.',
    'Collimated Light Source':'Align the collimator barrel with the single slit; keep slit width and screen distance fixed while varying wavelength, and compare how far the first minimum shifts from center.'
  },
  travelingWave: {
    'Drive Flywheel':'The flywheel and crank pin illustrate the driving mechanism. To time the period, watch the leftmost tracer bead: one full oscillation completes when it returns to the same position moving in the same direction.',
    'Oscillating Rod & Tracer Bead':'Follow the tracer bead on a single rod as it moves purely up and down, then track a wave crest to compare the direction of wave propagation with particle motion.',
    'End Damping Sleeve':'Locate the damping sleeve at the far end of the wave machine; this absorber represents an idealized one-way traveling wave model with no end reflection.'
  },
  totalReflection: {
    'Semicircular Glass Block':'Sight along a radius toward the center: rays entering the curved face strike nearly normally, so total internal reflection is judged by the angle to the normal at the flat face.',
    'Incident Light Source':'Aim the exit aperture so the beam always passes through the center of the semicircular block, then gradually increase the angle of incidence at the flat boundary.',
    'Angle Protractor':'Measure angles from the normal at the flat interface; the angle of incidence at which the refracted ray just grazes the boundary is the critical angle.'
  },
  photoelectric: {
    'Photocathode & Anode':'Identify the illuminated photocathode and the opposing collector anode; electrons ejected from the cathode must reach the anode to produce external photocurrent.',
    'Monochromatic Light Source':'Keep photon flux constant while sweeping light frequency across the metal\'s threshold frequency, comparing emission onset and maximum photoelectron kinetic energy.',
    'Photocurrent Ammeter':'Above threshold, hold frequency fixed and raise photon flux; read saturation photocurrent to compare the rate of collected electrons per second.'
  },
  isochoric: {
    'Sealed Gas Chamber':'Inspect the lid gasket around the rim; keep both vessel volume and trapped gas amount constant throughout the heating series.',
    'Thermometer':'Read the Celsius temperature at the top of the liquid column along the capillary, add 273.15 to convert to Kelvin, and compare with absolute pressure.',
    'Pressure Gauge':'Record simultaneous thermometer and pressure gauge readings to verify that absolute pressure divided by thermodynamic temperature remains constant at fixed volume.'
  },
  decay: {
    'Sealed Radioactive Source':'Locate the sealed specimen inside its holder; change the initial parent count and compare the fraction remaining after the same elapsed half-life.',
    'Geiger Tube Window':'Inspect the thin mica window behind the protective grid facing the source; because it intercepts only radiation entering the window, estimating activity from counts requires detector efficiency.',
    'Remaining Nuclei Display':'Compare the proportion of lit indicators on the matrix with the simulated remaining fraction; the panel visualizes the ensemble statistical expectation.'
  }
};

return {inspectionNotes};
})();
