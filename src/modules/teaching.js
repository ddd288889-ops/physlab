modules["teaching.js"]=(()=>{
const {measurementLabel}=modules["record-store.js"];
const {inquiryDraft, restoreComparison}=modules["inquiry-draft.js"];
// Each check tests one decision a student makes at the bench.
const cards = {
  spring:['Spring-mass oscillator, equilibrium marker, timer','Mark the equilibrium position and release from maximum displacement on one side.','Measure a full period between two successive crossings of the same position moving in the same direction.','How long does the oscillator take to travel from one endpoint to the other for the first time?','Half a period','One full period','The two endpoints are π out of phase. Counting the first end-to-end trip as a full period halves the measured period.'],
  friction:['Horizontal track, wooden block, horizontal pulling apparatus','Gradually increase the pulling force from rest, then observe the sliding phase.','Record the force interval where motion just begins, noting the adjustment step size.','While the block remains at rest, is static friction always equal to μₛN?','Only at the threshold of motion','Always at its maximum value','At rest, static friction adjusts to balance the applied pull. Using the breakaway peak for steady sliding overestimates kinetic friction.'],
  lamp:['Low-voltage incandescent lamp, variable DC supply, voltmeter, ammeter','Increase voltage stepwise from zero, waiting for the filament temperature to stabilize before each reading.','Resistance at an operating point is U/I; convert values consistently to the axis units.','Why does the I–V curve bend as the filament heats up?','Resistance changes with temperature','The ammeter changes units automatically','Heating increases the filament resistance. Reading before thermal equilibrium causes measurements to drift.'],
  diffraction:['Monochromatic light source, adjustable single slit, viewing screen','Fix the slit-to-screen distance and wavelength first, then narrow the slit width stepwise.','Find the full width from the distance between the two first-order dark fringes flanking the central maximum.','What do you obtain if you measure only from the center to one first-order dark fringe?','Half-width of the central maximum','Full width of the central maximum','Omitting the opposite side halves the central maximum width. Both dark-fringe localization and distance readings add error.'],
  travelingWave:['Wave apparatus, fixed marker point, timer','Track the oscillation of a fixed marker first, then compare how crest positions shift.','Distance between adjacent in-phase crests is one wavelength; time for one full oscillation at one point is one period.','As wave crests travel to the right, how does a marker on the string move?','Oscillates up and down near its horizontal position','Travels continuously to the right with the crest','Particle oscillation and waveform propagation are distinct processes. Mistaking crest-to-trough spacing for a wavelength underestimates λ by half.'],
  totalReflection:['Semicircular glass block, narrow light beam, protractor scale','Direct light from glass into air, gradually increase the angle of incidence, and watch the refracted ray.','Bracket the critical angle between the last angle showing transmission and the first showing total internal reflection.','Measured from the normal, when does total internal reflection occur?','From denser to rarer medium above the critical angle','Whenever light travels from air into glass','The critical angle satisfies sin C = n₂/n₁. Larger angular steps widen the uncertainty interval.'],
  photoelectric:['Variable-frequency light source, phototube, voltage and current meters','Fix the metal, sweep frequency first to find the threshold, then vary incident intensity independently.','Take the magnitude of the stopping potential so eU corresponds to the maximum initial kinetic energy.','Below the threshold frequency, what happens if you increase light intensity?','Still no single-photon photoemission','Photocurrent is guaranteed to appear','Each photon energy hν must reach the work function; raising photon flux alone does not increase individual photon energy.'],
  isochoric:['Sealed rigid vessel, thermometer, absolute pressure gauge','Fix gas amount and volume; wait for uniform temperature inside the vessel before each reading.','Convert temperature to kelvin, use absolute pressure, and record to the instrument display or scale resolution.','When plotting p versus T to test proportionality, which temperature scale should T use?','Kelvin','Celsius','p/T is constant under ideal isochoric conditions. Substituting Celsius directly introduces a systematic offset.'],
  decay:['Particle counter, clock, repeatable comparison samples','Record the initial count of parent nuclei, then time successive halvings of the expected count.','Compare intervals between consecutive halvings; finite real counts exhibit statistical fluctuations.','After two half-lives, what is the expected number of undecayed parent nuclei?','One quarter of the initial count','Zero','Each halving applies to the remaining parent nuclei. Smaller samples show larger relative statistical fluctuations.'],
  instantVelocity:['50 Hz ticker timer, paper tape, millimeter ruler','Turn on the timer before releasing the cart, and select interior counting marks.','Count time intervals first, then read positions on both sides, estimating one digit on the ruler.','If four dots lie between two adjacent counting marks, what is the time interval?','0.10 s','0.08 s','There are five raw intervals of 0.02 s each. Miscounting by one interval overestimates the speed.'],
  newton:['Cart, driving force source, ticker timer, paper tape','Disconnect the pull, gently push the cart while adjusting tilt until dot spacing is uniform, then reconnect the pull.','Divide the difference of two midpoint velocities by elapsed time, keeping significant figures consistent with spacing.','While leveling the track, which tape pattern confirms that friction is balanced?','Equal spacing between equal-time dots','Gradually increasing dot spacing','Equal dot spacing indicates constant velocity. Residual drag lowers the measured acceleration.'],
  mechanicalEnergy:['Falling weight, vertical paper tape, millimeter ruler','Start the timer before releasing the weight, and compare two interior counting marks.','Compute each speed from adjacent dot spans, and gravitational potential loss from the height difference.','When paper-tape drag is present, which quantity is typically larger?','Decrease in gravitational potential energy','Increase in kinetic energy','Drag does negative work, converting part of the gravitational potential energy into thermal energy. Substituting free-fall formulas hides this loss.'],
  analogOhm:['Analog ohmmeter, shorting test leads, unknown resistor','Select the multiplier range, short the leads to zero the meter, then connect the unpowered resistor.','Read the nonlinear Ω scale (∞ on left, 0 on right) and multiply the scale value by the multiplier.','After switching to the ×10 range, what must you do before connecting the resistor?','Short the leads and re-zero','Simply multiply the previous reading by 10','Changing ranges alters the internal circuit. Zeroing calibrates the 0 Ω end, though an aging battery still biases nonzero readings high.'],
  multimeter:['Digital multimeter, test leads, DC supply, load','Choose the jack and range first, wire according to the measurement task, and power off before measuring an isolated resistor.','Read to the last displayed digit. OL signals an open circuit or overrange and must be interpreted with the wiring.','What can happen if you connect the current terminals in parallel across a live power supply?','The fuse blows from overcurrent','It displays the supply voltage','The current input has very low internal resistance. Power off, disconnect the leads, and check the fuse before continuing.'],
  oilFilm:['Dropper, graduated cylinder, dilute oleic acid solution, gridded water tray','Calibrate the drop count first, place a drop on water, wait for the alcohol to evaporate and the outline to settle, then count squares.','Drop count is exact; read the cylinder to its scale division and estimate fractional boundary squares.','What happens if you divide the total volume of one solution drop directly by the film area?','Molecular diameter is overestimated','Molecular diameter is underestimated','In V/S, V must be the volume of pure oleic acid alone. Boundary tracing also affects the measured area.'],
  boyle:['Graduated syringe, absolute pressure gauge','Seal a fixed sample of gas, move the plunger slowly, and wait for temperature to equalize before reading.','Read the plunger mark and add the dead volume of tubing and fittings to get total gas volume.','When plotting p versus 1/V, which volume should V represent?','Syringe reading plus dead volume','Syringe scale reading alone','The gas law applies to the entire trapped gas volume; omitting dead volume curves the p vs. 1/V plot.'],
  pendulum:['String, pendulum bob, meter stick, stopwatch','Measure from pivot to bob center, release at a small angle, and time multiple consecutive full oscillations.','Divide total elapsed time by the number of full cycles, then compute g from T².','How does using only the string length as the pendulum length affect the calculated g?','Too small','Too large','Since g = 4π²L/T², omitting the bob radius makes L too small. Timing multiple cycles reduces relative reaction-time error.'],
  emf:['Voltmeter, ammeter, variable load resistor','Start from a larger load resistance and record paired U and I values at each load setting.','Read both meters to their range resolution; fit multiple points and take the magnitude of the slope.','On a terminal voltage U vs. current I graph, what does the vertical intercept represent?','Electromotive force (EMF)','Internal resistance of the source','From U = E − Ir, meter internal resistances also influence the measured terminal voltage or current.'],
  lengthTools:['Millimeter ruler, 10-division vernier caliper, micrometer screw gauge','Check the zero reading first, then bring the measuring faces gently into contact with the workpiece.','A 10-division vernier reads to 0.1 mm; a 0.01 mm micrometer allows estimating one additional digit.','On a 10-division vernier caliper with main scale at 8 mm and the 7th mark aligned, how should you record it?','8.7 mm','8.70 mm','A 10-division vernier is read directly to 0.1 mm from the aligned mark. An extra trailing zero implies higher precision than the tool has.'],
  resistivity:['Micrometer screw gauge, ruler, voltmeter-ammeter circuit','Average wire diameter at several spots, measure the active length between contacts, and energize briefly.','Convert all values to SI units first; compute circular cross-sectional area as πd²/4.','If wire diameter is measured too large for the same R and L, how does the calculated resistivity change?','Too large','Too small','Since ρ = Rπd²/(4L), diameter error is squared; Joule heating during measurement also alters resistance.'],
  doubleSlit:['Monochromatic light, double slit, micrometer eyepiece, screen','Locate sharp fringes first, then align the same crosshair with the centers of two bright fringes.','Measure across multiple fringes; subtract the two positions and divide by the number of intervals.','How many fringe intervals lie between the 1st bright fringe and the 6th bright fringe?','5 intervals','6 intervals','Dividing by one extra interval underestimates both the fringe spacing and the calculated wavelength.'],
  refraction:['Glass block, angle disc or protractor','Mark the interface and normal first, then record incident and refracted angles for the same ray.','Measure angles from the normal, take their sines separately, and then form the ratio.','For light entering glass from air, how should the refractive index be calculated?','sin i / sin r','i / r','The ratio of angles generally differs from the ratio of sines. A tilted normal systematically biases both angles.'],
  hooke:['Spring with pointer, slotted masses, vertical ruler','Read the unloaded natural length first, load masses stepwise, and read the same pointer once stationary.','Extension equals loaded length minus natural length; convert to meters before computing k.','With extension on the horizontal axis and force on the vertical axis, what is the slope?','Spring constant k','Natural length','F = kΔL. Beyond the elastic limit, natural length may shift permanently after unloading.'],
  forceAddition:['Two spring scales, rubber band, drawing board','Mark a knot point on the board, pull the knot back to that point in both trials, and mark force directions.','Draw vectors to one scale; read each pointer straight-on to avoid parallax.','Why must the knot be pulled back to the exact same position in both trials?','To keep the rubber band stretch and direction identical','To make both component forces equal','Identical knot position ensures equivalent net force. Direction marks placed too close together amplify angular drawing error.'],
  projectile:['Horizontal launch chute, grid board, plumb line','Level the exit lip, release from rest at the same spot each time, and plot points along the trajectory.','Use the ball center coordinates and identical length units on both axes.','What happens if you release the ball from a different height each trial?','The plotted points do not lie on a single trajectory','It only shifts the horizontal starting coordinate','Different launch speeds yield different horizontal displacements per interval, so those points cannot reconstruct one projectile path.'],
  centripetal:['Centripetal force apparatus, tachometer, ruler','Hold two variables fixed and vary only one of mass, radius, or angular speed per round.','Measure radius from rotation axis to ball center, and convert rpm to rad/s.','With radius and mass fixed, doubling angular speed multiplies the centripetal force by what factor?','4×','2×','F = mω²r. Substituting rotation speed directly for angular speed omits unit conversion.'],
  capacitor:['Capacitor, series resistor, DC supply, changeover switch','Choose a positive current direction first, then switch between charging and discharging to observe transient and steady states.','τ = RC: use Ω and F, or kΩ and mF, to obtain seconds directly.','Under the same reference direction, how do charging and discharging currents compare in direction?','Opposite','Same','Capacitor voltage cannot jump instantaneously with finite current. Reversing the reference direction flips the sign of the reading.'],
  momentum:['Two carts, horizontal track, velocity sensors or position scale','Choose a positive direction and determine both cart velocities before and after collision.','Multiply each mass by its signed velocity using consistent kg·m/s units.','If a cart rebounds backward after collision, how should its velocity be substituted?','As a negative value (opposite direction)','Always as a positive value','Momentum is a vector. Track tilt or external impulses during collision affect the total momentum comparison.'],
  induction:['Coil, bar magnet, center-zero galvanometer','Determine coil winding sense and meter deflection direction first, then move the magnet toward or away from the coil.','Keep a fixed viewing direction and record both deflection polarity and motion conditions.','When the magnet rests motionless inside the coil with steady magnetic flux, is there a sustained induced current?','No','Yes','Induced current requires a closed loop and changing magnetic flux; nonzero static flux alone is insufficient.'],
  transformer:['AC power supply, primary and secondary coils, AC voltmeters','Select the taps, record turn counts first, then compare both terminal voltages under the same load condition.','Use matching voltage readings (RMS) on both sides with turns ratio and voltage ratio in the same order.','If steady DC is applied to the primary coil, what happens at the secondary once steady?','No sustained induced voltage','Maintains the same voltage ratio','Steady DC produces no changing flux; flux leakage and coil resistance also cause real ratios to deviate from the ideal turns ratio.'],
  sensor:['Photoresistor (LDR), voltage divider circuit, threshold controller','Fix the threshold, sweep illuminance across it, and observe the actuator state.','Distinguish input illuminance, comparator voltage, and switch output; approach the threshold repeatedly.','When ambient light fluctuates, where is repeated switching most likely to happen?','Near the threshold','Far from the threshold','Small fluctuations near the threshold easily cross the switching point. Keep sensor position constant during comparisons.']
};

function renderExamSkills(root, kind, exp, passed, readBench) {
  renderInquiry(root, kind, exp, readBench);
  const card = cards[kind];
  root.open = false;
  root.hidden = !card;
  root.replaceChildren();
  if (!card) return;
  const [tools, order, reading, prompt, right, wrong, reason] = card;
  const summary = document.createElement('summary');
  summary.textContent = 'Key Concepts & Pitfalls';
  const facts = document.createElement('dl');
  for (const [label, value] of [['Principle',exp.guide.formula],['Apparatus',tools],['Procedure',order],['Reading Rules',reading]]) {
    const term = document.createElement('dt'), description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    facts.append(term, description);
  }
  const question = document.createElement('p'), answers = document.createElement('div'), feedback = document.createElement('p');
  question.textContent = prompt;
  answers.className = 'exam-choices';
  feedback.setAttribute('role','status');
  const choices = kind.length % 2 ? [right, wrong] : [wrong, right];
  for (const choice of choices) {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = choice;
    button.setAttribute('aria-pressed','false');
    button.onclick = () => {
      for (const node of answers.children) node.setAttribute('aria-pressed',String(node===button));
      if(choice===right)passed?.();
      feedback.textContent = (choice === right ? 'Correct. ' : 'Think again. ') + reason;
    };
    answers.append(button);
  }
  root.append(summary,facts,question,answers,feedback);
}

// Each plan names the independent variable, the instrument readings and the three teacher prompts.
const inquiryPlans = {
  pendulum: ['length', ['period'], 'If pendulum length doubles from 0.5 m to 1.0 m, does the period double?', 'Set initial angle to 5° and keep gravity unchanged; test the two lengths. You may time ten full swings and divide by ten.', 'Compare the two periods: check the ratio of periods against the square root of the length ratio.'],
  projectile: ['time', ['x','y'], 'After leaving the horizontal lip, do horizontal and vertical displacements grow by the same law?', 'Keep launch height, initial speed, and gravity fixed. Play and pause twice before impact to record two nonzero times.', 'In the table, y is height above ground. Compute x/t and 2(h − y)/t² for A and B, and compare them with initial speed and g.'],
  spring: ['mass', ['period'], 'With a heavier oscillating mass, does one round trip take more time or less time?', 'Keep spring constant and initial amplitude fixed; compare the periods for 0.5 kg and 1.0 kg.', 'Square both periods. How does the ratio of squared periods relate to the mass ratio?'],
  instantVelocity: ['time', ['speed','position'], 'On a uniformly accelerating ticker tape, how does the displacement over equal time change near later dots?', 'Keep initial velocity and positive acceleration fixed. Start the timer before release, sample an earlier and a later point, and cross-check two interior dots on the tape.', 'Compute acceleration from the velocity and time differences, and verify midpoint speed using spans on either side.'],
  hooke: ['mass', ['extension','force'], 'If you double the hanging mass on the same spring, what happens to the extension?', 'Keep natural length and stiffness fixed; hang 50 g and 100 g, reading the pointer position and subtracting natural length.', 'Divide each force by its extension. Convert centimeters to meters first, then compare the resulting stiffness k.'],
  forceAddition: ['angle', ['resultant','horizontal'], 'With both spring-scale magnitudes unchanged, does widening the angle between them increase the resultant?', 'Keep both component forces fixed; set the angle to 60°, then 120°. Observe force directions and record.', 'Compare the two resultants and horizontal components, explaining the difference from the component directions.'],
  newton: ['force', ['acceleration'], 'With cart mass fixed, does doubling the pulling force also double the acceleration?', 'In the tape procedure, disconnect the pull, gently push, and balance drag first; then reconnect the pull. Keep tilt and mass fixed and apply 0.50 N and 1.00 N.', 'Compare the ratio of acceleration to pulling force in both trials. If the unpulled tape still accelerates, residual force affects the ratio.'],
  mechanicalEnergy: ['time', ['height','kinetic','potential','energy'], 'As a weight falls, does all lost gravitational potential energy become kinetic energy?', 'Choose a drag ratio in the tape bench, start the timer before release, and keep drag and mass fixed while sampling two times during the fall.', 'Compare potential loss and kinetic gain between A and B to explain whether mechanical energy is dissipated.'],
  centripetal: ['omega', ['force','speed'], 'In uniform circular motion, if angular speed doubles, by what factor does the force reading change?', 'Keep radius and ball mass fixed; set angular speed to 2 rad/s, then 4 rad/s.', 'Compare the ratios of linear speed and centripetal force, using F = mω²r to explain the difference.'],
  momentum: ['time', ['p1','p2','total'], 'When one cart strikes another into motion, which momentum stays constant?', 'Keep both cart masses and initial velocity unchanged. Record A before collision, then play past impact to record B.', 'Keep the signs of both cart momenta, sum them at A and B, and describe how momentum transfers between carts.'],
  lengthTools: ['tool', ['reading','resolution'], 'Does switching to a finer measuring tool on the same workpiece yield more meaningful digits?', 'Keep workpiece width at 8.74 mm; measure first with the vernier caliper, then with the micrometer screw gauge.', 'Compare both readings against each tool\'s resolution and identify which scale provides the last digit.'],
  friction: ['pull', ['friction','threshold','acceleration'], 'Once the pulling force exceeds the breakaway threshold, does friction keep growing with the pull?', 'Keep block mass and static friction coefficient fixed. Record once below maximum static friction, then raise the pull above threshold.', 'Compare friction and acceleration in both trials to explain when the block begins to accelerate.'],
  capacitor: ['resistor', ['tau'], 'When series resistance doubles, how does the time required to reach the same charge fraction change?', 'Keep capacitance and switch mode fixed; compare 0.5 kΩ and 1.0 kΩ, or read the time to reach ~63% of final voltage on the curve.', 'Compare the ratio of time constants with the resistance ratio and explain which curve rises more slowly.'],
  resistivity: ['length', ['resistance','voltage','rho'], 'When contact spacing doubles on the same wire, do both resistance and resistivity double?', 'Keep wire diameter and test current fixed; change contact spacing from 0.4 m to 0.8 m and record voltage and resistance.', 'Compare R/L and resistivity, using the two voltage readings to explain why contact spacing changes resistance.'],
  multimeter: ['supply', ['voltage'], 'Keeping the voltmeter in parallel, how does the DC voltage reading respond when supply voltage rises?', 'Select DC voltage mode, VΩ jack, parallel wiring, external power ON, and the high range. Keep wiring and load fixed while testing two supply voltages.', 'Compare both meter readings with the supply settings and note which test point each lead touches.'],
  emf: ['load', ['voltage','current'], 'When external load resistance increases, do terminal voltage and loop current increase together?', 'Keep EMF and internal resistance fixed; change load resistance from 5 Ω to 10 Ω while recording both meters.', 'Calculate −ΔU/ΔI from the two pairs and compare the result with the set internal resistance.'],
  induction: ['pole', ['current','emf'], 'Keeping the magnet motion identical, how does flipping the facing pole change the initial needle deflection?', 'Fix magnet speed and approach direction, and reset to the start after stopping. Record once for each pole from the same starting point.', 'Preserve the signs of current and EMF to connect flux-change direction with galvanometer deflection.'],
  transformer: ['secondary', ['voltage','ratio'], 'If secondary turns double, by what factor does the AC voltmeter reading change?', 'Keep primary turns and input voltage fixed; compare 200 and 400 secondary turns.', 'Divide each secondary voltage by the input voltage and check whether it matches the secondary-to-primary turns ratio.'],
  sensor: ['light', ['signal','reference','current'], 'As illuminance crosses the turn-on threshold, does lamp current change smoothly or jump?', 'Keep threshold at 300 lx and supply voltage fixed; test 200 lx and 400 lx.', 'Compare sensor voltage against the reference threshold and use lamp current to identify which trial triggers the relay.'],
  lamp: ['voltage', ['current','resistance'], 'When terminal voltage across an incandescent lamp doubles, does the current also double?', 'Keep rated current and cold-to-hot resistance ratio fixed; compare steady operating points at 1.2 V and 2.4 V.', 'Divide each voltage by its current and use the change in filament resistance to explain the current ratio.'],
  refraction: ['angle', ['refracted','ratio'], 'For light entering the same glass from air, does doubling the angle of incidence double the angle of refraction?', 'Keep glass refractive index fixed; measure from the normal and compare 30° and 60° incidence.', 'Compare the ratio of refracted angles with the ratio of sines, noting which quantity depends only on the two media.'],
  doubleSlit: ['gap', ['spacing','span'], 'When slit separation increases, do the bright fringes on the screen pack closer together or spread wider?', 'Keep wavelength and screen distance fixed; test slit separations of 0.16 mm and 0.32 mm and measure a 5-fringe span.', 'Divide each span by 5 and compare the product of fringe spacing and slit separation.'],
  oilFilm: ['count', ['volume','area','diameter'], 'If you only double the number of drops, how do film area and estimated molecular diameter change?', 'Keep solution concentration and dropper calibration identical; compare one drop and two drops after full spreading.', 'Compare the ratios of pure oleic acid volume and film area to explain whether V/S thickness changes.'],
  boyle: ['volume', ['pressure','product'], 'When the syringe volume reading is halved, does the absolute pressure necessarily double?', 'Set a tubing dead volume in the bench, keep gas amount and temperature fixed, and compare steady positions at 600 mL and 300 mL.', 'Add dead volume to each syringe reading before multiplying by pressure, and use both trials to explain the pressure ratio.'],
  diffraction: ['slit', ['width','minimum'], 'When a single slit becomes narrower, does the central bright fringe also become narrower?', 'Keep wavelength and screen distance fixed; compare slit widths of 0.20 mm and 0.10 mm and locate the first dark fringes.', 'Compare both first-minimum positions and the full central-fringe width to describe the effect of halving slit width.'],
  travelingWave: ['amp', ['velocity','period'], 'Does increasing amplitude alone change the propagation speed or period of a transverse wave?', 'Keep frequency and wavelength fixed; set amplitude to 3 cm and 6 cm while tracking the same crest and marker.', 'Compare wave speed and period across both trials to judge whether amplitude alone controls propagation speed.'],
  totalReflection: ['angle', ['critical','transmittance'], 'As you increase the incident angle in glass, under what condition does the transmitted beam vanish?', 'Keep glass refractive index at 1.50. Measure from the normal and compare transmitted light at 40° and 45°.', 'Compare both angles against the critical angle and specify the angular range where refraction disappears.'],
  photoelectric: ['flux', ['current','stopping'], 'Above the threshold frequency, does doubling the photon flux change the stopping potential?', 'Choose a metal and an above-threshold frequency, keep both fixed, and compare two nonzero photon fluxes.', 'Compare saturation current and stopping potential to explain what controls photoelectron rate versus maximum kinetic energy.'],
  isochoric: ['temp', ['kelvin','pressure','ratio'], 'If a sealed gas heats from 20 °C to 40 °C at fixed volume, does its pressure double?', 'Keep rigid vessel volume and gas amount fixed; test 20 °C and 40 °C and read absolute pressure.', 'Divide each pressure by its kelvin temperature and use both ratios to explain the actual pressure change.'],
  decay: ['time', ['remaining','fraction'], 'After two half-lives, how many parent nuclei remain in a sample?', 'Fix half-life at 4 s, record the initial state, then play to roughly 8 s with initial count unchanged.', 'Find the ratio of expected parent nuclei at the two times and compare it with halving twice in succession.'],
  analogOhm: ['external', ['divisions','current'], 'On the same multiplier range, does doubling the unknown resistance halve the pointer deflection?', 'Select ×1, short and zero the leads, then connect the test resistor. Keep battery, zero knob, and range fixed; compare 0.75 kΩ and 1.50 kΩ.', 'Compare meter divisions and circuit current, using internal resistance to explain why the ohm scale is nonlinear.']
};

function classroomElement(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function renderInquiry(examRoot, kind, exp, readBench) {
  const host = examRoot.ownerDocument.getElementById('classroomInquiryHost');
  if (!host) return;
  host.replaceChildren();
  const plan = inquiryPlans[kind];
  if (!plan || typeof readBench !== 'function') return;
  const [key, keys, prompt, procedure, explanation] = plan;
  const variable = key === 'time' ? {label:'Time',unit:'s',digits:2} : exp.params.find(p => p.key === key);
  const measures = keys.map(k => exp.metrics.find(m => m.key === k));
  const panel = classroomElement('details', '', 'classroom-inquiry study-card');
  const summary = classroomElement('summary','Classroom Inquiry');
  summary.append(classroomElement('small','Predict · Compare · Explain'));
  panel.append(summary);
  host.append(panel);

  const names = ['1. Predict','2. Compare A/B','3. Explain'];
  const tabs = classroomElement('div','','inquiry-steps');
  tabs.setAttribute('role','group');
  tabs.setAttribute('aria-label','Inquiry steps');
  const body = classroomElement('div','','inquiry-body');
  const message = classroomElement('p','','inquiry-message');
  message.setAttribute('role','status');
  panel.append(tabs,body,message);
  const draft=inquiryDraft(kind);
  let [a,b]=restoreComparison(draft.get('pair'),exp,keys);
  const prediction = classroomElement('textarea');
  const reasoning = classroomElement('textarea');
  prediction.rows = reasoning.rows = 2;
  prediction.maxLength = reasoning.maxLength = 1000;
  prediction.value=(draft.get('prediction')||'').slice(0,1000);
  reasoning.value=(draft.get('reasoning')||'').slice(0,1000);
  const footer=classroomElement('div','','inquiry-draft-tools');
  const saved=classroomElement('small');
  const clear=action('Clear lab draft',()=>{
    if(!window.confirm('Clear your prediction, explanation, and A/B comparison readings for this lab?'))return;
    prediction.value=reasoning.value='';
    a=b=null;
    for(const field of ['prediction','reasoning','pair'])draft.set(field,null);
    show(0);saved.textContent='';footer.hidden=true;phaseButtons[0].focus();
  });
  footer.append(saved,clear);panel.append(footer);
  footer.hidden=!(prediction.value||reasoning.value||a);
  if(!footer.hidden)saved.textContent='Restored saved draft for this lab';
  function save(field,value){
    const local=draft.set(field,value);
    footer.hidden=!(prediction.value||reasoning.value||a);
    saved.textContent=local?'Draft saved in this browser':'Draft kept for this session only';
  }
  panel.addEventListener('physlab-observation',event=>{
    const note=event.detail;
    if(note?.lab!==kind||typeof note.text!=='string')return;
    const previous=reasoning.value.trimEnd(),text=(previous?previous+'\n':'')+note.text;
    if(text.length>reasoning.maxLength){
      note.status='Draft space is full. Export or shorten your existing explanation first.';return;
    }
    reasoning.value=text;save('reasoning',text);
    note.status=saved.textContent+'. View it under "3. Explain".';
  });
  prediction.addEventListener('input',()=>save('prediction',prediction.value||null));
  reasoning.addEventListener('input',()=>save('reasoning',reasoning.value||null));
  const phaseButtons = names.map((name, i) => {
    const button = classroomElement('button',name);
    button.type='button';
    button.onclick=()=>show(i);
    tabs.append(button);
    return button;
  });
  function action(label, onClick) {
    const button = classroomElement('button',label,'inquiry-action');
    button.type='button';
    button.onclick=onClick;
    return button;
  }
  function field(label, input) {
    const group = classroomElement('label',label,'inquiry-field');
    group.append(input);
    return group;
  }
  function pretty(spec, value, settings) {
    if (spec.choices) return spec.choices[Math.round(value)] ?? '—';
    return value.toFixed(spec.digitsFor?.(settings)??spec.digits??2)+(spec.unit?' '+spec.unit:'');
  }
  function capture(which) {
    const snapshot=readBench();
    if(!snapshot){message.textContent='Bench is not ready yet. Please try recording again shortly.';return;}
    const {params,t,sample,measurement}=snapshot;
    const values=measures.map(m=>m.read?m.read(sample):sample[m.key]);
    const variableValue=key==='time'?(sample.t??t):params[key];
    if(!Number.isFinite(variableValue)||!values.every(Number.isFinite)){
      message.textContent='Readings are not ready. Check the lab conditions before recording.'; return;
    }
    if(kind==='projectile'&&which==='B'&&a?.variableValue<=0){
      message.textContent='Trial A was taken at 0 s. Re-record A at a nonzero time before recording B.';
      return;
    }
    if(kind==='projectile'&&variableValue<=0){
      message.textContent='Step or play to a nonzero time before recording. Displacement cannot be divided by t = 0 s.';
      return;
    }
    if(kind==='analogOhm'&&(sample.needsZero||params.connection!==2)||kind==='multimeter'&&(params.mode!==0||sample.status!=='ok')||kind==='oilFilm'&&params.filmProgress<100||kind==='newton'&&params.calibration===1||kind==='photoelectric'&&sample.current<=0){
      message.textContent=procedure;return;
    }
    if(which==='B'){
      if(!a){message.textContent='Record A first, then change the independent variable to record B.';return;}
      if(a.measurement&&(a.measurement.mode!==measurement.mode||
         (measurement.mode==='instrument'&&a.measurement.seed!==measurement.seed))){
        message.textContent='Restore the measurement mode from A ('+measurementLabel(a.measurement)+'), or re-record A.';return;
      }
      const changed=exp.params.filter(p=>p.key!==key && a.params[p.key]!==params[p.key]);
      if(changed.length){message.textContent='Restore controlled settings: '+changed.map(p=>p.label+' '+pretty(p,a.params[p.key])).join(', ')+'. To change these settings, re-record A.';return;}
      if(Math.abs(variableValue-a.variableValue)<1e-8){message.textContent='A and B have the same '+variable.label+'. '+(key==='time'?'Advance the simulation to a different time first.':'Adjust '+variable.label+' first.');return;}
      if(kind==='induction'&&Math.abs(t-a.t)>.001){message.textContent='Magnet position differs between trials. Reset and record A and B from the same starting point.';return;}
    }
    const conditions=Object.fromEntries(exp.params.map(p=>[p.key,params[p.key]]));
    if(kind==='analogOhm')conditions._zeroed=params._zeroed===true;
    const point={params:conditions,t,values,variableValue,measurement};
    if(which==='A'){a=point;b=null;}else b=point;
    save('pair',JSON.stringify({keys,a,b}));
    show(1,which);
    message.textContent=which==='A'?'A recorded. Change the independent variable as instructed above, then record B.':'B recorded. You can now explain your prediction using both readings.';
  }
  function table() {
    const element=classroomElement('table','','inquiry-table');
    const caption=classroomElement('caption','Bench readings for this comparison');
    if(kind==='projectile'&&a){
      const height=exp.params.find(field=>field.key==='height');
      caption.textContent+=' · Launch height h = '+pretty(height,a.params.height,a.params);
      if([a,b].some(point=>point&&point.variableValue<=0))caption.textContent+=' · Previous record includes 0 s; re-record that trial before comparing.';
    }
    const thead=element.createTHead(), head=thead.insertRow();
    for(const label of ['Quantity','A','B']){
      const cell=classroomElement('th',label);cell.scope='col';head.append(cell);
    }
    const tbody=element.createTBody();
    [[variable,-1],...measures.map((m,i)=>[m,i])].forEach(([spec,index])=>{
      const row=tbody.insertRow(),label=classroomElement('th',spec.label);label.scope='row';row.append(label);
      for(const point of [a,b])row.insertCell().textContent=point?pretty(spec,index<0?point.variableValue:point.values[index],point.params):'—';
    });
    if(a||b){
      const conditionRow=tbody.insertRow(),heading=classroomElement('th','Bench mode');heading.scope='row';conditionRow.append(heading);
      for(const point of [a,b])conditionRow.insertCell().textContent=point?measurementLabel(point.measurement):'—';
    }
    element.prepend(caption);
    return element;
  }
  function show(i, refocus='') {
    phaseButtons.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===i)));
    message.textContent='';body.replaceChildren();
    if(i===0){
      body.append(classroomElement('p',prompt),field('My prediction and reasoning',prediction),
        action('Go to A/B comparison',()=>{show(1);phaseButtons[1].focus();}));
    } else if(i===1){
      const buttons=classroomElement('div','','inquiry-actions');
      const recordA=action(a?'Re-record A':'Record A',()=>capture('A'));
      const recordB=action(b?'Re-record B':'Record B',()=>capture('B'));
      buttons.append(recordA,recordB);
      if(b)buttons.append(action('Explain these readings',()=>{show(2);phaseButtons[2].focus();}));
      body.append(classroomElement('p',procedure),buttons,table());
      if(refocus)(refocus==='A'?recordA:recordB).focus({preventScroll:true});
    } else {
      body.append(classroomElement('p',explanation));
      if(prediction.value.trim())body.append(classroomElement('p','My prediction: '+prediction.value.trim(),'inquiry-recall'));
      if(a||b)body.append(table());
      else body.append(classroomElement('p','Record A and B under "2. Compare A/B" first to support your explanation with data.','inquiry-recall'));
      body.append(field('My explanation and evidence',reasoning));
    }
  }
  show(0);
}

return {renderExamSkills};
})();
