// Repo path: games/maverick-surfboard/admin/admin.js
//
// Maverick's own editor form. Everything shared (reading the repo, the PAT bar,
// theme lists, working copies, Export, the hints and the look) lives in
// admin/admin-core.js, which index.html loads first. This file keeps only what
// belongs to Maverick: its scene form and its blank scene.

const MOTION_OPTIONS = [
  { value: 'glide-bob', label: 'Glide and bob' },
  { value: 'straight-glide', label: 'Straight glide' },
  { value: 'wave-jump', label: 'Wave jump' },
  { value: 'wipeout-spin', label: 'Wipeout spin' }
];

function blankScene(id) {
  return {
    id: id,
    situation: '',
    image: { label: '', url: '' },
    motion: 'glide-bob',
    duration: 4,
    verticalPosition: 40,
    soundEffect: '',
    background: { type: 'image', url: '' },
    options: [
      { text: '', scoreDelta: 1 },
      { text: '', scoreDelta: 1 }
    ]
  };
}

function renderForm() {
  renderGlobal();
  renderSceneTabs();
  renderActiveScene();
  renderResults();
}

// Top, full width: only what's genuinely global, nothing scene-specific
function renderGlobal() {
  globalRoot.innerHTML = '';
  globalRoot.appendChild(sectionTitle('Main settings'));

  globalRoot.appendChild(textField('Title', state.title, v => { state.title = v; }));

  const soundSection = document.createElement('div');
  soundSection.className = 'admin-section';
  soundSection.appendChild(sectionTitle('Ambient sound'));
  soundSection.appendChild(textField(
    'Cloudflare URL (.mp3, leave blank for silence)',
    state.ambientSound,
    v => { state.ambientSound = v; }
  ));
  soundSection.appendChild(sliderField(
    'Volume (0 to 5, 5 is full track volume)',
    state.ambientVolume ?? 3, 0, 5,
    v => { state.ambientVolume = v; }
  ));
  globalRoot.appendChild(soundSection);

  globalRoot.appendChild(textField(
    'Intro image (repo path, do not use a Cloudflare URL here)',
    state.introImage,
    v => { state.introImage = v; },
    { assetHint: true }
  ));

  globalRoot.appendChild(textField(
    'Finale image (repo path, do not use a Cloudflare URL here)',
    state.finaleImage,
    v => { state.finaleImage = v; },
    { assetHint: true }
  ));

  globalRoot.appendChild(textField(
    'Maverick message video, Cloudflare URL (.mp4, plays before the result, leave blank to skip)',
    state.maverickVideo,
    v => { state.maverickVideo = v; }
  ));

  const creditsSection = document.createElement('div');
  creditsSection.className = 'admin-section';
  creditsSection.appendChild(sectionTitle('Credits'));
  creditsSection.appendChild(textareaField(
    'Credits text (shown on its own screen after the result)',
    state.credits,
    v => { state.credits = v; },
    true,
    'Design and development\nClaude (Anthropic)\n\nHosting\nGitHub Pages\n\nArtwork\nAnimated Text Design\nMaverick hero image, [tool]\nBackground images, [tool]\n\nVoice\n[tool], voiceover\n[tool], lip sync\n\nMusic\n[tool], [track name]\n\nCreative direction\nCaelum, Chief Advisor and PR Manager\n\nProducer & Creator\nAnica'
  ));
  globalRoot.appendChild(creditsSection);
}

// The tab bar itself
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
    label.textContent = `Scene ${index + 1}`;
    tab.appendChild(label);

    const closeBtn = document.createElement('span');
    closeBtn.className = 'admin-tab-close';
    closeBtn.textContent = 'x';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.decisions.splice(index, 1);
      if (activeSceneIndex >= state.decisions.length) {
        activeSceneIndex = state.decisions.length - 1;
      }
      renderForm();
    });
    tab.appendChild(closeBtn);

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
    // A new scene carries the background and the duck image of the scene before it,
    // with the situation and the choices left empty.
    const scene = blankScene(state.decisions.length + 1);
    const before = state.decisions[state.decisions.length - 1];
    if (before && before.background) scene.background = cloneJson(before.background);
    if (before && before.image) scene.image = cloneJson(before.image);
    state.decisions.push(scene);
    activeSceneIndex = state.decisions.length - 1;
    renderForm();
  });
  sceneTabs.appendChild(addTab);
}

// Whichever scene is active: left panel (stage) and right panel (content), both fully its own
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

  // Left: setting the stage for this scene only
  activeLeft.appendChild(sectionTitle(`Scene ${activeSceneIndex + 1}, setting the stage`));

  if (!decision.background) decision.background = { type: 'image', url: '' };
  const bgLabel = document.createElement('span');
  bgLabel.className = 'admin-small-label';
  bgLabel.textContent = 'Background image';
  activeLeft.appendChild(bgLabel);
  activeLeft.appendChild(selectField(
    'Type',
    decision.background.type,
    [{ value: 'image', label: 'Image' }, { value: 'video', label: 'Video' }],
    v => { decision.background.type = v; }
  ));
  activeLeft.appendChild(textField('Repo or Cloudflare URL', decision.background.url, v => { decision.background.url = v; }));

  if (!decision.image) decision.image = { label: '', url: '' };
  const imgLabel = document.createElement('span');
  imgLabel.className = 'admin-small-label';
  imgLabel.textContent = 'Duck image';
  activeLeft.appendChild(imgLabel);
  activeLeft.appendChild(textField('Name', decision.image.label, v => { decision.image.label = v; }));
  activeLeft.appendChild(textField('Repo or Cloudflare URL', decision.image.url, v => { decision.image.url = v; }));

  activeLeft.appendChild(selectField('Motion', decision.motion, MOTION_OPTIONS, v => { decision.motion = v; }));
  activeLeft.appendChild(sliderField('Speed, seconds to cross the screen (lower is faster)', decision.duration ?? 4, 2, 8, v => { decision.duration = v; }));
  activeLeft.appendChild(sliderField('Vertical start position (0 top, 100 bottom)', decision.verticalPosition ?? 40, 0, 100, v => { decision.verticalPosition = v; }));
  activeLeft.appendChild(textField('Voice line Cloudflare URL (.mp3, optional)', decision.soundEffect, v => { decision.soundEffect = v; }));

  // Right: setting the scene, situation and choices only
  activeRight.appendChild(sectionTitle(`Scene ${activeSceneIndex + 1}, setting the scene`));
  activeRight.appendChild(textareaField('Situation', decision.situation, v => { decision.situation = v; }));
  activeRight.appendChild(renderOptions(decision));
}

function renderOptions(decision) {
  const wrap = document.createElement('div');
  const label = document.createElement('span');
  label.className = 'admin-small-label';
  label.textContent = 'Answer choices';
  wrap.appendChild(label);

  if (!decision.options) decision.options = [];

  decision.options.forEach((option, index) => {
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
    decision.options.push({ text: '', scoreDelta: 1 });
    renderForm();
  });
  wrap.appendChild(addOptBtn);

  return wrap;
}

function renderResults() {
  resultsRoot.innerHTML = '';
  const section = document.createElement('div');
  section.className = 'admin-section';
  section.appendChild(sectionTitle('Results'));

  if (!state.results) state.results = [];

  state.results.forEach((result, index) => {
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
    state.results.push({ minScore: 0, maxScore: 0, title: '', message: '' });
    renderForm();
  });
  section.appendChild(addBtn);

  resultsRoot.appendChild(section);
}

AdminCore.start({
  series: {
    root: 'games/maverick-surfboard',
    rootLabel: 'Maverick Surfboard',
    labelPrefix: 'Maverick'
  },
  defaultTheme: 'maverick-surfboard',
  // Maverick's game page uses a plain file name exactly as written, so it is
  // looked for next to the game page, not in an assets folder.
  bareNameHint: (value, seriesDir) => `Repo file \u2014 looked for next to this game\u2019s page, in ${seriesDir}/${value}`
});
