// /plan's components. plan.js still owns the wizard's state (the destinations, the
// draft, the steps); what it used to paint with innerHTML it now hands to these.
import { mount } from '../shared/mount';
import { Flag } from '../shared/flag';

const XIcon = () => (
  <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
);
const PlusIcon = () => (
  <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
);

const ccFor = (d) => d.cc || COUNTRIES.ccByName(d.country || d.name);
const keyOf = (d) => `${d.name}|${d.country || ''}`;

// One chip shape for both steps: flag, name, the country underneath it, and a real
// remove target — the ✕ used to be a bare glyph the size of the text, which is not
// something a thumb can hit.
function DestChip({ d, i, onRemove }) {
  const cc = ccFor(d);
  return (
    <span class="dest-chip">
      {cc ? <span class="dc-flag"><Flag cc={cc} /></span> : null}
      <span class="dc-label">{d.name}{d.country && d.country !== d.name ? <small>{d.country}</small> : null}</span>
      <button type="button" class="dc-x" data-i={i} aria-label={`הסרת ${d.name}`} onClick={() => onRemove(i)}><XIcon /></button>
    </span>
  );
}

// step 1: the destinations picked so far, above the search box
function DestChips({ destinations, onRemove }) {
  return destinations.map((d, i) => <DestChip key={keyOf(d)} d={d} i={i} onRemove={onRemove} />);
}

// step 2: the same chips, and a way back to add one more — a trip to three countries is
// a list you edit, not a sentence you read
function DestContext({ destinations, onRemove, onAdd }) {
  return (
    <>
      {destinations.map((d, i) => <DestChip key={keyOf(d)} d={d} i={i} onRemove={onRemove} />)}
      <button type="button" class="dest-chip dc-add" id="dc-add" onClick={onAdd}>
        <PlusIcon />
        <span>עוד יעד</span>
      </button>
    </>
  );
}

// beside the trip-name label, never inside the stored title
function TitleFlags({ ccs }) {
  return ccs.map((cc) => <Flag key={cc} cc={cc} />);
}

window.PlanUI = {
  chips: (el, props) => mount(el, <DestChips {...props} />),
  context: (el, props) => mount(el, <DestContext {...props} />),
  flags: (el, ccs) => mount(el, <TitleFlags ccs={ccs} />),
};
