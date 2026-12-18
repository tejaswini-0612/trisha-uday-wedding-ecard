import './style.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Intro } from './three/intro.js';
import { World } from './three/world.js';
import { setupUI, revealHero, splitChars } from './ui.js';

gsap.registerPlugin(ScrollTrigger);
document.documentElement.classList.add('js');
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('gl');

// One renderer for the whole experience. Same quality settings on every device,
// with the pixel ratio capped so phones stay smooth without looking different.
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

let active = null; // the scene currently drawn: intro or world
let world = null;
let intro = null;

function size() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  intro?.resize(w, h);
  world?.resize(w, h);
}

let last = performance.now();
gsap.ticker.add(() => {
  const now = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  active?.update(dt);
});
gsap.ticker.lagSmoothing(0);

async function fonts() {
  const want = ['400 100px "Pinyon Script"', '500 40px Cinzel', 'italic 400 40px "Cormorant Garamond"', '400 40px "Cormorant Garamond"'];
  const timeout = new Promise((r) => setTimeout(r, 2500));
  try { await Promise.race([Promise.all(want.map((f) => document.fonts.load(f))), timeout]); } catch { /* fall back to system fonts */ }
}

function introText() {
  document.querySelectorAll('.intro-line span').forEach((s) => splitChars(s));
  const chars = document.querySelectorAll('.intro-line .ch');
  gsap.set(chars, { opacity: 1 }); // already on screen from the tap-to-open page
  gsap.to(chars, { opacity: 0, y: -10, duration: 0.6, stagger: 0.02, ease: 'power2.in', delay: reduced ? 1.6 : 5.4 });
}

async function start() {
  await fonts();
  intro = new Intro(renderer);
  world = new World(renderer);
  size();
  addEventListener('resize', () => { size(); ScrollTrigger.refresh(); });

  active = intro;
  // pre-compile the world so the hand-off is seamless
  renderer.compile(world.scene, world.camera);

  const veil = document.querySelector('.intro-veil');
  const tl = intro.timeline({
    reduced,
    onReveal: () => {
      gsap.to(veil, {
        opacity: 1, duration: 0.45, ease: 'power1.in',
        onComplete: () => {
          // swap to the world while the screen is the colour of the card
          active = world;
          document.body.classList.remove('is-intro');
          document.body.classList.add('is-open');
          size();
          world.layout();
          world.enter(reduced);
          intro.dispose();
          intro = null;
          openSite();
          gsap.to('#intro', {
            opacity: 0, duration: 1.1, ease: 'power2.out',
            onComplete: () => document.getElementById('intro').remove(),
          });
        },
      });
    },
  });
  if (import.meta.env.DEV) window.__tl = tl;

  // Wait for one tap: it unlocks sound on every phone, then the opening plays by itself.
  tl.pause(0);
  intro.env.visible = false;
  const btn = document.getElementById('openBtn');
  gsap.fromTo(btn, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out', delay: 0.2 });
  gsap.fromTo('.open-btn > span', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1.1, stagger: 0.12, ease: 'power3.out', delay: 0.35 });
  btn.focus({ preventScroll: true });
  btn.addEventListener('click', () => {
    btn.disabled = true;
    const audio = document.getElementById('song');
    audio.volume = 0;
    audio.play().then(() => gsap.to(audio, { volume: 0.85, duration: 2.5, ease: 'sine.inOut' })).catch(() => {});
    gsap.to(btn, {
      opacity: 0, scale: 1.08, filter: 'blur(6px)', duration: 0.7, ease: 'power2.in',
      onComplete: () => { btn.remove(); },
    });
    document.getElementById('introStatus').textContent = 'Opening the invitation for Trisha and Uday.';
    intro.env.visible = true;
    introText();
    tl.play(0);
  }, { once: true });
}

function openSite() {
  const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  document.querySelector('.skip').addEventListener('click', () => lenis.scrollTo('#main'));

  revealHero(reduced);
  setupUI({ reduced, lenis });
  document.getElementById('introStatus').textContent = 'Invitation opened.';
  // fonts/layout settled → flowers follow the final layout
  requestAnimationFrame(() => { ScrollTrigger.refresh(); world.layout(); });
  new ResizeObserver(() => world.layout()).observe(document.querySelector('.site'));
}

start();
