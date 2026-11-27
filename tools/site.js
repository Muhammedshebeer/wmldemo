const header = document.querySelector('.site-header');
const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.main-nav');
const services = document.querySelector('#services-menu');
const serviceToggle = services.querySelector('summary');

function closeNavigation() {
  navigation.classList.remove('open');
  document.body.classList.remove('menu-open');
  document.querySelector('main').inert = false;
  document.querySelector('footer').inert = false;
  menu.setAttribute('aria-expanded', 'false');
  menu.querySelector('.menu-label').textContent = 'Menu';
  menu.setAttribute('aria-label', 'Open menu');
  services.open = false;
}

menu.addEventListener('click', () => {
  if (navigation.classList.contains('open')) {
    closeNavigation();
  } else {
    navigation.classList.add('open');
    document.body.classList.add('menu-open');
    document.querySelector('main').inert = true;
    document.querySelector('footer').inert = true;
    menu.setAttribute('aria-expanded', 'true');
    menu.querySelector('.menu-label').textContent = 'Close';
    menu.setAttribute('aria-label', 'Close menu');
  }
});

document.addEventListener('click', event => {
  if (!services.contains(event.target)) services.open = false;
  if (!header.contains(event.target)) closeNavigation();
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (services.open) {
    services.open = false;
    serviceToggle.focus();
  } else if (navigation.classList.contains('open')) {
    closeNavigation();
    menu.focus();
  }
});

// Clear mobile overlay state when the desktop navigation becomes visible.
const desktopNavigation = matchMedia('(min-width: 1100px)');
desktopNavigation.addEventListener('change', closeNavigation);

const filters = document.querySelector('.gallery-filters');
if (filters) {
  const buttons = [...filters.querySelectorAll('button')];
  const items = [...document.querySelectorAll('[data-category]')];
  const status = document.querySelector('#gallery-status');
  filters.hidden = false;

  filters.addEventListener('click', event => {
    const active = event.target.closest('button[data-filter]');
    if (!active) return;
    const category = active.dataset.filter;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button === active)));
    items.forEach(item => { item.hidden = category !== 'All' && item.dataset.category !== category; });
    const count = items.filter(item => !item.hidden).length;
    status.textContent = `${count} ${count === 1 ? 'item' : 'items'} shown.`;
  });
}

for (const form of document.querySelectorAll('[data-email-draft]')) {
  const service = form.elements.service;
  const previousServices = {
    'equipment-rental':'instrumentation-industrial-supply',
    'valve-services':'instrumentation-industrial-supply',
    'electrical-instrumentation':'calibration-services',
    'testing-inspection':'calibration-services',
    'bms-btu-meter-services':'calibration-services',
    'hvac-mep-services':'technical-manpower-amc',
    'specialized-engineering':'technical-manpower-amc'
  };
  const queryService = new URLSearchParams(location.search).get('service');
  const requestedProduct = new URLSearchParams(location.search).get('product')?.trim().slice(0, 120);
  if (requestedProduct) {
    if (form.elements.subject) form.elements.subject.value = `Product enquiry: ${requestedProduct}`;
    if (form.elements.equipment) form.elements.equipment.value = requestedProduct;
    if (form.elements.message) form.elements.message.value = `Please send specifications, availability and a quotation for ${requestedProduct}.`;
  }
  const requestedService = previousServices[queryService] || queryService;
  if (service && [...service.options].some(option => option.value === requestedService)) {
    service.value = requestedService;
  }
  form.hidden = false;
  const status = form.querySelector('.draft-status');
  form.addEventListener('input', event => {
    if ('setCustomValidity' in event.target) event.target.setCustomValidity('');
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const emptyField = [...form.elements].find(field => field.required && !field.value.trim());
    if (emptyField) {
      emptyField.setCustomValidity('Enter a value for this field.');
      emptyField.reportValidity();
      return;
    }
    const subject = data.get('subject').trim();
    const details = [
      ['Name', data.get('name').trim()],
      ['Company', data.get('company').trim()],
      ['Email', data.get('email').trim()],
      ['Contact number', data.get('phone').trim()],
      ['Business division', data.get('division')?.trim()],
      ['Service', service?.selectedOptions[0]?.text],
      ['Service, product or equipment details', data.get('equipment')?.trim()],
      ['Quantity', data.get('quantity')],
      ['Location', data.get('location')?.trim()],
      ['Required date', data.get('required-date')]
    ].filter(([, value]) => value).map(([label, value]) => label + ': ' + value);
    const message = data.get('message').trim().replace(/\r?\n/g, '\r\n');
    const body = [...details, '', message].join('\r\n');
    const draft = `mailto:info@wml.ae?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'If your email app does not open, email your request to info@wml.ae.';
    location.href = draft;
  });
}

function updateHeader() {
  header.classList.toggle('is-scrolled', window.scrollY > 64);
}

window.addEventListener('scroll', updateHeader, { passive: true });
window.addEventListener('pageshow', updateHeader);
updateHeader();

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !motionPreference.matches) {
  const sections = document.querySelectorAll('main section:not(.home-hero) > .wrap, .service-introduction, .service-categories > h2, .service-process > h2, .service-related > h2, .about-redesign > *, .editorial-grid > section, .contact-location, .form-panel, .faq' );
  const cards = document.querySelectorAll('.card-grid > .card, .industry-tiles > a, .industry-sector, .statistics-grid > div, .client-logo-grid > li, .feature-list > div, .service-category-grid > article, .service-process-grid > li, .service-related-grid > a, .wml-why__features > div, .wml-why__panel');
  const revealItems = [...new Set([...sections, ...cards])];
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove('scroll-pending');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px 40px 0px' });

  for (const item of revealItems) {
    if (item.getBoundingClientRect().top < window.innerHeight) continue;
    if (item.matches('.card, .industry-tile, .industry-sector, .stat-card, .client-logo-grid > li, .feature-list > div, .service-category, .service-process-grid > li, .service-related-link')) {
      const siblings = [...item.parentElement.children];
      item.style.setProperty('--reveal-delay', (siblings.indexOf(item) % 3) * 65 + 'ms');
    }
    item.classList.add('scroll-reveal', 'scroll-pending');
    observer.observe(item);
  }

  document.addEventListener('focusin', event => {
    let item = event.target;
    while (item && item !== document.body) {
      if (item.classList.contains('scroll-reveal')) {
        item.classList.remove('scroll-pending');
        item.classList.add('scroll-immediate');
        observer.unobserve(item);
      }
      item = item.parentElement;
    }
  });

  motionPreference.addEventListener('change', () => {
    if (!motionPreference.matches) return;
    observer.disconnect();
    for (const item of revealItems) {
      item.classList.add('scroll-immediate');
      item.classList.remove('scroll-pending');
    }
  });
}

const heroVideo = document.querySelector('.hero-video');
if (heroVideo) {
  const videoToggle = document.querySelector('.hero-video-toggle');
  let playbackRequest = 0;

  function updateVideoControl() {
    const playing = !heroVideo.paused && !heroVideo.ended;
    videoToggle.textContent = playing ? 'Pause video' : 'Play video';
    videoToggle.setAttribute('aria-label', playing ? 'Pause background video' : 'Play background video');
  }

  async function playHeroVideo() {
    const request = ++playbackRequest;
    if (!heroVideo.getAttribute('src')) heroVideo.src = heroVideo.dataset.src;
    heroVideo.muted = true;
    try {
      await heroVideo.play();
      if (request !== playbackRequest) return;
    } catch {
      heroVideo.autoplay = false;
      heroVideo.pause();
      heroVideo.classList.remove('is-playing');
    }
    updateVideoControl();
  }

  function pauseHeroVideo() {
    playbackRequest++;
    heroVideo.pause();
    updateVideoControl();
  }

  heroVideo.addEventListener('playing', () => {
    heroVideo.classList.add('is-playing');
    updateVideoControl();
  });
  heroVideo.addEventListener('pause', updateVideoControl);
  heroVideo.addEventListener('error', () => {
    heroVideo.classList.remove('is-playing');
    updateVideoControl();
  });
  videoToggle.addEventListener('click', () => {
    if (heroVideo.paused) playHeroVideo();
    else pauseHeroVideo();
  });
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) {
      pauseHeroVideo();
      heroVideo.classList.remove('is-playing');
    }
  });

  videoToggle.hidden = false;
  if (motionPreference.matches) heroVideo.removeAttribute('autoplay');
  else playHeroVideo();
}

const statistics = document.querySelector('.statistics-grid, .wml-why__metrics');
if (statistics && 'IntersectionObserver' in window && !motionPreference.matches) {
  const counters = [...statistics.querySelectorAll('[data-stat-count]')];
  let animationFrame;

  function showFinalStatistics() {
    cancelAnimationFrame(animationFrame);
    counters.forEach(counter => { counter.textContent = counter.dataset.statCount; });
  }

  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    if (motionPreference.matches) return;
    const start = performance.now();
    function animate(now) {
      const progress = Math.min((now - start) / 1000, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      counters.forEach(counter => {
        counter.textContent = String(Math.round(Number(counter.dataset.statCount) * eased));
      });
      if (progress < 1) animationFrame = requestAnimationFrame(animate);
    }
    animationFrame = requestAnimationFrame(animate);
  }, { threshold: .25 });
  observer.observe(statistics);
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) {
      observer.disconnect();
      showFinalStatistics();
    }
  });
}

// Exclusive service exploration, with native details as the no-JavaScript fallback.
const divisionItems = [...document.querySelectorAll('.division-item')];
for (const item of divisionItems) {
  item.addEventListener('toggle', () => {
    if (!item.open) return;
    for (const other of divisionItems) if (other !== item) other.open = false;
  });
}

// Cinematic section reveals and gentle image depth; keep scrolling native.
const cinematicScenes = [...document.querySelectorAll('.home-story, .home-divisions, .why, .home-industry-section, .home-accreditation, .home-clients, .service-categories, .service-process, .about-capabilities')];
const cinematicFrames = [...document.querySelectorAll('.home-story .feature-photo, .home-industry-section .industry-stage')];
let sceneObserver;
function configureSectionMotion() {
  if (sceneObserver) sceneObserver.disconnect();
  for (const section of cinematicScenes) {
    section.classList.remove('scene-observed', 'scene-entered');
    const heading = section.querySelector('h2');
    if (heading) heading.classList.remove('scene-heading');
  }
  for (const frame of cinematicFrames) frame.classList.remove('scene-frame', 'scene-entered');
  if (motionPreference.matches || !('IntersectionObserver' in window)) return;
  sceneObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('scene-entered');
      sceneObserver.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
  for (const section of cinematicScenes) {
    section.classList.add('scene-observed');
    const heading = section.querySelector('h2');
    if (heading) heading.classList.add('scene-heading');
    sceneObserver.observe(section);
  }
  for (const frame of cinematicFrames) {
    frame.classList.add('scene-frame');
    sceneObserver.observe(frame);
  }
}
configureSectionMotion();
motionPreference.addEventListener('change', configureSectionMotion);

const depthPreference = matchMedia('(min-width: 991px) and (pointer: fine)');
const depthFrames = [...document.querySelectorAll('.home-story .feature-photo, .industry-stage-image')];
let depthAnimationFrame = 0;
function paintSectionDepth() {
  depthAnimationFrame = 0;
  if (document.hidden) return;
  for (const frame of depthFrames) {
    if (motionPreference.matches || !depthPreference.matches) {
      frame.style.removeProperty('--scene-offset');
      continue;
    }
    const bounds = frame.getBoundingClientRect();
    if (bounds.bottom < -80 || bounds.top > innerHeight + 80) continue;
    const progress = (innerHeight / 2 - (bounds.top + bounds.height / 2)) / innerHeight;
    frame.style.setProperty('--scene-offset', Math.max(-24, Math.min(24, progress * 36)).toFixed(1) + 'px');
  }
}
function queueSectionDepth() {
  if (!depthAnimationFrame) depthAnimationFrame = requestAnimationFrame(paintSectionDepth);
}
window.addEventListener('scroll', queueSectionDepth, { passive: true });
window.addEventListener('resize', queueSectionDepth, { passive: true });
motionPreference.addEventListener('change', queueSectionDepth);
depthPreference.addEventListener('change', queueSectionDepth);
queueSectionDepth();

// Keep every category available without JavaScript; enhance with local filtering.
const shop = document.querySelector('.shop-catalog');
if (shop) {
  const controls = shop.querySelector('.shop-controls');
  const search = controls.querySelector('input');
  const group = controls.querySelector('select');
  const cards = [...shop.querySelectorAll('[data-shop-group]')];
  const status = shop.querySelector('.shop-status');
  const empty = shop.querySelector('.shop-empty');
  function filterShop() {
    const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    for (const card of cards) {
      const title = card.querySelector('strong').textContent.toLowerCase();
      card.hidden = !words.every(word => title.includes(word)) || Boolean(group.value && card.dataset.shopGroup !== group.value);
    }
    const count = cards.filter(card => !card.hidden).length;
    status.textContent = `${count} of ${cards.length} product categories`;
    empty.hidden = count !== 0;
  }
  controls.hidden = false;
  status.hidden = false;
  controls.addEventListener('submit', event => event.preventDefault());
  controls.addEventListener('input', filterShop);
  controls.addEventListener('change', filterShop);
  controls.addEventListener('reset', () => {
    search.value = '';
    group.value = '';
    filterShop();
  });
  filterShop();
}

// Expand an industry within its current column so it stays under the pointer.
// The existing static layout remains the fallback on touch devices and mobile.
const industryHoverGrid = document.querySelector('.industry-showcase-grid');
if (industryHoverGrid) {
  const cards = [...industryHoverGrid.querySelectorAll('.industry-spotlight')];
  const hoverLayout = matchMedia('(min-width: 1101px) and (hover: hover) and (pointer: fine)');
  const originalFeature = cards.findIndex(card => card.classList.contains('industry-spotlight--feature'));
  let selected = Math.max(0, originalFeature);
  let columns = cards.map((_, index) => index === selected ? 0 : 1);
  let layoutHeight = 0;
  let resizeFrame = 0;

  function positionIndustryCards(index, reset = false) {
    if (!hoverLayout.matches || cards.length !== 3) return;
    const bounds = industryHoverGrid.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(industryHoverGrid).gap) || 24;
    const leftWidth = (bounds.width - gap) * 1.05 / 2.05;
    const widths = [leftWidth, bounds.width - gap - leftWidth];
    const side = reset ? 0 : columns[index];
    const remaining = cards.map((_, i) => i).filter(i => i !== index);
    selected = index;
    columns = cards.map((_, i) => i === index ? side : 1 - side);
    cards.forEach((card, i) => {
      const featured = i === selected;
      const column = columns[i];
      const lower = !featured && remaining.indexOf(i) === 1;
      card.style.setProperty('--industry-x', `${column === 0 ? 0 : leftWidth + gap}px`);
      card.style.setProperty('--industry-y', `${lower ? (layoutHeight + gap) / 2 : 0}px`);
      card.style.setProperty('--industry-width', `${widths[column]}px`);
      card.style.setProperty('--industry-height', `${featured ? layoutHeight : (layoutHeight - gap) / 2}px`);
      card.classList.toggle('industry-spotlight--feature', featured);
    });
  }

  function configureIndustryHover() {
    delete industryHoverGrid.dataset.hoverLayout;
    industryHoverGrid.style.removeProperty('height');
    cards.forEach((card, index) => {
      card.classList.toggle('industry-spotlight--feature', index === Math.max(0, originalFeature));
      ['--industry-x', '--industry-y', '--industry-width', '--industry-height'].forEach(property => card.style.removeProperty(property));
    });
    if (!hoverLayout.matches || cards.length !== 3) return;
    layoutHeight = industryHoverGrid.getBoundingClientRect().height;
    // Any sector can occupy the narrower compact column. Reserve enough room
    // for the longest existing summary before enabling the fixed-height layout.
    const gridBounds = industryHoverGrid.getBoundingClientRect();
    const gridGap = parseFloat(getComputedStyle(industryHoverGrid).gap) || 24;
    const compactWidth = (gridBounds.width - gridGap) / 2.05;
    cards.forEach(card => {
      const probe = card.cloneNode(true);
      probe.classList.remove('industry-spotlight--feature');
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = `position:fixed;left:-10000px;top:0;width:${compactWidth}px;visibility:hidden;pointer-events:none;transition:none;`;
      probe.querySelector('.industry-spotlight-photo').remove();
      probe.querySelector('.industry-spotlight-copy').style.gridColumn = '2';
      document.body.append(probe);
      layoutHeight = Math.max(layoutHeight, Math.ceil(probe.getBoundingClientRect().height) * 2 + gridGap);
      probe.remove();
    });
    industryHoverGrid.style.height = `${layoutHeight}px`;
    columns = cards.map((_, index) => index === Math.max(0, originalFeature) ? 0 : 1);
    positionIndustryCards(Math.max(0, originalFeature), true);
    industryHoverGrid.dataset.hoverLayout = 'ready';
  }

  cards.forEach((card, index) => {
    card.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch' && index !== selected) positionIndustryCards(index);
    });
    card.addEventListener('focusin', () => {
      if (index !== selected) positionIndustryCards(index);
    });
  });
  industryHoverGrid.addEventListener('pointerleave', () => {
    if (!industryHoverGrid.contains(document.activeElement)) positionIndustryCards(Math.max(0, originalFeature), true);
  });
  industryHoverGrid.addEventListener('focusout', event => {
    if (!industryHoverGrid.contains(event.relatedTarget) && !industryHoverGrid.matches(':hover')) {
      positionIndustryCards(Math.max(0, originalFeature), true);
    }
  });
  hoverLayout.addEventListener('change', configureIndustryHover);
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(configureIndustryHover);
  });
  configureIndustryHover();
}
