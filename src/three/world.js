// The living 3D world behind the invitation. World units are tied to page pixels
// at z = 0, so flowers, the seal and the floral arch scroll in step with the card,
// and everything is laid out relative to the invitation column — the same
// composition on a phone, a tablet or a wide monitor.
import * as THREE from 'three';
import gsap from 'gsap';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { roseGeometry, eucalyptusGeometry, floraMaterial, PetalStorm, dustPoints, PALETTE, rng } from './models.js';
import { backgroundTexture } from './textures.js';
import { createSeal } from './seal.js';

const MAX = 260;

export class World {
  constructor(renderer) {
    this.renderer = renderer;
    const s = (this.scene = new THREE.Scene());
    s.background = backgroundTexture('#f7eeea', '#f1e2dc', '#e4e3d9');
    s.fog = new THREE.Fog('#efe1db', 11, 26);
    const pm = new THREE.PMREMGenerator(renderer);
    s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    s.environmentIntensity = 0.55;
    pm.dispose();

    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
    this.camera.position.set(0, 0, 10);

    s.add(new THREE.HemisphereLight('#fff4ef', '#a3b19b', 0.9));
    const key = new THREE.DirectionalLight('#fff0e8', 1.8);
    key.position.set(4, 6, 9);
    s.add(key);
    const rim = new THREE.DirectionalLight('#d9a9a3', 0.9);
    rim.position.set(-6, -2, -4);
    s.add(rim);

    const mat = floraMaterial();
    this.geos = [
      roseGeometry({ color: PALETTE.dustyRose, seed: 3 }),
      roseGeometry({ color: PALETTE.desertRose, seed: 8 }),
      roseGeometry({ color: new THREE.Color('#9a565b'), seed: 13, openness: 0.85 }),
      roseGeometry({ color: new THREE.Color('#e6c2bb'), seed: 21, petals: 20, openness: 0.45 }),
      eucalyptusGeometry({ length: 3, seed: 4 }),
      eucalyptusGeometry({ length: 2.2, seed: 9, leafScale: 0.9 }),
    ];
    this.meshes = this.geos.map((g) => {
      const m = new THREE.InstancedMesh(g, mat, MAX);
      m.count = 0;
      m.frustumCulled = false;
      s.add(m);
      return m;
    });
    this.items = [];

    this.seal = createSeal(0.5);
    s.add(this.seal);
    this.seal.visible = false;

    this.petals = new PetalStorm(130, { spread: [12, 10, 5.5] });
    s.add(this.petals.mesh);
    this.dust = dustPoints(260, [14, 12, 8], '#e7b3aa');
    this.dust.material.blending = THREE.NormalBlending;
    this.dust.material.opacity = 0.7;
    s.add(this.dust);

    this.mouse = new THREE.Vector2();
    this.look = new THREE.Vector2();
    this.scrollV = 0;
    this.lastScroll = 0;
    this.t = 0;
    this.dummy = new THREE.Object3D();
    this.q = new THREE.Quaternion();
    this.e = new THREE.Euler();

    window.addEventListener('pointermove', (e) => {
      this.mouse.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
    }, { passive: true });
  }

  /** px → world at z = 0 */
  get upp() { return this._upp; }

  resize(w, h) {
    const cam = this.camera;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    const viewH = 2 * cam.position.z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    this._upp = viewH / h;
    this.viewW = viewH * cam.aspect;
    this.viewH = viewH;
    this.petals.spread = [this.viewW * 1.3 + 2, viewH * 1.4, 5.5];
    this.layout();
  }

  docToWorld(x, y) {
    return new THREE.Vector3((x - innerWidth / 2) * this._upp, -(y - innerHeight / 2) * this._upp, 0);
  }

  rectOf(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height };
  }

  add(type, pos, rot, scale) {
    this.items.push({ type, pos, rot, scale, ph: Math.random() * 6.28 });
  }

  cluster(center, side, size, r, { roses = 3, euc = 3 } = {}) {
    // eucalyptus radiating outward, roses nestled at the heart
    const out = side > 0 ? 0 : Math.PI;
    for (let i = 0; i < euc; i++) {
      const a = out + (i - (euc - 1) / 2) * 0.75 + (r() - 0.5) * 0.3;
      const p = center.clone().add(new THREE.Vector3(0, 0, -0.25 - r() * 0.3));
      this.add(4 + (i % 2), p, new THREE.Euler(0.25 + r() * 0.3, 0, a - Math.PI / 2), size * (0.75 + r() * 0.35));
    }
    for (let i = 0; i < roses; i++) {
      const p = center.clone().add(new THREE.Vector3((r() - 0.5) * size * 1.3, (r() - 0.5) * size * 1.3, r() * 0.3));
      const type = i === roses - 1 && roses > 2 ? 3 : Math.floor(r() * 3);
      this.add(type, p, new THREE.Euler(Math.PI / 2 - 0.15 - r() * 0.5, r() * 6.28, (r() - 0.5) * 0.8), size * (type === 3 ? 0.28 : 0.36 + r() * 0.16));
    }
  }

  layout() {
    if (!this._upp) return;
    this.items = [];
    const r = rng(2027);
    const main = document.querySelector('.site');
    const col = this.rectOf(main);
    const colHalf = (col.w / 2) * this._upp;
    const size = colHalf * 0.5; // flowers scale with the card, not the screen
    this.petals.sizeMul = colHalf / 1.9;
    const P = (x, y) => this.docToWorld(x, y);

    // hero: generous clusters at the four corners of the card column
    const hero = this.rectOf(document.querySelector('.hero'));
    const top = hero.y + hero.h * 0.12, bottom = hero.y + hero.h * 0.86;
    this.cluster(P(col.x + col.w * 0.02, top), -1, size * 1.1, r, { roses: 4, euc: 3 });
    this.cluster(P(col.x + col.w * 0.98, top + hero.h * 0.04), 1, size * 0.9, r, { roses: 3, euc: 3 });
    this.cluster(P(col.x + col.w * 0.96, bottom), 1, size * 1.1, r, { roses: 4, euc: 3 });
    this.cluster(P(col.x + col.w * 0.04, bottom + hero.h * 0.03), -1, size * 0.85, r, { roses: 3, euc: 2 });

    // each panel gets a corner spray, alternating sides
    const panels = [...document.querySelectorAll('.panel:not(.closing):not(.venue-panel)')];
    panels.forEach((p, i) => {
      const rc = this.rectOf(p);
      const side = i % 2 ? 1 : -1;
      const x = side > 0 ? col.x + col.w * 0.97 : col.x + col.w * 0.03;
      this.cluster(P(x, rc.y + rc.h * 0.18), side, size * 0.9, r, { roses: 3, euc: 3 });
      if (rc.h > innerHeight * 0.9) this.cluster(P(col.x + col.w * (side > 0 ? 0.03 : 0.97), rc.y + rc.h * 0.7), -side, size * 0.75, r, { roses: 2, euc: 2 });
    });

    // wide screens: deeper ambient sprays fill the margins (off-screen on phones)
    const docH = document.documentElement.scrollHeight;
    for (let y = innerHeight * 0.5; y < docH; y += innerHeight * 0.55) {
      for (const side of [-1, 1]) {
        const px = innerWidth / 2 + side * (col.w / 2 + Math.max(0, (innerWidth - col.w) / 2) * (0.35 + r() * 0.4));
        if (Math.abs(px - innerWidth / 2) < col.w * 0.62) continue;
        const c = P(px, y + (r() - 0.5) * innerHeight * 0.3);
        c.z = -2 - r() * 3;
        this.cluster(c, side, size * 1.2, r, { roses: 2 + Math.floor(r() * 2), euc: 3 });
      }
    }

    // a floral arch crowning the venue section, its legs running down the card's sides
    if (document.querySelector('#archAnchor')) {
      const venue = this.rectOf(document.querySelector('.venue-panel'));
      const radiusPx = col.w * 0.5;
      const radius = radiusPx * this._upp;
      const c = P(innerWidth / 2, venue.y + col.w * 0.03 + radiusPx);
      c.z = -0.3;
      const legLen = Math.max(0, venue.h - radiusPx - col.w * 0.12) * this._upp;
      const steps = 18;
      for (let i = 0; i <= steps; i++) {
        const a = Math.PI - (i / steps) * Math.PI;
        const p = c.clone().add(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
        const along = a + Math.PI / 2 + (i % 2 ? 0.45 : -0.45);
        this.add(4 + (i % 2), p.clone().add(new THREE.Vector3(0, 0, -0.25)), new THREE.Euler(0.3, 0, along - Math.PI / 2), size * 0.3);
        if (i % 3 === 0) this.add(i % 6 === 0 ? 1 : 2, p, new THREE.Euler(Math.PI / 2 - 0.2, r() * 6, 0), size * (0.26 + r() * 0.08));
        else if (i % 3 === 1) this.add(3, p.clone().add(new THREE.Vector3(0, 0, 0.05)), new THREE.Euler(Math.PI / 2 - 0.3, r() * 6, 0), size * 0.2);
      }
      for (const side of [-1, 1]) {
        const n = Math.max(1, Math.round(legLen / (size * 0.9)));
        for (let k = 1; k <= n; k++) {
          const p = c.clone().add(new THREE.Vector3(side * radius, -k * legLen / n, 0));
          this.add(4 + (k % 2), p.clone().add(new THREE.Vector3(0, 0, -0.25)), new THREE.Euler(0.3, 0, Math.PI + (k % 2 ? 0.35 : -0.35)), size * 0.32);
          if (k % 2) this.add(Math.floor(r() * 3), p, new THREE.Euler(Math.PI / 2 - 0.2, r() * 6, 0), size * (0.22 + r() * 0.06));
        }
      }
    }

    // closing: a low garland under the names
    const closing = this.rectOf(document.querySelector('.closing'));
    const gy = closing.y + closing.h * 0.9;
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const p = P(col.x + col.w * (0.08 + t * 0.84), gy + Math.sin(t * Math.PI) * col.w * 0.06);
      this.add(4 + (i % 2), p.clone().add(new THREE.Vector3(0, 0, -0.3)), new THREE.Euler(0.3, 0, i < 3 ? Math.PI / 2 + 0.2 : -Math.PI / 2 - 0.2), size * 0.6);
      if (i % 2 === 0 || i === 3) this.add(i === 3 ? 1 : i % 4 ? 0 : 2, p, new THREE.Euler(Math.PI / 2 - 0.2, r() * 6, 0), size * (i === 3 ? 0.45 : 0.3));
    }

    // the seal sits above the names
    const sa = this.rectOf(document.querySelector('#sealAnchor'));
    this.sealHome = P(sa.x + sa.w / 2, sa.y + sa.h / 2);
    this.seal.scale.setScalar((sa.w * this._upp) / 1.0);
    if (!this.sealDropping) this.seal.position.copy(this.sealHome);

    this.counts = this.meshes.map(() => 0);
    this.items.forEach((it) => { it.idx = this.counts[it.type]++; });
    this.meshes.forEach((m, i) => { m.count = Math.min(this.counts[i], MAX); });
    this.writeInstances(0);
  }

  writeInstances(t) {
    const d = this.dummy;
    const wind = this.scrollV * 0.02;
    for (const it of this.items) {
      if (it.idx >= MAX) continue;
      d.position.copy(it.pos);
      d.rotation.copy(it.rot);
      const sway = Math.sin(t * 0.9 + it.ph) * 0.05 + wind;
      d.rotation.z += sway * (it.type >= 4 ? 1.4 : 0.6);
      d.rotation.x += Math.cos(t * 0.7 + it.ph) * 0.03;
      d.scale.setScalar(it.scale * (this.grow ?? 1));
      d.updateMatrix();
      this.meshes[it.type].setMatrixAt(it.idx, d.matrix);
    }
    this.meshes.forEach((m) => (m.instanceMatrix.needsUpdate = true));
  }

  /** first appearance: flowers grow, the seal drops into place above the names */
  enter(reduced) {
    this.grow = 0.001;
    gsap.to(this, { grow: 1, duration: reduced ? 0.6 : 2.4, ease: 'expo.out', delay: 0.15 });
    const s = this.seal;
    s.visible = true;
    this.sealDropping = true;
    const home = this.sealHome.clone();
    s.position.set(home.x, home.y + 1.5, 6);
    s.rotation.set(0.6, -2.5, 0.4);
    gsap.to(s.position, { x: home.x, y: home.y, z: 0, duration: reduced ? 0.5 : 1.8, ease: 'power3.out', delay: 0.2, onComplete: () => { this.sealDropping = false; } });
    gsap.to(s.rotation, { x: 0, y: 0, z: 0, duration: reduced ? 0.5 : 2.0, ease: 'power3.out', delay: 0.2 });
    this.camera.position.z = 13;
    gsap.to(this.camera.position, { z: 10, duration: reduced ? 0.5 : 2.4, ease: 'power3.out' });
  }

  update(dt) {
    this.t += dt;
    const t = this.t;
    const sy = scrollY;
    this.scrollV += ((sy - this.lastScroll) - this.scrollV) * 0.1;
    this.lastScroll = sy;
    const cam = this.camera;

    // touch screens get the same gentle drift that a mouse would give
    const coarse = this._coarse ??= matchMedia('(pointer: coarse)').matches;
    const tx = coarse ? Math.sin(t * 0.25) * 0.25 : this.mouse.x;
    const ty = coarse ? Math.cos(t * 0.2) * 0.15 : this.mouse.y;
    this.look.x += (tx - this.look.x) * 0.04;
    this.look.y += (ty - this.look.y) * 0.04;

    const baseY = -sy * this._upp;
    cam.position.x = this.look.x * 0.6;
    cam.position.y = baseY - this.look.y * 0.35;
    cam.lookAt(0, baseY, 0);

    // seal idles, and tips as you scroll past it
    if (!this.sealDropping) {
      this.seal.rotation.y = Math.sin(t * 0.6) * 0.18 + this.look.x * 0.5;
      this.seal.rotation.x = Math.min(1.2, sy / innerHeight) * 0.9 + this.look.y * 0.3;
    }

    this.petals.center.set(0, baseY, -1.25);
    this.petals.wind = THREE.MathUtils.clamp(this.scrollV * 0.04, -1.5, 1.5);
    this.petals.update(dt, t);
    this.dust.position.y = baseY + Math.sin(t * 0.3) * 0.2;
    this.dust.rotation.y = t * 0.02;

    this.writeInstances(t);
    this.renderer.render(this.scene, cam);
  }
}
