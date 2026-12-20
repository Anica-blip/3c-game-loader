// Repo path: games/setting-the-stage/admin.js
//
// TEMPLATE for a new game's editor. Copy this whole folder (index.html and
// admin.js) into the new game's own admin/ folder, for example
// games/<new-game>/admin/, then change the three CHANGE THIS lines at the bottom
// of this file, and the title in index.html.
//
// The form below is Aurion's current form, so a new game starts with exactly the
// same fields as Aurion. Everything shared (reading the repo, the PAT bar, series
// and theme lists, working copies, Export, the hints and the look) lives in
// admin/admin-core.js, which index.html loads first, so a new game gets all of it
// with nothing to copy or edit.

const MOTION_OPTIONS = [
  { value: '', label: 'Choose a motion' },
  { value: 'glide-bob', label: 'Glide and bob' },
  { value: 'straight-glide', label: 'Straight glide' },
  { value: 'wave-jump', label: 'Wave jump' },
  { value: 'wipeout-spin', label: 'Wipeout spin' },
  { value: 'zigzag', label: 'Zigzag' },
  { value: 'float-drift', label: 'Float and drift' },
  { value: 'bounce-hop', label: 'Bounce and hop' },
  { value: 'pulse-glow', label: 'Pulse and glow (stationary)' }
];

// Default credits for every NEW theme made with "New theme". Existing
// themes keep whatever credits are already saved in their own JSON.
const DEFAULT_CREDITS = [
  'Design and development',
  'Claude (Anthropic)',
  '',
  'Hosting',
  'GitHub Pages',
  '',
  'Artwork',
  'Animated Text Design',
  'Aurion hero image, ChatGPT & Canva Create',
  'Background + images, Canva Create',
  '',
  'Voice',
  'ElevenLabs, voiceover',
  'Magic Hour, Aurion lip sync',
  '',
  'Creative direction',
  'Casey, Creative Director',
  '',
  'Producer & Creator',
  'Anica'
].join('\n');

function blankScene(id) {
  return {
    id: id,
    adminLabel: '',
    mechanic: 'none',
    mechanicData: {},
    situation: '',
    image: { label: '', url: '' },
    motion: '',
    duration: 4,
    verticalPosition: 40,
    soundEffect: '',
    video: '',
    background: { type: 'image', url: '' },
    overlayImage: { url: '', position: 'center' },
    buttons: [{}],
    options: []
  };
}

const MECHANIC_OPTIONS = [
  { value: 'none', label: 'None (generic scene)' },
  { value: 'door', label: 'Door (open and reveal)' },
  { value: 'word-picker', label: 'Word picker (pick 5 from 30)' },
  { value: 'sorting', label: 'Sorting (drag words to categories)' },
  { value: 'spin-wheel', label: 'Spin wheel (decorative)' },
  { value: 'reveal-cards', label: 'Reveal cards (only chosen categories flash)' }
];

function renderMechanicFields(decision) {
  const wrap = document.createElement('div');
  // Looking at a scene never writes anything into it. mechanicData is only
  // created on the first real edit, so mechanics Champ already built are
  // exported exactly as they were loaded.
  const md = () => (decision.mechanicData = decision.mechanicData || {});
  const mdv = decision.mechanicData || {};
  const CATS = ['YOU', 'PEOPLE', 'BODY', 'WORK', 'LIFE', 'HOME', 'CREATE', 'GIVE'];
  const categoryField = cat => textField(
    cat + ' container image URL',
    (mdv.categoryImages || {})[cat],
    v => {
      const m = md();
      const ci = m.categoryImages || (m.categoryImages = {});
      CATS.forEach(c => { if (ci[c] === undefined) ci[c] = ''; });
      ci[cat] = v;
    }
  );

  if (decision.mechanic === 'door') {
    const label = document.createElement('span');
    label.className = 'admin-small-label';
    label.textContent = 'Door mechanic \u2014 closed door lives in the regular "Duck / character image" field above';
    wrap.appendChild(label);
    wrap.appendChild(textField('Open door image URL (repo or Cloudflare)', mdv.openImage, v => { md().openImage = v; }));
    wrap.appendChild(textField('Reveal image URL, e.g. the sticky note (repo or Cloudflare)', mdv.revealImage, v => { md().revealImage = v; }));
  }

  if (decision.mechanic === 'sorting') {
    const label = document.createElement('span');
    label.className = 'admin-small-label';
    label.textContent = 'Sorting mechanic \u2014 one cover image per category container';
    wrap.appendChild(label);
    CATS.forEach(cat => wrap.appendChild(categoryField(cat)));
  }

  if (decision.mechanic === 'spin-wheel') {
    const label = document.createElement('span');
    label.className = 'admin-small-label';
    label.textContent = 'Spin wheel \u2014 decorative only, tap to spin, button appears once it stops';
    wrap.appendChild(label);
    wrap.appendChild(textField('Wheel image URL, full wheel graphic (repo or Cloudflare)', mdv.wheelImage, v => { md().wheelImage = v; }));
  }

  if (decision.mechanic === 'reveal-cards') {
    const label = document.createElement('span');
    label.className = 'admin-small-label';
    label.textContent = 'Reveal cards \u2014 same 8 container images as the Sorting scene, only the ones the player actually picked will flash and open; wording is fixed and built in, nothing to type here';
    wrap.appendChild(label);
    CATS.forEach(cat => wrap.appendChild(categoryField(cat)));
  }

  return wrap;
}

// ---- main render ----

function renderForm() {
  document.querySelectorAll('.admin-drawer').forEach(d => d.remove());
  renderGlobal();
  renderSceneTabs();
  renderActiveScene();
  renderResults();
}

// Top, full width: only what's genuinely global — everything page-specific
// now lives inside Scenes instead, including Send-off and Final.
function renderGlobal() {
  globalRoot.innerHTML = '';
  globalRoot.appendChild(sectionTitle('Main settings'));

  globalRoot.appendChild(textField('Title (this is the theme name)', state.title, v => { state.title = v; }));

  const fileRow = document.createElement('div');
  fileRow.className = 'admin-item-row';
  fileRow.appendChild(textField('Reference name (the downloaded file always takes the name of the theme you are editing)', state.fileName, v => { state.fileName = v; }));
  fileRow.appendChild(textField('Ambient sound Cloudflare URL (.mp3, blank for silence)', state.ambientSound, v => { state.ambientSound = v; }));
  globalRoot.appendChild(fileRow);

  globalRoot.appendChild(sliderField(
    'Ambient volume (0 to 5, 5 is full track volume)',
    state.ambientVolume ?? 3, 0, 5,
    v => { state.ambientVolume = v; }
  ));

  const bgSection = document.createElement('div');
  bgSection.className = 'admin-section';
  bgSection.appendChild(sectionTitle('Stage background (fallback default — used whenever a scene doesn\u2019t set its own)'));
  // Shown from a stand-in; written into the file only when actually edited,
  // so themes that inherit their background from another theme keep doing so.
  const globalBg = state.background || { type: 'image', url: '' };
  const ensureGlobalBg = () => (state.background = state.background || { type: 'image', url: '' });
  bgSection.appendChild(selectField(
    'Type',
    globalBg.type,
    [{ value: 'image', label: 'Image' }, { value: 'video', label: 'Video' }],
    v => { ensureGlobalBg().type = v; }
  ));
  bgSection.appendChild(textField('Repo or Cloudflare URL', globalBg.url, v => { ensureGlobalBg().url = v; }));
  globalRoot.appendChild(bgSection);

  const creditsSection = document.createElement('div');
  creditsSection.className = 'admin-section';
  creditsSection.appendChild(sectionTitle('Credits'));
  creditsSection.appendChild(drawerTextField('Write credits', 'Credits', state.credits, v => { state.credits = v; }));
  globalRoot.appendChild(creditsSection);
}

// The 4 structural pages that always exist once per theme and never move:
// landing, consent, send-off, final. Everything else is a plain numbered
// scene — Chef does not type titles onto these tabs, the number is always
// just its live position among the other numbered scenes, 1, 2, 3, 4, with
// no gaps and nothing mixed out of order.
const FIXED_PAGE_LABELS = new Set(['landing page', 'consent page', 'Send-off', 'send-off page', 'final page']);
const isSendOff = d => d.adminLabel === 'Send-off' || d.adminLabel === 'send-off page';

function isFixedPage(decision) {
  return FIXED_PAGE_LABELS.has(decision.adminLabel);
}

function regularSceneNumber(decision) {
  let n = 0;
  for (const d of state.decisions) {
    if (isFixedPage(d)) continue;
    n += 1;
    if (d === decision) return n;
  }
  return n;
}

function regularSceneCount() {
  return state.decisions.filter(d => !isFixedPage(d)).length;
}

// Removes the scene from wherever it is and reinserts it at the requested
// position, counting only among the other numbered scenes (fixed pages are
// skipped and never shifted). Always leaves the numbered scenes as a clean
// 1, 2, 3, 4 run — never a gap, never a duplicate.
function moveSceneToRegularPosition(decision, requestedPosition) {
  const fromIndex = state.decisions.indexOf(decision);
  if (fromIndex === -1) return;
  state.decisions.splice(fromIndex, 1);

  const total = regularSceneCount();
  let target = Math.round(requestedPosition);
  if (!Number.isFinite(target) || target < 1) target = 1;
  if (target > total) target = total;

  let count = 0;
  let insertAt = -1;
  for (let i = 0; i < state.decisions.length; i++) {
    if (isFixedPage(state.decisions[i])) continue;
    count += 1;
    if (count === target) {
      insertAt = i;
      break;
    }
  }
  if (insertAt === -1) {
    // Target sits after the last remaining numbered scene — drop it right
    // after that last one (still before whatever fixed page follows, e.g.
    // Send-off), never at the very end of the whole array.
    let lastRegularIdx = -1;
    for (let i = 0; i < state.decisions.length; i++) {
      if (!isFixedPage(state.decisions[i])) lastRegularIdx = i;
    }
    insertAt = lastRegularIdx === -1 ? state.decisions.length : lastRegularIdx + 1;
  }

  state.decisions.splice(insertAt, 0, decision);
  activeSceneIndex = insertAt;
  renderForm();
}

// The tab bar itself — fixed pages show their real name, every other scene
// shows nothing but its plain live position, "Scene N"
function renderSceneTabs() {
  sceneTabs.innerHTML = '';
  if (!state.decisions) state.decisions = [];

  if (activeSceneIndex >= state.decisions.length) {
    activeSceneIndex = state.decisions.length - 1;
  }

  state.decisions.forEach((decision, index) => {
    const tab = document.createElement('button');
    tab.className = 'admin-tab' + (index === activeSceneIndex ? ' admin-tab-active' : '');

    const label = document.createElement('span');
    label.textContent = isFixedPage(decision)
      ? (decision.adminLabel || `Scene ${index + 1}`)
      : `Scene ${regularSceneNumber(decision)}`;
    tab.appendChild(label);

    tab.addEventListener('click', () => {
      activeSceneIndex = index;
      renderForm();
    });

    sceneTabs.appendChild(tab);
  });

  const addTab = document.createElement('button');
  addTab.className = 'admin-tab admin-tab-add';
  addTab.textContent = '+ Add scene';
  addTab.addEventListener('click', () => {
    // New scenes go directly in front of Send-off (so they continue the
    // numbered run), never after Send-off / final page. If this theme has
    // no Send-off page, falls back to the end of the list.
    const sendOffIndex = state.decisions.findIndex(isSendOff);
    const insertAt = sendOffIndex === -1 ? state.decisions.length : sendOffIndex;
    const scene = blankScene(state.decisions.length + 1);
    // The game's default button (image, colours, font, size) is the one on its
    // landing page. A new scene carries it, with the button text left empty.
    const landing = state.decisions.find(d => d.adminLabel === 'landing page');
    const landingBtn = landing && landing.buttons && landing.buttons[0];
    if (landingBtn) {
      const copy = JSON.parse(JSON.stringify(landingBtn));
      copy.text = '';
      scene.buttons = [copy];
    }
    state.decisions.splice(insertAt, 0, scene);
    activeSceneIndex = insertAt;
    renderForm();
  });
  sceneTabs.appendChild(addTab);
}

// Whichever scene is active: left panel (stage) and right panel (content)
function renderActiveScene() {
  activeLeft.innerHTML = '';
  activeRight.innerHTML = '';

  const decision = state.decisions[activeSceneIndex];

  if (!decision) {
    const msg = document.createElement('p');
    msg.className = 'admin-help';
    msg.textContent = 'No scenes yet. Click "+ Add scene" above to create the first one.';
    activeLeft.appendChild(msg);
    return;
  }

  const fixed = isFixedPage(decision);
  const displayLabel = fixed
    ? (decision.adminLabel || `Scene ${activeSceneIndex + 1}`)
    : `Scene ${regularSceneNumber(decision)}`;

  // Left: setting the stage for this scene only
  activeLeft.appendChild(sectionTitle(`${displayLabel}, setting the stage`));

  if (fixed) {
    const fixedNote = document.createElement('p');
    fixedNote.className = 'admin-help';
    fixedNote.textContent = 'This is a fixed page \u2014 its position is locked and it can\u2019t be moved or removed from here.';
    activeLeft.appendChild(fixedNote);

    activeLeft.appendChild(textField(
      'Page name (must stay exactly "landing page", "consent page", "Send-off", or "final page" for the admin to recognize it as fixed)',
      decision.adminLabel,
      v => { decision.adminLabel = v; }
    ));
  } else {
    const moveRow = document.createElement('div');
    moveRow.className = 'admin-item-row';
    const moveEarlierBtn = document.createElement('button');
    moveEarlierBtn.className = 'admin-btn';
    moveEarlierBtn.textContent = '\u25c0 Move earlier';
    moveEarlierBtn.disabled = activeSceneIndex === 0 || isFixedPage(state.decisions[activeSceneIndex - 1]);
    moveEarlierBtn.addEventListener('click', () => {
      const arr = state.decisions;
      [arr[activeSceneIndex - 1], arr[activeSceneIndex]] = [arr[activeSceneIndex], arr[activeSceneIndex - 1]];
      activeSceneIndex -= 1;
      renderForm();
    });
    const moveLaterBtn = document.createElement('button');
    moveLaterBtn.className = 'admin-btn';
    moveLaterBtn.textContent = 'Move later \u25b6';
    moveLaterBtn.disabled = activeSceneIndex === state.decisions.length - 1 || isFixedPage(state.decisions[activeSceneIndex + 1]);
    moveLaterBtn.addEventListener('click', () => {
      const arr = state.decisions;
      [arr[activeSceneIndex + 1], arr[activeSceneIndex]] = [arr[activeSceneIndex], arr[activeSceneIndex + 1]];
      activeSceneIndex += 1;
      renderForm();
    });
    moveRow.append(moveEarlierBtn, moveLaterBtn);
    activeLeft.appendChild(moveRow);

    activeLeft.appendChild(numberField(
      `Position \u2014 Scene ${regularSceneNumber(decision)} of ${regularSceneCount()} (type a number to jump straight to that slot)`,
      regularSceneNumber(decision),
      v => { moveSceneToRegularPosition(decision, v); }
    ));

    const removeSceneBtn = document.createElement('button');
    removeSceneBtn.className = 'admin-btn admin-btn-remove';
    removeSceneBtn.textContent = 'Remove this scene';
    removeSceneBtn.style.marginBottom = 'var(--spacing-md)';
    removeSceneBtn.addEventListener('click', () => {
      if (!window.confirm('Remove this scene? This cannot be undone.')) return;
      state.decisions.splice(activeSceneIndex, 1);
      if (activeSceneIndex >= state.decisions.length) activeSceneIndex = state.decisions.length - 1;
      renderForm();
    });
    activeLeft.appendChild(removeSceneBtn);
  }

  const bgView = decision.background || { type: 'image', url: '' };
  const ensureBg = () => (decision.background = decision.background || { type: 'image', url: '' });
  const bgLabel = document.createElement('span');
  bgLabel.className = 'admin-small-label';
  bgLabel.textContent = 'Background image (leave URL blank to use the stage default — a full image here can act as a whole page background, e.g. the landing page)';
  activeLeft.appendChild(bgLabel);
  activeLeft.appendChild(selectField(
    'Type',
    bgView.type,
    [{ value: 'image', label: 'Image' }, { value: 'video', label: 'Video' }],
    v => { ensureBg().type = v; }
  ));
  activeLeft.appendChild(textField('Repo or Cloudflare URL', bgView.url, v => { ensureBg().url = v; }));

  const imgView = decision.image || { label: '', url: '' };
  const ensureImg = () => (decision.image = decision.image || { label: '', url: '' });
  const imgLabel = document.createElement('span');
  imgLabel.className = 'admin-small-label';
  imgLabel.textContent = 'Duck / character image';
  activeLeft.appendChild(imgLabel);
  activeLeft.appendChild(textField('Name', imgView.label, v => { ensureImg().label = v; }));
  activeLeft.appendChild(textField('Repo or Cloudflare URL', imgView.url, v => { ensureImg().url = v; }));

  activeLeft.appendChild(overlayImageField(
    decision.overlayImage || { url: '', position: 'center' },
    () => (decision.overlayImage = decision.overlayImage || { url: '', position: 'center' }),
    'Overlay image — flat, no container, portrait, medium size (this is where Chef adds the landing/consent/etc image if using the stage default background)'
  ));

  // A mechanic Champ built (e.g. g3-walk, maze, castle-door) is not in the
  // short list above. Show it by name so the scene is not mislabelled "None";
  // it stays in the file exactly as it is unless you pick something else.
  const mechanicOptions = (decision.mechanic && !MECHANIC_OPTIONS.some(o => o.value === decision.mechanic))
    ? [...MECHANIC_OPTIONS, { value: decision.mechanic, label: decision.mechanic + ' (built by Champ \u2014 kept exactly as it is)' }]
    : MECHANIC_OPTIONS;
  activeLeft.appendChild(selectField('Mechanic', decision.mechanic || 'none', mechanicOptions, v => { decision.mechanic = v; renderForm(); }));
  activeLeft.appendChild(renderMechanicFields(decision));

  activeLeft.appendChild(selectField('Motion', decision.motion, MOTION_OPTIONS, v => { decision.motion = v; }));
  activeLeft.appendChild(sliderField('Speed, seconds to cross the screen (lower is faster)', decision.duration ?? 4, 2, 8, v => { decision.duration = v; }));
  activeLeft.appendChild(sliderField('Vertical start position (0 top, 100 bottom)', decision.verticalPosition ?? 40, 0, 100, v => { decision.verticalPosition = v; }));
  activeLeft.appendChild(textField('Voice line, Cloudflare URL (.mp3, optional)', decision.soundEffect, v => { decision.soundEffect = v; }));
  activeLeft.appendChild(textField('Video, Cloudflare URL (.mp4, only needed if this is the Send-off scene)', decision.video, v => { decision.video = v; }));

  // Right: setting the scene, content
  const sceneHeaderBar = document.createElement('div');
  sceneHeaderBar.className = 'admin-scene-header-bar';
  sceneHeaderBar.textContent = `${displayLabel}, setting the scene`;
  activeRight.appendChild(sceneHeaderBar);

  activeRight.appendChild(styledTextGroup('title', decision, HEADER_FONTS,
    { font: 'Luckiest Guy', color: '#f0b429', size: 28, minSize: 16, maxSize: 48, bold: true },
    'Title (blank means no title)'
  ));

  // Sits between the title and the description, styled distinctly from
  // both by default (white, body-text sized) — stays editable per scene
  // here the same way title/desc already are.
  activeRight.appendChild(styledTextGroup('subtitle', decision, BODY_FONTS,
    { font: 'Poppins', color: '#ffffff', size: 18, minSize: 12, maxSize: 28, bold: true },
    'Subtitle (blank means no subtitle — sits between title and description)'
  ));

  activeRight.appendChild(styledTextGroup('desc', decision, BODY_FONTS,
    { font: 'Poppins', color: '#ffffff', size: 16, minSize: 12, maxSize: 24, bold: false },
    'Text container (blank means no description)', true
  ));

  // Migrate old single "button" field into the new "buttons" list — handles
  // both a fully missing list AND a list that exists but only has a blank
  // placeholder object in it, which the earlier version of this check missed.
  const hasRealButtonData = decision.buttons && decision.buttons.some(b => b.text || b.image);
  if (!hasRealButtonData && decision.button && (decision.button.text || decision.button.image)) {
    decision.buttons = [decision.button];
    delete decision.button;
  }

  activeRight.appendChild(renderButtonsList(decision));

  activeRight.appendChild(renderOptions(decision));
}

function renderOptions(decision) {
  const wrap = document.createElement('div');
  const label = document.createElement('span');
  label.className = 'admin-small-label';
  label.textContent = 'Answer choices (legacy, optional — only needed for branching/scored scenes)';
  wrap.appendChild(label);

  const optionList = decision.options || [];

  optionList.forEach((option, index) => {
    const row = document.createElement('div');
    row.className = 'admin-item-row';

    const textInput = document.createElement('input');
    textInput.className = 'admin-input';
    textInput.type = 'text';
    textInput.placeholder = 'Choice text';
    textInput.value = option.text || '';
    textInput.addEventListener('input', () => { option.text = textInput.value; });

    const scoreInput = document.createElement('input');
    scoreInput.className = 'admin-input';
    scoreInput.type = 'number';
    scoreInput.style.maxWidth = '80px';
    scoreInput.value = option.scoreDelta ?? 1;
    scoreInput.addEventListener('input', () => { option.scoreDelta = Number(scoreInput.value); });

    const removeBtn = document.createElement('button');
    removeBtn.className = 'admin-btn admin-btn-remove';
    removeBtn.textContent = 'x';
    removeBtn.addEventListener('click', () => {
      decision.options.splice(index, 1);
      renderForm();
    });

    row.append(textInput, scoreInput, removeBtn);
    wrap.appendChild(row);
  });

  const addOptBtn = document.createElement('button');
  addOptBtn.className = 'admin-btn';
  addOptBtn.style.marginTop = '6px';
  addOptBtn.textContent = 'Add choice';
  addOptBtn.addEventListener('click', () => {
    (decision.options = decision.options || []).push({ text: '', scoreDelta: 1 });
    renderForm();
  });
  wrap.appendChild(addOptBtn);

  return wrap;
}

function renderResults() {
  resultsRoot.innerHTML = '';
  const section = document.createElement('div');
  section.className = 'admin-section';
  section.appendChild(sectionTitle('Results (optional — leave empty for non-scored games)'));

  const resultList = state.results || [];

  resultList.forEach((result, index) => {
    const card = document.createElement('div');
    card.className = 'admin-item-card';

    const header = document.createElement('div');
    header.className = 'admin-row-header';
    const heading = document.createElement('span');
    heading.className = 'admin-small-label';
    heading.textContent = `Result band ${index + 1}`;
    const removeBtn = document.createElement('button');
    removeBtn.className = 'admin-btn admin-btn-remove';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', () => {
      state.results.splice(index, 1);
      renderForm();
    });
    header.append(heading, removeBtn);
    card.appendChild(header);

    card.appendChild(numberField('Min score', result.minScore, v => { result.minScore = v; }));
    card.appendChild(numberField('Max score', result.maxScore, v => { result.maxScore = v; }));
    card.appendChild(textField('Title', result.title, v => { result.title = v; }));
    card.appendChild(textareaField('Message', result.message, v => { result.message = v; }));

    section.appendChild(card);
  });

  const addBtn = document.createElement('button');
  addBtn.className = 'admin-btn';
  addBtn.textContent = 'Add result band';
  addBtn.addEventListener('click', () => {
    (state.results = state.results || []).push({ minScore: 0, maxScore: 0, title: '', message: '' });
    renderForm();
  });
  section.appendChild(addBtn);

  resultsRoot.appendChild(section);
}

// ---- Aurion's rules for "New theme" ----

// A new game keeps the series' fixed pages (landing page, consent page,
// Send-off, final page) and starts with none of the numbered scenes: new
// scenes are added between consent page and Send-off, so Send-off and the
// final page always stay at the end of the run.
function newAurionTheme(copy, startedFrom) {
  // goals.01 calls its "We're Done Here" page "send-off page"; every other
  // series calls it exactly "Send-off". Both are the same fixed page.
  const SEND_OFF_NAMES = ['Send-off', 'send-off page'];
  const pickFixed = label => (copy.decisions || []).find(d =>
    label === 'Send-off' ? SEND_OFF_NAMES.includes(d.adminLabel) : d.adminLabel === label);
  const FOUR = ['landing page', 'consent page', 'Send-off', 'final page'];
  const missing = FOUR.filter(label => !pickFixed(label));
  if (missing.length) {
    throw new Error(`"${startedFrom}" has no ${missing.join(' / ')} to start from. A new theme needs all four fixed pages (landing page, consent page, Send-off, final page). Open a series theme that has them (for example core-05), then use New theme.`);
  }
  const fixedPages = FOUR.map(label => cloneJson(pickFixed(label)));
  fixedPages.forEach((d, i) => { d.adminLabel = FOUR[i]; });
  copy.decisions = fixedPages;
  copy.credits = DEFAULT_CREDITS;
  return { state: copy, note: `the fixed pages of "${startedFrom}": ${fixedPages.map(d => d.adminLabel).join(', ')}` };
}

AdminCore.start({
  series: {
    root: 'games/CHANGE_THIS',                 // CHANGE THIS: the new game's folder, e.g. games/adventure
    rootLabel: 'CHANGE THIS \u2014 first series', // CHANGE THIS: the name shown in the Game folder list
    labelPrefix: 'CHANGE THIS'                 // CHANGE THIS: the game's name, used for any sub-series folders
  },
  defaultTheme: 'CHANGE_THIS',                 // CHANGE THIS: the theme opened first, if it exists
  newTheme: newAurionTheme
});
