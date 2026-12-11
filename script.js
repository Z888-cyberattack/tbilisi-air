/* ═══════════════════════════════════════════════════════════
   რას ვსუნთქავთ? — script.js (v3, ერთი ფაილი ყველა გვერდისთვის)

   წესი: თითოეული ფუნქცია ჯერ ამოწმებს, არის თუ არა მისი ელემენტი
   გვერდზე. თუ არ არის, უბრალოდ ჩერდება (return) — შეცდომის გარეშე.

   შინაარსი:
   0.  დამხმარე ფუნქციები
   1.  ნავიგაცია: ფონი სქროლისას + პროგრესის ზოლი
   2.  მობილური მენიუ (hamburger)
   3.  გვერდებს შორის გადასვლა (fade-out → fade-in)
   4.  სექციების გამოჩენა სქროლისას (stagger)
   5.  count-up ციფრები
   6.  მთავარი hero: სათაური ასოებად, ნაწილაკები, სმოგის სლაიდერი
   7.  ფოტოები: დამალვა (თუ ფაილი არ არის) + zoom სქროლისას + parallax
   8.  sticky scrollytelling
   9.  სიგარეტის კალკულატორი
   10. ქვიზი
   11. flip ბარათები
   12. ჩეკლისტი „ჩემი პირობა“
   ═══════════════════════════════════════════════════════════ */

// ჩართული აქვს თუ არა მომხმარებელს „ნაკლები მოძრაობა“?
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


/* ━━ 0. დამხმარე ფუნქციები ━━ */

// რიცხვის ფორმატირება: ათწილადები + მძიმეები ათასებში (855002 → "855,002")
function formatNumber(value, decimals = 0, useSeparator = false) {
  const fixed = value.toFixed(decimals);
  if (!useSeparator) return fixed;
  const [int, dec] = fixed.split('.');
  const withCommas = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return dec ? withCommas + '.' + dec : withCommas;
}

// easing ფუნქციები (t: 0 → 1)
const easeOutExpo = t => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

// რიცხვის გლუვი ცვლილება from → to. აბრუნებს ფუნქციას, რომელიც ანიმაციას აჩერებს.
function tween(from, to, duration, onUpdate, ease = easeOutCubic) {
  if (reduceMotion || duration === 0) { onUpdate(to); return () => {}; }
  const start = performance.now();
  let frameId;
  function frame(now) {
    const t = Math.min((now - start) / duration, 1);
    onUpdate(from + (to - from) * ease(t));
    if (t < 1) frameId = requestAnimationFrame(frame);
  }
  frameId = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(frameId);
}

// ელემენტი-რიცხვი, რომელიც ახალ მნიშვნელობაზე ყოველთვის გლუვად გადადის
function animatedNumber(el, { decimals = 0, separator = false, duration = 700 } = {}) {
  let current = parseFloat(el.textContent.replace(/,/g, '')) || 0;
  let stop = () => {};
  return function set(target, dec = decimals) {
    stop();
    stop = tween(current, target, duration, v => {
      current = v;
      el.textContent = formatNumber(v, dec, separator);
    });
  };
}

// range-ის შევსების პროცენტი (0–100)
function rangePercent(input) {
  const min = Number(input.min), max = Number(input.max);
  return ((input.value - min) / (max - min)) * 100;
}

// სქროლის ერთი საერთო დამმუშავებელი: ყველა ფუნქცია მაქსიმუმ ერთხელ ეშვება კადრში
const scrollTasks = [];
let scrollQueued = false;
function onScroll(task) {
  scrollTasks.push(task);
  task();                                   // პირველად მაშინვე
}
function runScrollTasks() {
  scrollTasks.forEach(task => task());
  scrollQueued = false;
}
function queueScroll() {
  if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(runScrollTasks); }
}
window.addEventListener('scroll', queueScroll, { passive: true });
window.addEventListener('resize', queueScroll);


/* ━━ 1. ნავიგაცია: ბუნდოვანი ფონი სქროლისას + პროგრესის ზოლი ━━ */
(function navigation() {
  const nav = document.querySelector('.nav');
  const bar = document.querySelector('.progress__bar');
  if (!nav && !bar) return;

  onScroll(() => {
    if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 24);
    if (bar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
      bar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
  });
})();


/* ━━ 2. მობილური მენიუ ━━
   Esc ხურავს, Tab-ით ფოკუსი მენიუს შიგნით რჩება, ფოკუსი ბრუნდება ღილაკზე. */
(function mobileMenu() {
  const burger = document.querySelector('.burger');
  const menu = document.getElementById('menu');
  if (!burger || !menu) return;

  const links = [...menu.querySelectorAll('a')];
  links.forEach((link, i) => link.style.setProperty('--i', i));   // stagger
  menu.inert = true;                         // დახურული მენიუ კლავიატურისთვის „არ არსებობს“

  function setOpen(open, returnFocus = false) {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'მენიუს დახურვა' : 'მენიუს გახსნა');
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    document.documentElement.classList.toggle('menu-open', open);
    if (open) setTimeout(() => links[0].focus({ preventScroll: true }), reduceMotion ? 0 : 350);
    else if (returnFocus) burger.focus();
  }

  burger.addEventListener('click', () => {
    const isOpen = burger.getAttribute('aria-expanded') === 'true';
    setOpen(!isOpen, isOpen);
  });

  document.addEventListener('keydown', e => {
    if (!menu.classList.contains('is-open')) return;
    if (e.key === 'Escape') { setOpen(false, true); return; }
    if (e.key === 'Tab') {                   // focus trap: ღილაკი + მენიუს ბმულები
      const items = [burger, ...links];
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // ეკრანი ფართოვდება → მენიუ იხურება
  window.matchMedia('(min-width: 1181px)').addEventListener('change', e => {
    if (e.matches) setOpen(false);
  });
})();


/* ━━ 3. გვერდებს შორის გადასვლა ━━
   შიდა ბმულზე დაჭერისას: ჯერ fade-out, მერე გადასვლა. ახალი გვერდი CSS-ით fade-in-ით ჩნდება. */
(function pageTransitions() {
  if (reduceMotion) return;

  document.addEventListener('click', e => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;

    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;                         // გარე ბმული
    if (url.pathname === location.pathname && url.hash) return;         // იგივე გვერდის #ღუზა
    if (url.pathname === location.pathname && url.search === location.search) return;

    e.preventDefault();
    document.body.classList.add('is-leaving');
    setTimeout(() => { location.href = url.href; }, 280);
  });

  // „უკან“ ღილაკით დაბრუნებისას ბრაუზერი ძველ მდგომარეობას აჩვენებს — fade-out ვაუქმებთ
  window.addEventListener('pageshow', e => {
    if (e.persisted) document.body.classList.remove('is-leaving');
  });
})();


/* ━━ 4. სექციების გამოჩენა სქროლისას (IntersectionObserver + stagger) ━━ */
(function reveal() {
  // ჯგუფში (data-stagger) თითოეულ ელემენტს ვაძლევთ რიგით ნომერს --i
  document.querySelectorAll('[data-stagger]').forEach(group => {
    group.querySelectorAll(':scope > .rv').forEach((el, i) => el.style.setProperty('--i', i));
  });

  const items = document.querySelectorAll('.rv');
  if (!items.length) return;

  if (reduceMotion || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('is-in'));
    return;
  }

  // ანიმაციის შემდეგ .rv-ს ვაშორებთ: hover-ის ანიმაციებს დაგვიანება აღარ ექნება
  function cleanUp(el) {
    el.addEventListener('transitionend', function done(e) {
      if (e.target !== el || e.propertyName !== 'transform') return;
      el.classList.remove('rv');
      el.style.removeProperty('--i');
      el.removeEventListener('transitionend', done);
    });
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');   // .is-in რჩება (ზოლები, კვადრატები მას იყენებს)
      cleanUp(entry.target);
      observer.unobserve(entry.target);      // მხოლოდ ერთხელ
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

  items.forEach(el => observer.observe(el));
})();


/* ━━ 5. Count-up: ციფრები 0-დან თავის მნიშვნელობამდე (easeOutExpo, ერთხელ) ━━
   HTML-ში: <span class="count" data-target="855002" data-sep="," data-decimals="0"> */
(function countUp() {
  const counters = document.querySelectorAll('.count');
  if (!counters.length || reduceMotion || !('IntersectionObserver' in window)) return;

  const render = (el, value) => {
    el.textContent = formatNumber(value, Number(el.dataset.decimals || 0), el.dataset.sep === ',');
  };

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      tween(0, parseFloat(el.dataset.target), 2200, v => render(el, v), easeOutExpo);
      observer.unobserve(el);
    });
  }, { threshold: 0.5 });

  counters.forEach(el => {
    render(el, 0);                           // ვიწყებთ 0-დან
    observer.observe(el);
  });
})();


/* ━━ 6. მთავარი hero ━━ */

// 6a. სათაური ასოებად (თითოეული ასო ცალკე ჩნდება)
(function splitTitle() {
  const title = document.querySelector('.hero__title');
  if (!title || reduceMotion) return;

  const text = title.textContent.trim();
  title.setAttribute('aria-label', text);   // ეკრანის წამკითხველი მთლიან ტექსტს კითხულობს
  title.textContent = '';
  let i = 0;
  text.split(' ').forEach((word, w, words) => {
    const wordEl = document.createElement('span');
    wordEl.className = 'word';
    wordEl.setAttribute('aria-hidden', 'true');
    [...word].forEach(ch => {
      const charEl = document.createElement('span');
      charEl.className = 'char';
      charEl.textContent = ch;
      charEl.style.setProperty('--i', i++);
      wordEl.appendChild(charEl);
    });
    title.appendChild(wordEl);
    if (w < words.length - 1) title.appendChild(document.createTextNode(' '));
  });
})();

// 6b. ნაწილაკები (canvas) + სმოგის სლაიდერი
(function heroParticles() {
  const canvas = document.getElementById('particles');
  const range = document.getElementById('airRange');
  if (!canvas || !range) return;

  const ctx = canvas.getContext('2d');
  const smog = document.getElementById('smog');
  const track = range.closest('.air__track');
  const ticks = [...track.querySelectorAll('.air__tick')];
  const readout = document.getElementById('airReadout');
  const placeEl = document.getElementById('airPlace');
  const stopButtons = document.querySelectorAll('.air__stops button');

  // სამი გაჩერება (ციფრები დავალებიდან)
  const STOPS = [
    { place: 'WHO-ს ნორმა',     value: 5,    cigs: 0.2, level: 'good' },
    { place: 'თბილისი, ქუჩა',   value: 20,   cigs: 0.9, level: 'bad'  },
    { place: 'თბილისური სახლი', value: 53.7, cigs: 2.4, level: 'bad'  }
  ];
  const MAX_VALUE = 53.7;

  const setValue = animatedNumber(document.getElementById('airValue'), { duration: 900 });
  const setCigs = animatedNumber(document.getElementById('airCigs'), { decimals: 1, duration: 900 });

  // სიღრმის სამი ფენა: შორი (პატარა, მკრთალი, ნელი) → ახლო (დიდი, ბუნდოვანი, სწრაფი)
  const LAYERS = [
    { depth: 0.25, share: 0.55, size: [0.5, 1.2], alpha: [0.2, 0.45], soft: false },
    { depth: 0.6,  share: 0.35, size: [1.0, 2.2], alpha: [0.35, 0.7], soft: false },
    { depth: 1.0,  share: 0.10, size: [3.5, 8.0], alpha: [0.08, 0.22], soft: true }
  ];

  // წინასწარ დახატული ნაწილაკები (sprites): drawImage ბევრად სწრაფია, ვიდრე ყოველ კადრში blur
  function makeSprite(color, soft) {
    const size = 64, c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, color);
    grad.addColorStop(soft ? 0.15 : 0.55, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }
  const SPRITES = {
    light: { sharp: makeSprite('#F4F2EE', false), soft: makeSprite('#F4F2EE', true) },
    smog:  { sharp: makeSprite('#D95F27', false), soft: makeSprite('#D95F27', true) }
  };

  let width = 0, height = 0;
  let particles = [];
  let targetCount = 0;
  let level = 0, shownLevel = 0;                 // 0 (სუფთა) → 1 (ყველაზე ბინძური)
  let mouseX = 0, mouseY = 0, camX = 0, camY = 0;
  let running = false;
  let currentStop = -1;

  const rand = (a, b) => a + Math.random() * (b - a);

  function pickLayer() {
    const r = Math.random();
    let acc = 0;
    for (const layer of LAYERS) { acc += layer.share; if (r <= acc) return layer; }
    return LAYERS[0];
  }

  function createParticle() {
    const layer = pickLayer();
    return {
      layer,
      x: Math.random() * width,
      y: Math.random() * height,
      r: rand(...layer.size),
      vx: (Math.random() - 0.5) * 0.25 * layer.depth,
      vy: -(0.05 + Math.random() * 0.25) * layer.depth,   // ნელა მიცურავს ზემოთ
      alpha: rand(...layer.alpha),
      phase: Math.random() * Math.PI * 2,
      warm: Math.random()                                  // რამდენად „ნარინჯისფერი“ იქნება
    };
  }

  // ნაწილაკების რაოდენობა მნიშვნელობის (µg/m³) პროპორციულია
  function countFor(value) {
    const density = (width * height) / (1440 * 900);
    return Math.round(value * 22 * density);
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    targetCount = countFor(STOPS[Math.max(currentStop, 0)].value);
    if (reduceMotion) drawStatic();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      const orange = p.warm < shownLevel * 0.7;
      const sprite = SPRITES[orange ? 'smog' : 'light'][p.layer.soft ? 'soft' : 'sharp'];
      const x = p.x + camX * p.layer.depth * 24;       // parallax: ახლო ფენა მაუსს მეტად მიჰყვება
      const y = p.y + camY * p.layer.depth * 16;
      ctx.globalAlpha = p.alpha;
      ctx.drawImage(sprite, x - p.r, y - p.r, p.r * 2, p.r * 2);
    }
    ctx.globalAlpha = 1;
  }

  function step() {
    shownLevel += (level - shownLevel) * 0.03;
    camX += (mouseX - camX) * 0.05;
    camY += (mouseY - camY) * 0.05;

    // რაოდენობა თანდათან უახლოვდება სამიზნეს
    const diff = targetCount - particles.length;
    if (diff > 0) for (let i = 0; i < Math.min(diff, 14); i++) particles.push(createParticle());
    if (diff < 0) particles.splice(0, Math.min(-diff, 14));

    for (const p of particles) {
      p.phase += 0.01;
      p.x += p.vx + Math.sin(p.phase) * 0.12 * p.layer.depth;
      p.y += p.vy;
      if (p.y < -10) p.y = height + 10;               // კიდიდან გასულს მეორე მხრიდან ვაბრუნებთ
      if (p.x < -10) p.x = width + 10;
      if (p.x > width + 10) p.x = -10;
    }
    draw();
    if (running) requestAnimationFrame(step);
  }

  // „ნაკლები მოძრაობის“ რეჟიმი: მხოლოდ ერთი სტატიკური კადრი
  function drawStatic() {
    shownLevel = level;
    while (particles.length < targetCount) particles.push(createParticle());
    particles.length = targetCount;
    draw();
  }

  function setStop(index) {
    if (index === currentStop) return;
    currentStop = index;
    const stop = STOPS[index];
    targetCount = countFor(stop.value);
    level = stop.value / MAX_VALUE;

    // სმოგის ფენა: WHO-ზე 0, სახლში მაქსიმუმი (CSS transition-ით გლუვად)
    smog.style.opacity = ((stop.value - STOPS[0].value) / (MAX_VALUE - STOPS[0].value) * 0.8).toFixed(2);

    placeEl.textContent = stop.place;
    setValue(stop.value, Number.isInteger(stop.value) ? 0 : 1);
    setCigs(stop.cigs);
    readout.dataset.level = stop.level;
    range.setAttribute('aria-valuetext', `${stop.place}: ${stop.value} µg/m³, ≈ ${stop.cigs} სიგარეტი დღეში`);

    track.style.setProperty('--fill-scale', rangePercent(range) / 100);
    ticks.forEach((tick, i) => tick.classList.toggle('is-reached', i <= index));
    stopButtons.forEach((btn, i) => btn.classList.toggle('is-active', i === index));

    if (reduceMotion) drawStatic();
  }

  range.addEventListener('input', () => setStop(Number(range.value)));
  stopButtons.forEach(btn => btn.addEventListener('click', () => {
    range.value = btn.dataset.stop;
    setStop(Number(range.value));
  }));

  // მაუსის მოძრაობა → მსუბუქი parallax (-1 … 1)
  if (!reduceMotion) {
    window.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  window.addEventListener('resize', resize);
  resize();
  setStop(Number(range.value));

  // ანიმაცია მუშაობს მხოლოდ მაშინ, როცა hero ეკრანზე ჩანს და ჩანართი აქტიურია
  if (!reduceMotion) {
    let heroVisible = true;
    const sync = () => {
      const shouldRun = heroVisible && !document.hidden;
      if (shouldRun && !running) { running = true; requestAnimationFrame(step); }
      if (!shouldRun) running = false;
    };
    new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; sync(); }).observe(canvas);
    document.addEventListener('visibilitychange', sync);
  }
})();


/* ━━ 7. ფოტოები ━━ */
(function photos() {
  const figures = [...document.querySelectorAll('.photo')];
  const numbers = [...document.querySelectorAll('[data-parallax]')];
  if (!figures.length && !numbers.length) return;

  // 7a. თუ ფოტოს ფაილი არ არსებობს, მთელ ბლოკს ვმალავთ
  figures.forEach(figure => {
    const img = figure.querySelector('img');
    if (!img) return;
    const hide = () => { figure.hidden = true; };
    if (img.complete && img.naturalWidth === 0) hide();   // შეცდომა შეიძლება უკვე მოხდა
    img.addEventListener('error', hide);
  });

  if (reduceMotion) return;

  // 7b. სქროლისას ფოტო ნელა „უკან იხევს“ (scale 1.1 → 1),
  //     hero-ს კონტურული ნომერი კი ტექსტზე ნელა მოძრაობს (parallax)
  onScroll(() => {
    const vh = window.innerHeight;
    figures.forEach(figure => {
      if (figure.hidden) return;
      const img = figure.querySelector('img');
      const rect = figure.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > vh) return;        // ეკრანს გარეთაა
      // progress: 0 (ქვედა კიდიდან შემოდის) → 1 (შუაშია)
      const progress = Math.min(Math.max((vh - rect.top) / (vh * 0.5 + rect.height * 0.5), 0), 1);
      img.style.transform = `scale(${(1.1 - 0.1 * progress).toFixed(4)})`;
    });
    if (window.scrollY < vh * 1.5) {
      numbers.forEach(el => {
        const y = window.scrollY * Number(el.dataset.parallax);
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      });
    }
  });
})();


/* ━━ 8. Sticky scrollytelling: აქტიური ნაბიჯი ━━
   აქტიურია ბოლო ნაბიჯი, რომლის ზედა კიდემ ეკრანის 55% გადაკვეთა. */
(function scrolly() {
  const steps = [...document.querySelectorAll('.step')];
  if (!steps.length) return;
  let active = -1;

  onScroll(() => {
    const line = window.innerHeight * 0.55;
    let index = 0;
    steps.forEach((step, i) => { if (step.getBoundingClientRect().top < line) index = i; });
    if (index !== active) {
      active = index;
      steps.forEach((s, i) => s.classList.toggle('is-active', i === index));
    }
  });
})();


/* ━━ 9. სიგარეტის კალკულატორი ━━
   ქუჩა = წლები × 332, სახლი = წლები × 840 (სიგარეტი)
   კოლოფი = სიგარეტი / 20 */
(function calculator() {
  const yearsRange = document.getElementById('yearsRange');
  if (!yearsRange) return;

  const yearsOut = document.getElementById('yearsOut');
  const scaleNote = document.getElementById('packScale');
  const iconBox = document.getElementById('packIcons');
  const toggle = document.querySelector('.toggle');
  const modeButtons = document.querySelectorAll('.toggle__btn');

  const setCigs = animatedNumber(document.getElementById('cigsOut'), { separator: true, duration: 600 });
  const setPacks = animatedNumber(document.getElementById('packsOut'), { separator: true, duration: 600 });

  const PER_YEAR = { street: 332, home: 840 };
  const BIG_THRESHOLD = 150;                 // ამაზე მეტ კოლოფზე: 1 აიქონი = 10 კოლოფი

  let mode = 'street';
  let currentUnit = null;

  function update() {
    const years = Number(yearsRange.value);
    const cigs = years * PER_YEAR[mode];
    const packs = cigs / 20;

    yearsOut.textContent = years;
    setCigs(cigs);
    setPacks(packs, Number.isInteger(packs) ? 0 : 1);
    yearsRange.style.setProperty('--fill', rangePercent(yearsRange) + '%');

    // აიქონები
    const unit = packs > BIG_THRESHOLD ? 10 : 1;
    const iconCount = Math.max(1, Math.round(packs / unit));
    scaleNote.textContent = `1 აიქონი = ${unit} კოლოფი`;

    if (unit !== currentUnit) { iconBox.innerHTML = ''; currentUnit = unit; }  // მასშტაბი შეიცვალა

    const existing = iconBox.children.length;
    for (let i = existing; i < iconCount; i++) {       // ახალი აიქონები stagger-ით
      const pack = document.createElement('span');
      pack.className = 'pack is-new';
      pack.style.animationDelay = Math.min((i - existing) * 10, 700) + 'ms';
      iconBox.appendChild(pack);
    }
    while (iconBox.children.length > iconCount) iconBox.lastElementChild.remove();
  }

  yearsRange.addEventListener('input', update);
  modeButtons.forEach(btn => btn.addEventListener('click', () => {
    mode = btn.dataset.mode;
    toggle.dataset.mode = mode;               // CSS: ფონი გადაცურავს
    modeButtons.forEach(b => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    update();
  }));

  update();
})();


/* ━━ 10. ქვიზი: სად არის ჰაერი უფრო ბინძური? ━━ */
(function quiz() {
  const buttons = document.querySelectorAll('.quiz__btn');
  if (!buttons.length) return;

  const feedback = document.getElementById('quizFeedback');
  const revealBox = document.getElementById('quizReveal');
  const bar = document.getElementById('quizBar');
  const barNum = document.getElementById('quizBarNum');
  const CORRECT = 'home';

  buttons.forEach(btn => btn.addEventListener('click', () => {
    const isCorrect = btn.dataset.answer === CORRECT;

    buttons.forEach(b => {
      b.disabled = true;
      if (b.dataset.answer === CORRECT) b.classList.add('is-correct');
    });
    if (!isCorrect) btn.classList.add('is-wrong');

    feedback.textContent = isCorrect ? 'სწორია!' : 'ბევრს ასე ჰგონია, მაგრამ…';
    feedback.className = 'quiz__feedback ' + (isCorrect ? 'is-correct' : 'is-wrong');

    // ზოლი 0 → 58%: ჯერ ვაჩენთ, შემდეგ კადრში ვავსებთ (რომ transition იმუშაოს)
    bar.classList.add('is-shown');
    barNum.textContent = reduceMotion ? '58' : '0';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      bar.classList.add('is-filled');
      setTimeout(() => tween(0, 58, 1600, v => { barNum.textContent = Math.round(v); }, easeOutExpo), 350);
    }));

    revealBox.classList.add('is-open');      // ტექსტი და ჩარტი იხსნება

    // კლავიატურის ფოკუსი გადადის პასუხზე
    feedback.setAttribute('tabindex', '-1');
    feedback.focus({ preventScroll: true });
  }));
})();


/* ━━ 11. Flip ბარათები (<button>-ებია: Enter და Space თავისით მუშაობს) ━━ */
(function flipCards() {
  const cards = document.querySelectorAll('.flip');
  if (!cards.length) return;

  cards.forEach(card => {
    let timer;
    card.addEventListener('click', () => {
      const flipped = card.classList.toggle('is-flipped');
      card.setAttribute('aria-pressed', String(flipped));

      // ჩრდილისა და ნათების ანიმაცია ბრუნვის დროს
      card.classList.remove('is-turning');
      void card.offsetWidth;                 // ანიმაციის თავიდან დაწყების ხრიკი
      card.classList.add('is-turning');
      clearTimeout(timer);
      timer = setTimeout(() => card.classList.remove('is-turning'), 1000);
    });
  });
})();


/* ━━ 12. ჩეკლისტი „ჩემი პირობა“ ━━ */
(function pledges() {
  const inputs = [...document.querySelectorAll('.pledge__input')];
  if (!inputs.length) return;

  const fill = document.getElementById('pledgeFill');
  const count = document.getElementById('pledgeCount');
  const doneMsg = document.querySelector('.pledge-done__msg');

  function update() {
    const checked = inputs.filter(i => i.checked).length;
    const complete = checked === inputs.length;
    fill.style.transform = `scaleX(${checked / inputs.length})`;
    count.textContent = `${checked}/${inputs.length}`;
    count.dataset.complete = String(complete);
    doneMsg.hidden = !complete;              // aria-live არე: ეკრანის წამკითხველი წაიკითხავს
  }

  inputs.forEach(input => {
    input.addEventListener('change', update);
    // Space checkbox-ს თავისით რთავს; Enter-საც ვამატებთ
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); input.click(); }
    });
  });
  update();
})();
