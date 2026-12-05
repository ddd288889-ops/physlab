modules["lectern.js"]=(()=>{
// The projector uses the live bench nodes so the scene, camera, inputs and clock stay together.
function mountLectern(grid, button, name, getProgress) {
  const simulator = grid.querySelector('#simulator');
  const label = button.querySelector('span'), chartButton = grid.querySelector('#lecternChartBtn');
  const dock = grid.querySelector('#lecternDock');
  const actions = dock.querySelector('.lectern-actions');
  const capture = grid.querySelector('#captureBtn'), recordRow = capture.parentNode;
  const progress = dock.querySelector('#lecternProgressBtn'), progressPanel = dock.querySelector('#lecternProgressPanel');
  const reading = grid.querySelector('#pocketReading'), stage = grid.querySelector('#stage');
  const transport = simulator.querySelector('.transport');
  const inquiry = document.getElementById('classroomInquiryHost');
  const studyRow = inquiry.nextElementSibling;
  const parameterBody = grid.querySelector('#parameterBody');
  let chartShown = false;

  const page = grid.closest('#benchPage');
  const shortcuts = page.querySelector('.bench-shortcuts');
  const recordLink = document.createElement('a');
  recordLink.href = '#captureBtn';
  recordLink.textContent = 'Record Data';
  shortcuts.append(recordLink);

  const title = document.getElementById('experimentName');
  const practicalJump = document.getElementById('practicalJump');
  const panels = ['circuitWorkshop','fringeEyepiece','practicalPanel'].map(id => document.getElementById(id));
  const workshopButton = document.createElement('button');
  workshopButton.id = 'lecternPractical';
  workshopButton.type = 'button';
  workshopButton.hidden = true;
  workshopButton.setAttribute('aria-haspopup','dialog');
  workshopButton.setAttribute('aria-controls','lecternWorkshop');
  dock.insertBefore(workshopButton, actions);

  const workshop = document.createElement('dialog');
  workshop.id = 'lecternWorkshop';
  workshop.setAttribute('aria-labelledby','lecternWorkshopTitle');
  workshop.innerHTML = '<header><h2 id="lecternWorkshopTitle"></h2><button type="button" autofocus>Back to Presenter View</button></header><div class="lectern-workshop-body"></div>';
  grid.append(workshop);
  const workshopBody = workshop.querySelector('.lectern-workshop-body');
  let activePanel = null, place = null;

  function restoreWorkshop() {
    if (!activePanel) return;
    place.replaceWith(activePanel);
    activePanel = null;
    place = null;
  }
  function closeWorkshop() {
    if (workshop.open) workshop.close();
    restoreWorkshop();
  }
  function syncWorkshop() {
    const panel = panels.find(item => item && !item.hidden);
    if (activePanel && (activePanel !== panel || name.textContent !== title.textContent)) closeWorkshop();
    name.textContent = title.textContent;
    workshopButton.hidden = !open || practicalJump.hidden || !panel;
    dock.classList.toggle('has-practical', !workshopButton.hidden);
    if (workshopButton.hidden) return;
    const description = panel.id === 'circuitWorkshop' ? 'Circuit Wiring Practice'
      : panel.id === 'fringeEyepiece' ? 'Micrometer Eyepiece Practice'
      : panel.querySelector('[data-tape-action]') ? 'Ticker-Tape Practice' : 'Hands-On Practice';
    workshopButton.textContent = description;
  }
  const workshopChanges = new MutationObserver(syncWorkshop);
  workshopButton.addEventListener('click', () => {
    const panel = panels.find(item => item && !item.hidden);
    if (!panel || activePanel) return;
    activePanel = panel;
    place = document.createComment('lectern workshop placeholder');
    panel.before(place);
    workshopBody.append(panel);
    workshop.querySelector('h2').textContent = workshopButton.textContent;
    const details = panel.matches('details') ? panel : panel.querySelector(':scope > details');
    if (details) details.open = true;
    modules["lab-dialog.js"].openLabDialog(workshop);
    workshopBody.scrollTop = 0;
  });
  workshop.querySelector('header button').addEventListener('click', closeWorkshop);
  workshop.addEventListener('close', () => {
    if (workshop.open) return;
    restoreWorkshop();
    if (open && !workshopButton.hidden) workshopButton.focus({preventScroll:true});
  });

  function refreshProgress() {
    if (!open) return;
    const {required, states, count, title} = getProgress();
    progress.textContent = 'Core Labs ' + count + '/' + required.size;
    if (progressPanel.hidden) return;
    const remaining = required.size - count;
    dock.querySelector('h3').textContent = remaining ? remaining + (remaining === 1 ? ' core lab remaining' : ' core labs remaining') : 'All core labs completed';
    const list = dock.querySelector('ul');
    list.hidden = remaining === 0;
    const rows = document.createDocumentFragment();
    for (const id of required) {
      const state = states[id] || {};
      if (state.measurement && state.check) continue;
      const row = document.createElement('li'), detail = document.createElement('small');
      row.dataset.experiment = id;
      row.append(document.createTextNode(title(id)));
      detail.textContent = [!state.measurement && 'valid measurement', !state.check && 'concept check'].filter(Boolean).join(' & ') + ' remaining';
      row.append(detail); rows.append(row);
    }
    list.textContent = ''; list.append(rows);
  }

  function showProgress(show) {
    progressPanel.hidden = !show;
    progress.setAttribute('aria-expanded', String(show));
    if (show) refreshProgress();
  }
  progress.addEventListener('click', () => showProgress(progressPanel.hidden));
  grid.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !progressPanel.hidden) {
      event.stopPropagation(); event.preventDefault(); showProgress(false); progress.focus();
    }
  });

  function setChart(show) {
    chartShown = show;
    grid.classList.toggle('with-lectern-chart', show);
    chartButton.setAttribute('aria-expanded', String(show));
    chartButton.textContent = show ? 'Hide Graph' : 'Show Graph';
  }
  let open = false, ownedFullscreen = false, scrollX = 0, scrollY = 0;

  function setOpen(next) {
    open = next;
    setChart(false);
    showProgress(false);
    dock.hidden = !next;
    if (next) {
      workshopChanges.observe(title, {childList:true, subtree:true, characterData:true});
      for (const node of [practicalJump, ...panels]) {
        if (node) workshopChanges.observe(node, {attributes:true, attributeFilter:['hidden']});
      }
    } else {
      workshopChanges.disconnect();
      closeWorkshop();
      workshopButton.hidden = true;
    }
    if (next) {
      parameterBody.prepend(inquiry);
      actions.insertBefore(capture, progress);
      dock.insertBefore(grid.querySelector('#benchBackup'),actions);
      stage.append(reading); refreshProgress();
    } else {
      studyRow.before(inquiry);
      recordRow.insertBefore(capture, recordRow.firstChild);
      recordRow.querySelector('#manualBtn').after(grid.querySelector('#benchBackup'));
      simulator.insertBefore(reading, transport);
    }
    chartButton.hidden = !next;
    const funBtn = grid.querySelector('#lecternFunBtn');
    if (funBtn) funBtn.hidden = !next;
    document.body.classList.toggle('lectern-open', next);
    simulator.classList.toggle('immersive', next);
    button.setAttribute('aria-pressed', String(next));
    label.textContent = next ? 'Exit Presenter' : 'Presenter Mode';
    button.title = next ? 'Exit Presenter Mode (F or Esc)' : 'Enter Presenter Mode (F)';
    button.setAttribute('aria-label', button.title);
    name.hidden = !next;
    if (next) {
      const nextName = document.getElementById('experimentName').textContent;
      if (name.textContent !== nextName) {
        parameterBody.scrollTop = 0;
        grid.querySelector('#metrics').scrollTop = 0;
      }
      syncWorkshop();
    }
    grid.dispatchEvent(new Event('lecternchange'));
  }

  function close(returnFocus = true) {
    if (!open) return;
    setOpen(false);
    if (document.fullscreenElement === grid) document.exitFullscreen().catch(() => {});
    window.scrollTo(scrollX, scrollY);
    if (returnFocus) button.focus({preventScroll:true});
  }

  function toggle() {
    if (open) { close(); return; }
    scrollX = window.scrollX;
    scrollY = window.scrollY;
    setOpen(true);
    button.focus({preventScroll:true});
    // Some school file viewers and mobile browsers only allow the viewport-sized layout.
    if (!document.fullscreenElement && document.fullscreenEnabled && grid.requestFullscreen) {
      grid.requestFullscreen().then(() => {
        if (!open && document.fullscreenElement === grid) document.exitFullscreen().catch(() => {});
      }).catch(() => {});
    }
  }

  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement === grid) ownedFullscreen = true;
    else if (ownedFullscreen) { ownedFullscreen = false; close(); }
  });
  chartButton.addEventListener('click', () => {
    if (!open) return;
    setChart(!chartShown);
    grid.dispatchEvent(new Event('lecternchange'));
  });
  button.addEventListener('click', toggle);
  return {close, refreshProgress, get active() {return open;}, get hidesChart() {return open && !chartShown;}};
}

return {mountLectern};
})();
