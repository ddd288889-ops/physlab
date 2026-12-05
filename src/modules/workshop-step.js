modules["workshop-step.js"]=(()=>{
// All three instrument panels share one accessible place for the next operation.
// Its state follows the instrument, including a recalled reading or a corrected setup.
const workshopStep = '<p class="workshop-step" role="status" aria-atomic="true"><span></span><strong></strong></p>';

function setWorkshopStep(node, step, count, action) {
  const label = 'Step ' + step + ' of ' + count;
  if (node.firstElementChild.textContent !== label) node.firstElementChild.textContent = label;
  if (node.lastElementChild.textContent !== action) node.lastElementChild.textContent = action;
}

return {workshopStep, setWorkshopStep};
})();
