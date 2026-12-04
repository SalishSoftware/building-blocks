// Block "slideshow" 1.2.0: the page script.
// Every Slideshow block on the page (HTML from render.mjs) becomes a cross-fade: the incoming picture
// fades in while settling from slightly enlarged to full size. Previous / next buttons, swipe, arrow
// keys, and a "2 of 5" count. A slideshow with data-auto="seconds" turns by itself and gets a Pause
// button; others wait for the visitor. Never turns for visitors who ask for reduced motion.
// Without this file each slideshow stays a sideways strip that swipes and scrolls on its own.
// Load it only on pages where hasSlides() is true, as a file (no inline script).
(() => {
  const FADE_MS = 1000; // keep in step with the .is-fade transitions in block.css
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // Builds the ‹ 1 of 5 › bar under a slideshow, plus a Pause button if it turns by itself.
  function addNav(root, auto) {
    const nav = document.createElement('div');
    nav.className = 'slides-nav';
    const button = (cls, label, text) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.setAttribute('aria-label', label);
      b.textContent = text;
      nav.append(b);
      return b;
    };
    const prev = button('slides-prev', 'Previous picture', '‹');
    const status = document.createElement('span');
    status.className = 'slides-count';
    status.setAttribute('aria-live', 'polite');
    nav.append(status);
    const next = button('slides-next', 'Next picture', '›');
    let pause = null;
    if (auto) {
      pause = button('slides-pause', 'Pause slideshow', '❚❚');
      pause.setAttribute('aria-pressed', 'false');
      pause.hidden = true; // setup() shows it unless the visitor asks for reduced motion
    }
    root.append(nav);
    return { prev, next, status, pause };
  }

  function setup(root, track, { prev, next, pause, status, rotateMs }) {
    const slides = [...track.children];
    if (slides.length < 2) return;
    let current = 0;
    let leaveTimer = 0;

    // The cross-fade stacks every slide in one spot, so the browser counts them all as on screen and
    // loading="lazy" stops holding them back: a 12-picture slideshow downloaded all 12 at once
    // (1.1 MB on a phone). So before stacking, park each later picture's address in data- attributes
    // (removing src also cancels a download already started) and load it just before it shows.
    for (const img of slides.slice(1).map((s) => s.querySelector('img'))) {
      if (!img || (img.complete && img.naturalWidth)) continue;
      if (img.hasAttribute('srcset')) { img.dataset.srcset = img.getAttribute('srcset'); img.removeAttribute('srcset'); }
      if (img.hasAttribute('src')) { img.dataset.src = img.getAttribute('src'); img.removeAttribute('src'); }
    }
    const load = (slide) => {
      const img = slide?.querySelector('img');
      if (!img) return;
      if (img.dataset.srcset) { img.srcset = img.dataset.srcset; delete img.dataset.srcset; }
      if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
    };
    const at = (direction) => slides[(current + direction + slides.length) % slides.length];

    // Only the showing picture can be reached by Tab or a screen reader.
    const mark = () => {
      slides.forEach((s, i) => { s.inert = i !== current; });
      if (status) status.textContent = `${current + 1} of ${slides.length}`;
    };
    root.classList.add('is-fade');
    // A visitor reaching for the buttons will likely want the next picture (or the one before).
    root.addEventListener('pointerenter', () => load(at(1)));
    root.addEventListener('focusin', () => { load(at(1)); load(at(-1)); });
    slides[0].classList.add('is-active');
    mark();

    const show = (index) => {
      const nextIndex = (index + slides.length) % slides.length;
      if (nextIndex === current) return;
      const old = slides[current];
      current = nextIndex;
      clearTimeout(leaveTimer);
      slides.forEach((s) => s.classList.remove('is-leaving'));
      old.classList.remove('is-active');
      old.classList.add('is-leaving'); // fades out at full size underneath the new one
      slides[current].classList.add('is-active');
      leaveTimer = setTimeout(() => old.classList.remove('is-leaving'), FADE_MS);
      mark();
      load(at(1)); // get the following picture ready
    };
    // Wait (briefly) for the next picture so it never fades in blank.
    const step = (direction) => {
      const slide = at(direction);
      load(slide);
      const img = slide.querySelector('img');
      const ready = img && !img.complete ? Promise.race([img.decode(), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve();
      ready.catch(() => {}).then(() => show(current + direction));
    };

    // Turning by itself stops while the pointer or keyboard focus is on the slideshow, while the tab
    // is hidden, after the visitor presses Pause, and never starts under reduced motion.
    let timer = 0;
    let paused = false;
    let hovered = false;
    let focused = false;
    const stop = () => { clearInterval(timer); timer = 0; };
    const start = () => {
      stop();
      if (!pause || paused || hovered || focused || document.hidden || reduceMotion.matches) return;
      timer = setInterval(() => step(1), rotateMs);
    };
    const setPaused = (value) => {
      paused = value;
      pause.setAttribute('aria-pressed', String(paused));
      pause.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
      pause.textContent = paused ? '▶' : '❚❚';
      start();
    };

    if (pause && !reduceMotion.matches) {
      pause.hidden = false;
      pause.addEventListener('click', () => setPaused(!paused));
      root.addEventListener('mouseenter', () => { hovered = true; stop(); });
      root.addEventListener('mouseleave', () => { hovered = false; start(); });
      // Keyboard focus only: a mouse click on Play or › leaves focus on the button, and that
      // shouldn't hold the slideshow still.
      root.addEventListener('focusin', (e) => {
        if (e.target.matches(':focus-visible')) { focused = true; stop(); }
      });
      root.addEventListener('focusout', (e) => {
        if (!root.contains(e.relatedTarget)) { focused = false; start(); }
      });
      document.addEventListener('visibilitychange', start);
      reduceMotion.addEventListener('change', () => { if (reduceMotion.matches) setPaused(true); });
      start();
    }

    const go = (direction) => { step(direction); start(); };
    prev?.addEventListener('click', () => go(-1));
    next?.addEventListener('click', () => go(1));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    });

    // Swipe: a sideways drag of 40 px or more changes the picture and doesn't follow a link.
    // Up-and-down drags still scroll the page (touch-action: pan-y in block.css).
    let downX = null;
    let downY = 0;
    let swiped = false;
    track.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; swiped = false; });
    track.addEventListener('pointerup', (e) => {
      if (downX === null) return;
      const dx = e.clientX - downX;
      const dy = e.clientY - downY;
      downX = null;
      if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) { swiped = true; go(dx < 0 ? 1 : -1); }
    });
    track.addEventListener('pointercancel', () => { downX = null; });
    track.addEventListener('click', (e) => { if (swiped) { e.preventDefault(); swiped = false; } }, true);
    // Stop the browser's own image drag so a mouse swipe works too.
    track.addEventListener('dragstart', (e) => e.preventDefault());
  }

  for (const root of document.querySelectorAll('.slides')) {
    const track = root.querySelector('.slides-track');
    if (!track || track.children.length < 2) continue;
    const seconds = parseInt(root.dataset.auto, 10);
    const auto = seconds > 0;
    setup(root, track, { ...addNav(root, auto), rotateMs: Math.min(10, Math.max(3, seconds || 5)) * 1000 });
  }
})();
