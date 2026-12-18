// Page choreography: GSAP + ScrollTrigger for scroll-linked 3D reveals,
// Motion (Framer Motion's engine for the DOM) for springy micro-interactions.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { animate, inView, stagger } from 'motion';

export function splitChars(el) {
  const text = el.textContent;
  el.setAttribute('aria-label', text);
  el.textContent = '';
  for (const ch of text) {
    const s = document.createElement('span');
    s.className = 'ch';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = ch === ' ' ? '\u00a0' : ch;
    el.appendChild(s);
  }
  return el.querySelectorAll('.ch');
}

function splitWords(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words.map((w) => `<span class="word" aria-hidden="true">${w}</span>`).join(' ');
  return el.querySelectorAll('.word');
}

export function revealHero(reduced) {
  const chars = [];
  document.querySelectorAll('.names .split').forEach((el) => chars.push(...splitChars(el)));
  const tl = gsap.timeline({ delay: reduced ? 0 : 0.5 });
  tl.fromTo(chars,
    { opacity: 0, yPercent: 70, rotateX: -95, rotateZ: -6, filter: 'blur(8px)' },
    { opacity: 1, yPercent: 0, rotateX: 0, rotateZ: 0, filter: 'blur(0px)', duration: 1.4, ease: 'expo.out', stagger: 0.07 })
    .fromTo('.names .amp', { opacity: 0, scale: 0.3, rotate: -40 }, { opacity: 1, scale: 1, rotate: 0, duration: 1.2, ease: 'back.out(2)' }, 0.45)
    .fromTo('.hero .reveal-up', { opacity: 0, y: 24, rotateX: -50 }, { opacity: 1, y: 0, rotateX: 0, duration: 1.1, stagger: 0.12, ease: 'power3.out' }, 0.8)
    .fromTo('.hero-date span', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: 'power2.out' }, 1.0)
    .fromTo('.hero-date i', { scale: 0, rotate: 0 }, { scale: 1, rotate: 45, duration: 0.6, stagger: 0.1, ease: 'back.out(3)' }, 1.2)
    .fromTo('.scroll-cue', { opacity: 0 }, { opacity: 1, duration: 1 }, 1.6);

  // hero gently recedes into depth as you scroll away
  gsap.to('.hero > :not(.scroll-cue)', {
    yPercent: -18, opacity: 0.15, rotateX: 18, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
}

function sectionReveals(reduced) {
  // eyebrows & titles: letter-by-letter rise (Motion inView)
  document.querySelectorAll('.panel > .eyebrow, .panel > .title').forEach((el) => {
    const chars = splitChars(el);
    el.style.opacity = 1;
    chars.forEach((c) => { c.style.opacity = 0; });
    inView(el, () => {
      animate(chars, { opacity: [0, 1], y: [18, 0], rotateX: [-80, 0] }, { duration: reduced ? 0.3 : 0.9, delay: stagger(0.035), ease: [0.16, 1, 0.3, 1] });
    }, { amount: 0.6 });
  });

  // paper cards swing up out of the page like a pop-up card
  gsap.utils.toArray('.paper').forEach((card) => {
    gsap.fromTo(card,
      { rotateX: reduced ? 0 : 58, y: 80, z: -160, opacity: 0, transformOrigin: '50% 100%' },
      { rotateX: 0, y: 0, z: 0, opacity: 1, ease: 'power2.out',
        scrollTrigger: { trigger: card, start: 'top 98%', end: 'top 55%', scrub: reduced ? false : 1, toggleActions: 'play none none reverse' } });
  });

  // quote: words fade up in sequence
  document.querySelectorAll('.quote .lines').forEach((p, i) => {
    const words = splitWords(p);
    gsap.fromTo(words, { opacity: 0.08, y: 10, filter: 'blur(4px)' }, {
      opacity: 1, y: 0, filter: 'blur(0px)', stagger: 0.06, ease: 'power2.out',
      scrollTrigger: { trigger: p, start: 'top 85%', end: 'top 55%', scrub: reduced ? false : 1, toggleActions: 'play none none reverse' },
    });
    void i;
  });

  // countdown tiles fan out in 3D
  gsap.fromTo('.countdown .unit', { rotateY: -90, opacity: 0, z: -100 }, {
    rotateY: 0, opacity: 1, z: 0, stagger: 0.12, duration: 1.1, ease: 'back.out(1.4)',
    scrollTrigger: { trigger: '.countdown', start: 'top 85%' },
  });

  // date medallions spin in like coins
  gsap.utils.toArray('.event-date').forEach((m) => {
    gsap.fromTo(m, { rotateY: 540, scale: 0.4, opacity: 0 }, {
      rotateY: 0, scale: 1, opacity: 1, duration: 1.6, ease: 'power3.out',
      scrollTrigger: { trigger: m, start: 'top 88%' },
    });
  });

  gsap.utils.toArray('.divider i').forEach((l) => {
    gsap.fromTo(l, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: l, start: 'top 85%' } });
  });
  gsap.fromTo('.divider svg', { rotate: -180, scale: 0 }, { rotate: 0, scale: 1, duration: 1.2, ease: 'back.out(2)', scrollTrigger: { trigger: '.divider', start: 'top 85%' } });

  // closing names write in
  const closing = splitChars(document.querySelector('.closing-names'));
  gsap.fromTo(closing, { opacity: 0, y: 30, rotateX: -90 }, {
    opacity: 1, y: 0, rotateX: 0, stagger: 0.05, duration: 1.2, ease: 'expo.out',
    scrollTrigger: { trigger: '.closing', start: 'top 70%' },
  });
  gsap.fromTo(['.closing-line', '.closing-date'], { opacity: 0, y: 20 }, {
    opacity: 1, y: 0, stagger: 0.2, duration: 1, ease: 'power2.out', scrollTrigger: { trigger: '.closing', start: 'top 75%' },
  });
}

function tilt(reduced) {
  if (reduced) return;
  // Pointer tilt on mouse; slow scroll-driven tilt on touch so phones feel the same depth.
  const coarse = matchMedia('(pointer: coarse)').matches;
  document.querySelectorAll('.tilt').forEach((el) => {
    if (coarse) {
      gsap.fromTo(el, { rotateY: -5 }, { rotateY: 5, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
      return;
    }
    // Motion springs drive the values; GSAP owns the element's transform so the
    // scroll reveal and the tilt compose instead of fighting.
    const st = { rx: 0, ry: 0 };
    const apply = () => gsap.set(el, { rotationY: st.ry, rotationX: st.rx });
    const to = (rx, ry, stiffness, damping) => animate(st, { rx, ry }, { type: 'spring', stiffness, damping, onUpdate: apply });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      to(-y * 8, x * 10, 160, 18);
    });
    el.addEventListener('pointerleave', () => to(0, 0, 120, 14));
  });

  document.querySelectorAll('.btn, .music').forEach((b) => {
    b.addEventListener('pointerdown', () => animate(b, { scale: 0.93 }, { type: 'spring', stiffness: 500, damping: 20 }));
    const up = () => animate(b, { scale: 1 }, { type: 'spring', stiffness: 400, damping: 12 });
    b.addEventListener('pointerup', up);
    b.addEventListener('pointerleave', up);
  });
}

// ------------- countdown: to the Sangeet, 20 Feb 2027, 6:00 PM IST -------------
const SANGEET = new Date('2027-02-20T18:00:00+05:30').getTime();

function countdown(reduced) {
  const faces = {};
  document.querySelectorAll('.flip').forEach((f) => { faces[f.dataset.unit] = f; });
  const prev = {};
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const tick = () => {
    let diff = Math.max(0, SANGEET - Date.now());
    if (diff === 0) {
      document.getElementById('countTitle').textContent = 'The celebrations have begun';
      document.getElementById('countNote').textContent = 'Thank you for being part of our story.';
    }
    const d = Math.floor(diff / 864e5); diff -= d * 864e5;
    const h = Math.floor(diff / 36e5); diff -= h * 36e5;
    const m = Math.floor(diff / 6e4); diff -= m * 6e4;
    const s = Math.floor(diff / 1e3);
    const vals = { d: pad(d, d > 99 ? 3 : 2), h: pad(h), m: pad(m), s: pad(s) };
    for (const k in vals) {
      if (prev[k] === vals[k]) continue;
      const face = faces[k].querySelector('.face');
      if (prev[k] !== undefined && !reduced) {
        animate(faces[k], { rotateX: [0, -90] }, { duration: 0.18, ease: 'easeIn' }).then(() => {
          face.textContent = vals[k];
          animate(faces[k], { rotateX: [90, 0] }, { duration: 0.32, ease: [0.2, 1.4, 0.4, 1] });
        });
      } else face.textContent = vals[k];
      prev[k] = vals[k];
    }
    const el = document.getElementById('countdown');
    el.setAttribute('aria-label', `${d} days, ${h} hours and ${m} minutes until the Sangeet`);
  };
  tick();
  setInterval(tick, 1000);
}

// ------------- calendar links (all-day, details carry the time) -------------
function calendar() {
  const loc = 'Taj Taal Kutir, Eco Park Gate No. 1, New Town, Kolkata, West Bengal 700161';
  const events = {
    sangeet: { text: 'Sangeet · Trisha & Uday', dates: '20270220/20270221', details: 'Sangeet — 6:00 PM onwards, Saturday 20 February 2027.' },
    wedding: { text: 'Wedding Ceremony · Trisha & Uday', dates: '20270221/20270222', details: 'Wedding Ceremony — 3:30 PM onwards, Sunday 21 February 2027.' },
  };
  document.querySelectorAll('[data-cal]').forEach((a) => {
    const e = events[a.dataset.cal];
    const q = new URLSearchParams({ action: 'TEMPLATE', text: e.text, dates: e.dates, details: e.details, location: loc });
    a.href = `https://calendar.google.com/calendar/render?${q}`;
    a.setAttribute('aria-label', `Add ${e.text} to Google Calendar`);
  });
}

// ------------- music -------------
function music() {
  const btn = document.getElementById('music');
  const audio = document.getElementById('song');
  let playing = false;
  let userPaused = false; // only the guest's own button press stops the music

  const set = (on) => {
    playing = on;
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
    if (on) btn.classList.add('played');
  };
  const fadeTo = (v, d, done) => gsap.to(audio, { volume: v, duration: d, ease: 'sine.inOut', overwrite: true, onComplete: done });

  const start = async () => {
    if (playing || userPaused) return true;
    if (!audio.paused) { set(true); return true; } // already started by the tap-to-open
    try {
      audio.volume = 0;
      await audio.play();
      set(true);
      fadeTo(0.85, 1.6);
      return true;
    } catch { return false; }
  };

  // Browsers refuse sound until the guest's first touch, click or key press.
  // Keep listening for that first gesture until the music is actually playing.
  const gestures = ['pointerdown', 'pointerup', 'mousedown', 'touchend', 'click', 'keydown'];
  const onGesture = async (e) => { if (btn.contains(e.target)) return; if (await start()) gestures.forEach((ev) => removeEventListener(ev, onGesture, true)); };
  gestures.forEach((ev) => addEventListener(ev, onGesture, { capture: true, passive: true }));

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (playing) {
      userPaused = true;
      set(false);
      fadeTo(0, 0.6, () => audio.pause());
    } else {
      userPaused = false;
      start();
    }
  });

  // If the browser itself pauses playback (call, other media), pick it back up
  // unless the guest pressed pause.
  audio.addEventListener('pause', () => {
    if (!userPaused && playing) setTimeout(() => { if (!userPaused) audio.play().catch(() => {}); }, 300);
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !userPaused && audio.paused && playing) audio.play().catch(() => {});
  });

  start(); // plays immediately wherever the browser allows autoplay

  animate(btn, { opacity: [0, 1], y: [20, 0], scale: [0.8, 1] }, { type: 'spring', stiffness: 160, damping: 16, delay: 1.2 });
}

export function setupUI({ reduced }) {
  calendar();
  countdown(reduced);
  sectionReveals(reduced);
  tilt(reduced);
  music();
  ScrollTrigger.refresh();
}
