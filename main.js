const tabList = document.querySelector('[role="tablist"]');
const tabs = [...tabList.querySelectorAll('[role="tab"]')];
const screenPanel = document.querySelector('.screen');
const introMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');
const experiencePanel = document.querySelector('#experience');
const employerList = experiencePanel.querySelector('.portfolio-groups');
const employerButtons = [...employerList.querySelectorAll('.portfolio-card')];
const experienceDetails = experiencePanel.querySelector('.experience-details');
const latestEmployer = employerButtons.reduce((latest, employer) =>
  employer.querySelector('time:last-of-type').dateTime > latest.querySelector('time:last-of-type').dateTime
    ? employer
    : latest
);
let activeTab;
let panelIntro = [];

function selectEmployer(selectedEmployer) {
  for (const employer of employerButtons) {
    const selected = employer === selectedEmployer;
    employer.setAttribute('aria-pressed', String(selected));
    document.getElementById(employer.getAttribute('aria-controls')).hidden = !selected;
  }
  experienceDetails.scrollTop = 0;
}

employerList.addEventListener('click', event => {
  const employer = event.target.closest('.portfolio-card');
  if (employer) selectEmployer(employer);
});

function revealText(element, delay) {
  const box = element.getBoundingClientRect();
  if (!box.width || !box.height) return;

  if (element.matches('.portrait')) {
    return element.animate([{clipPath: 'inset(0 0 100% 0)'}, {clipPath: 'inset(0)'}], {
      delay, duration: 420, easing: 'steps(18, end)', fill: 'backwards',
    });
  }

  const range = document.createRange();
  range.selectNodeContents(element);
  const rows = [];
  for (const rect of range.getClientRects()) {
    if (!rect.width || !rect.height) continue;
    const row = rows.find(line => Math.abs(line.top - rect.top) < 2);
    if (row) {
      row.left = Math.min(row.left, rect.left);
      row.right = Math.max(row.right, rect.right);
      row.bottom = Math.max(row.bottom, rect.bottom);
    } else {
      rows.push({left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom});
    }
  }

  if (!rows.length) {
    return element.animate([{opacity: 0}, {opacity: 1}], {delay, duration: 150, fill: 'backwards'});
  }

  rows.sort((a, b) => a.top - b.top);
  const margin = 10;
  const left = -margin;
  const right = box.width + margin;
  const clip = (x, top, bottom) =>
    `polygon(${left}px ${left}px, ${right}px ${left}px, ${right}px ${top}px, ${x}px ${top}px, ${x}px ${bottom}px, ${left}px ${bottom}px)`;
  const fontSize = parseFloat(getComputedStyle(element).fontSize);
  const frames = rows.flatMap((row, index) => {
    const top = index ? (rows[index - 1].bottom + row.top) / 2 - box.top : left;
    const bottom = index < rows.length - 1
      ? (row.bottom + rows[index + 1].top) / 2 - box.top
      : box.height + margin;
    const steps = Math.min(28, Math.max(3, Math.round((row.right - row.left) / (fontSize * .6))));
    return [
      {clipPath: clip(left, top, bottom), offset: index / rows.length, easing: `steps(${steps}, end)`},
      {clipPath: clip(Math.min(right, row.right - box.left + margin), top, bottom), offset: (index + 1) / rows.length},
    ];
  });

  return element.animate(frames, {
    delay,
    duration: Math.min(480, 95 + element.textContent.trim().length * 6),
    fill: 'backwards',
  });
}

function introducePanel(panel) {
  for (const animation of panelIntro) animation?.cancel();
  panelIntro = [];
  if (!introMotion.matches || !panel.animate) return;

  const elements = panel.querySelectorAll(
    'h1, h2, dt, dd, p, li:not(.portfolio-list li, .case-card), figcaption, .case-card-caption h3, .experience-entry h3, .portrait, output, .skills-run > span, .portfolio-card-title, .portfolio-card-description, .portfolio-card .run-label',
  );
  panelIntro = Array.from(elements, (element, index) => revealText(element, 60 + Math.min(index * 17, 240)));
}

function selectTab(selectedTab) {
  if (activeTab === selectedTab) return;
  if (activeTab?.id === 'tab-portfolio') pauseLunaVideos();
  activeTab = selectedTab;
  for (const tab of tabs) {
    const selected = tab === selectedTab;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
  }
  const panel = document.getElementById(selectedTab.getAttribute('aria-controls'));
  if (panel === experiencePanel) {
    selectEmployer(latestEmployer);
    employerList.scrollTop = 0;
  }
  introducePanel(panel);
}

function updateFromHash() {
  const selected = tabs.find(tab => '#' + tab.getAttribute('aria-controls') === location.hash);
  selectTab(selected ?? tabs[0]);
}

function activateTab(tab) {
  selectTab(tab);
  const hash = '#' + tab.getAttribute('aria-controls');
  if (location.hash !== hash) history.pushState(null, '', hash);
}

tabList.addEventListener('click', event => {
  const tab = event.target.closest('[role="tab"]');
  if (tab) activateTab(tab);
});

tabList.addEventListener('keydown', event => {
  const index = tabs.indexOf(event.target);
  if (index < 0) return;

  const targets = {
    ArrowLeft: (index - 1 + tabs.length) % tabs.length,
    ArrowRight: (index + 1) % tabs.length,
    Home: 0,
    End: tabs.length - 1,
  };
  if (!Object.hasOwn(targets, event.key)) return;

  event.preventDefault();
  const next = tabs[targets[event.key]];
  next.focus();
  activateTab(next);
});

window.addEventListener('hashchange', updateFromHash);

async function startPortfolio() {
  if (document.fonts && typeof fontGateDeadline !== 'undefined') {
    const fontsLoaded = Promise.allSettled([
      document.fonts.load('400 16px "JetBrains Mono"', 'ПРОФИЛЬ Figma'),
      document.fonts.load('800 48px Handjet', 'ДЕНИС ЗАЗДРАВНЫЙ'),
    ]);
    await Promise.race([fontsLoaded, fontGateDeadline]);
  }

  if (introMotion.matches && tabList.animate) {
    tabs.forEach((tab, index) => revealText(tab.firstElementChild, index * 23));
  }
  updateFromHash();
  document.documentElement.classList.remove('fonts-pending');
}

const projectGroups = document.querySelector('#portfolio .portfolio-groups');
const projectCase = document.querySelector('.portfolio-case');
const projectTitle = projectCase.querySelector('h3');
const projectDescription = projectCase.querySelector('p');
const projectLink = projectCase.querySelector('a');
const lunaDetails = projectCase.querySelector('.luna-details');
const lunaVideos = lunaDetails.querySelectorAll('video');
const caseGalleries = document.querySelectorAll('[data-case-gallery]');
const projectPreview = projectCase.closest('.portfolio-preview');
let activeProject;

const videoVisibility = new IntersectionObserver(entries => {
  for (const {target: video, intersectionRatio} of entries) {
    if (intersectionRatio >= .05) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }
}, {root: projectPreview, threshold: .05});

for (const video of lunaVideos) videoVisibility.observe(video);

function pauseLunaVideos() {
  for (const video of lunaVideos) video.pause();
}

projectGroups.addEventListener('click', event => {
  const project = event.target.closest('.portfolio-card');
  if (!project || project === activeProject) return;

  activeProject?.setAttribute('aria-pressed', 'false');
  activeProject = project;
  project.setAttribute('aria-pressed', 'true');
  const isLuna = project.dataset.case === 'luna';
  if (!isLuna) pauseLunaVideos();
  projectTitle.textContent = project.querySelector('.portfolio-card-title').textContent;
  projectDescription.textContent = isLuna
    ? 'Единое пространство аналитики для управления техникой и запасами.'
    : project.querySelector('.portfolio-card-description').textContent;
  lunaDetails.hidden = !isLuna;

  const caseUrl = project.dataset.caseUrl;
  projectLink.hidden = !caseUrl;
  if (caseUrl) projectLink.href = caseUrl;
  else projectLink.removeAttribute('href');
  for (const gallery of caseGalleries) {
    gallery.hidden = gallery.dataset.caseGallery !== project.dataset.case;
  }
  projectCase.hidden = projectPreview.querySelector('.case-gallery:not([hidden])') !== null;
  projectPreview.scrollTop = 0;
});

startPortfolio();

const controls = 'button:enabled, a[href]';
const crtCursor = document.querySelector('.crt-cursor');
const finePointer = window.matchMedia('(any-pointer: fine)');

const caseAccess = {
  code: '',
  urls: {
    'sber-planning': '',
    'sber-redesign': '',
    'travelman-planning': '',
    'travelman-cancellation': '',
  },
};

for (const form of document.querySelectorAll('.case-access-form')) {
  const card = form.closest('.case-card');
  const caption = card.querySelector('.case-card-caption');
  const trigger = caption.querySelector('.case-card-unlock');
  const input = form.querySelector('input');
  const visibilityButton = form.querySelector('.case-access-visibility');

  function setPasswordVisible(visible) {
    input.type = visible ? 'text' : 'password';
    visibilityButton.setAttribute('aria-label', visible ? 'Скрыть пароль' : 'Показать пароль');
  }

  function closeForm() {
    form.reset();
    setPasswordVisible(false);
    input.removeAttribute('aria-invalid');
    form.hidden = true;
    caption.hidden = false;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
  }

  card.addEventListener('click', event => {
    if (form.contains(event.target)) return;
    if (!form.hidden) {
      closeForm();
      return;
    }

    caption.hidden = true;
    form.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    input.focus();
  });

  form.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeForm();
  });

  visibilityButton.addEventListener('click', () => {
    setPasswordVisible(input.type === 'password');
  });

  input.addEventListener('input', () => {
    const digits = input.value.replace(/[^0-9]/g, '').slice(0, 4);
    if (digits !== input.value) input.value = digits;
    input.removeAttribute('aria-invalid');
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const code = input.value;
    const url = caseAccess.urls[form.dataset.protectedCase];

    if (/^[0-9]{4}$/.test(code) && code === caseAccess.code && url) {
      form.reset();
      setPasswordVisible(false);
      window.location.assign(url);
      return;
    }

    input.setAttribute('aria-invalid', 'true');
    input.focus();
  });
}

function hideCrtCursor() {
  crtCursor.hidden = true;
  screenPanel.classList.remove('has-crt-cursor');
}

screenPanel.addEventListener('pointermove', event => {
  if (!finePointer.matches || event.pointerType !== 'mouse') {
    hideCrtCursor();
    return;
  }

  const control = event.target.closest(controls);
  crtCursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
  crtCursor.classList.toggle('is-interactive', Boolean(control));
  crtCursor.hidden = false;
  screenPanel.classList.add('has-crt-cursor');
});

screenPanel.addEventListener('pointerleave', hideCrtCursor);
screenPanel.addEventListener('pointercancel', hideCrtCursor);
window.addEventListener('blur', hideCrtCursor);
finePointer.addEventListener('change', hideCrtCursor);

const skillsPanel = document.querySelector('#skills');
const skillResult = skillsPanel.querySelector('output');
const skillText = skillResult.querySelector('.skill-text');
const skillHistory = skillsPanel.querySelector('.skill-history');
const skillNames = Array.from(skillsPanel.querySelectorAll('.skills-items > li'), item => item.textContent);
const typingMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let selectedSkill = '';
let typingTimer;

function finishSkillTyping() {
  clearTimeout(typingTimer);
  skillText.textContent = selectedSkill;
  skillResult.removeAttribute('aria-busy');
}

skillsPanel.querySelector('#skills-run').addEventListener('click', () => {
  clearTimeout(typingTimer);
  if (selectedSkill) {
    const entry = document.createElement('li');
    entry.textContent = selectedSkill;
    skillHistory.prepend(entry);
    skillHistory.hidden = false;
    skillHistory.scrollTop = 0;
  }
  const choices = skillNames.filter(name => name !== selectedSkill);
  selectedSkill = choices[Math.floor(Math.random() * choices.length)];

  if (typingMotion.matches) {
    finishSkillTyping();
    return;
  }

  const characters = Array.from(selectedSkill);
  const delay = Math.min(42, 1050 / characters.length);
  let revealed = 0;
  skillResult.setAttribute('aria-busy', 'true');

  function typeNextCharacter() {
    revealed += 1;
    if (revealed >= characters.length) {
      finishSkillTyping();
      return;
    }
    skillText.textContent = characters.slice(0, revealed).join('');
    typingTimer = setTimeout(typeNextCharacter, delay);
  }

  typeNextCharacter();
});

typingMotion.addEventListener('change', event => {
  if (event.matches) finishSkillTyping();
});

function addBandDistortion() {
  const overlay = document.querySelector('.crt-interference');
  const filter = document.querySelector('#crt-distortion');
  const slices = Array.from(filter.querySelectorAll('feFlood')).slice(1);
  const displacement = filter.querySelector('feDisplacementMap');
  const allowMotion = window.matchMedia('(prefers-reduced-motion: no-preference) and (prefers-contrast: no-preference)');
  const bands = [[.474, .486], [.486, .502], [.502, .525]];
  let frame;
  let timer;
  let animation;

  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    overlay.classList.remove('has-interference');
  }

  function followBand() {
    const time = animation.currentTime;
    const duration = animation.effect.getComputedTiming().duration;
    if (time === null || !duration) {
      frame = requestAnimationFrame(followBand);
      return;
    }
    const elapsed = time % duration;
    const start = .48 * duration;
    const end = .96 * duration;
    if (elapsed < start || elapsed >= end) {
      overlay.classList.remove('has-interference');
      const wait = elapsed < start ? start - elapsed : duration - elapsed + start;
      timer = setTimeout(() => { frame = requestAnimationFrame(followBand); }, wait);
      return;
    }

    const style = getComputedStyle(overlay, '::after');
    const offset = style.transform === 'none' ? 0 : new DOMMatrixReadOnly(style.transform).m42;
    const {clientHeight: height, clientWidth: width} = screenPanel;
    slices.forEach((slice, index) => {
      const [from, to] = bands[index];
      slice.setAttribute('width', width);
      slice.setAttribute('y', offset + from * height);
      slice.setAttribute('height', (to - from) * height);
    });
    displacement.setAttribute('scale', 8 * Number(style.opacity));
    overlay.classList.add('has-interference');
    frame = requestAnimationFrame(followBand);
  }

  function sync() {
    stop();
    if (!allowMotion.matches || document.hidden) return;
    animation = overlay.getAnimations({subtree: true}).find(item => item.animationName === 'crt-band-opacity');
    if (animation) frame = requestAnimationFrame(followBand);
  }

  allowMotion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  sync();
}

addBandDistortion();
