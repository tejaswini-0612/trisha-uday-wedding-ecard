// The opening: an envelope sails in, a rose & eucalyptus frame blooms around it,
// the wax seal presses down, glows, cracks, the flap lifts, the card rises and
// the camera glides into the card — straight into the invitation.
import * as THREE from 'three';
import gsap from 'gsap';
import { roseGeometry, eucalyptusGeometry, floraMaterial, PetalStorm, dustPoints, PALETTE } from './models.js';
import { envelopeFront, linerTexture, paperPlain, cardTexture, backgroundTexture } from './textures.js';
import { createSeal } from './seal.js';

const W = 3.2, H = 2.2;          // envelope
const CW = 3.0, CH = 2.0;        // card

export class Intro {
  constructor(renderer) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.background = backgroundTexture('#7d4046', '#5c2b30', '#2e1517');
    this.scene.fog = new THREE.Fog('#3d1d20', 14, 34);
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.05, 80);
    this.camera.position.set(0, 0, 14);
    this.clock = 0;
    this.build();
  }

  build() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight('#ffe9e3', '#3b2224', 0.9));
    const key = new THREE.DirectionalLight('#fff1ea', 2.2);
    key.position.set(3, 5, 8); s.add(key);
    const rim = new THREE.DirectionalLight('#d9a9a3', 1.6);
    rim.position.set(-6, 2, -3); s.add(rim);
    this.sweep = new THREE.PointLight('#ffd6cc', 0, 8, 1.6);
    this.sweep.position.set(-4, 1, 2.5); s.add(this.sweep);

    // ---------- envelope ----------
    const env = new THREE.Group();
    this.env = env;
    const paper = new THREE.MeshStandardMaterial({ map: paperPlain('#cf968e'), roughness: 0.85 });
    const liner = new THREE.MeshStandardMaterial({ map: linerTexture(), roughness: 0.8 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.02), [paper, paper, paper, paper, liner, paper]);
    back.position.z = -0.02;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: envelopeFront(), roughness: 0.85 }));
    front.position.z = 0.03;

    const ivory = new THREE.MeshStandardMaterial({ color: '#f7ece7', roughness: 0.9 });
    const cardFace = new THREE.MeshStandardMaterial({ map: cardTexture(), roughness: 0.82 });
    this.card = new THREE.Mesh(new THREE.BoxGeometry(CW, CH, 0.012), [ivory, ivory, ivory, ivory, cardFace, ivory]);
    this.card.position.set(0, -0.02, 0.005);

    // top flap, hinged on the top edge
    const shape = new THREE.Shape();
    shape.moveTo(-W / 2, 0);
    shape.lineTo(W / 2, 0);
    shape.lineTo(0.16, -H * 0.56);
    shape.quadraticCurveTo(0, -H * 0.6, -0.16, -H * 0.56);
    shape.closePath();
    const fg = new THREE.ShapeGeometry(shape, 12);
    const uv = fg.attributes.uv, fp = fg.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, fp.getX(i) / W + 0.5, fp.getY(i) / H + 1);
    const flapOuter = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: paperPlain('#dcaca4', 3), roughness: 0.85, side: THREE.FrontSide }));
    const flapInner = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: liner.map, roughness: 0.8, side: THREE.BackSide }));
    this.flap = new THREE.Group();
    this.flap.add(flapOuter, flapInner);
    this.flap.position.set(0, H / 2, 0.04);

    env.add(back, this.card, front, this.flap);
    s.add(env);

    // ---------- seal ----------
    this.seal = createSeal(0.36);
    this.seal.position.set(0, H / 2 - H * 0.56, 0.1);
    s.add(this.seal);

    // ---------- flowers framing the envelope ----------
    const mat = floraMaterial();
    const roseGeos = [
      roseGeometry({ color: PALETTE.dustyRose, seed: 3 }),
      roseGeometry({ color: PALETTE.desertRose, seed: 8 }),
      roseGeometry({ color: new THREE.Color('#9a565b'), seed: 13, openness: 0.8 }),
    ];
    const eucGeo = eucalyptusGeometry({ length: 2.6, seed: 4 });
    const eucGeo2 = eucalyptusGeometry({ length: 2.0, seed: 9 });
    this.flora = [];
    const addRose = (gi, x, y, z, sc, rx, rz) => {
      const m = new THREE.Mesh(roseGeos[gi], mat);
      m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.scale.setScalar(0.0001);
      m.userData.s = sc; s.add(m); this.flora.push(m); return m;
    };
    const addEuc = (gi, x, y, z, angle, sc) => {
      const m = new THREE.Mesh(gi ? eucGeo2 : eucGeo, mat);
      m.position.set(x, y, z); m.rotation.set(0.35, 0, angle - Math.PI / 2); m.scale.setScalar(0.0001);
      m.userData.s = sc; s.add(m); this.flora.push(m); return m;
    };
    // bottom-left cluster
    addEuc(0, -W / 2 + 0.2, -H / 2 + 0.1, -0.2, Math.PI * 0.92, 1);
    addEuc(1, -W / 2 + 0.2, -H / 2 + 0.1, -0.1, Math.PI * 1.25, 1);
    addEuc(1, -W / 2 + 0.3, -H / 2, -0.15, Math.PI * 1.55, 0.9);
    addRose(0, -W / 2 + 0.25, -H / 2 + 0.05, 0.35, 0.42, 1.25, 0.3);
    addRose(2, -W / 2 + 0.85, -H / 2 - 0.15, 0.3, 0.3, 1.1, -0.4);
    addRose(1, -W / 2 - 0.2, -H / 2 + 0.55, 0.25, 0.28, 1.2, 0.8);
    // top-right cluster
    addEuc(0, W / 2 - 0.2, H / 2 - 0.1, -0.2, 0.08, 1);
    addEuc(1, W / 2 - 0.2, H / 2 - 0.1, -0.1, Math.PI * 0.3, 0.95);
    addEuc(1, W / 2 - 0.3, H / 2, -0.15, -Math.PI * 0.2, 0.85);
    addRose(1, W / 2 + 0.2, H / 2 - 0.15, 0.35, 0.4, 1.3, -0.2);
    addRose(0, W / 2 + 0.55, H / 2 + 0.3, 0.25, 0.28, 1.15, 0.5);
    addRose(2, W / 2 + 0.3, H / 2 - 0.75, 0.3, 0.26, 1.2, -0.7);

    this.petals = new PetalStorm(80, { spread: [12, 12, 4.5] });
    this.petals.center.set(0, 0, -2);
    s.add(this.petals.mesh);
    this.dust = dustPoints(380, [14, 10, 10], '#ffd9cf');
    s.add(this.dust);
  }

  resize(w, h) {
    const cam = this.camera;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * 2;
    // same composition everywhere: fit the envelope + frame by width or by height
    this.fitDist = Math.max((W + 0.9) / (t * cam.aspect), (H * 2.25) / t);
    this.cardDist = Math.min(CW / (t * cam.aspect), CH / t) * 0.55;
  }

  update(dt) {
    this.clock += dt;
    const t = this.clock;
    this.petals.update(dt, t);
    this.dust.rotation.y = t * 0.03;
    this.dust.position.y = Math.sin(t * 0.4) * 0.2;
    for (const f of this.flora) f.rotation.y = Math.sin(t * 0.8 + f.position.x) * 0.06;
    this.renderer.render(this.scene, this.camera);
  }

  /** Builds the GSAP timeline. Calls `onReveal` when the card fills the screen. */
  timeline({ onReveal, reduced }) {
    const cam = this.camera;
    const env = this.env, seal = this.seal, flap = this.flap, card = this.card;
    const [hl, hr] = seal.userData.halves;
    const { face, side } = seal.userData;
    const dist = this.fitDist;
    cam.position.set(0, 0.6, dist * 1.9);

    env.position.set(0.4, 5, -6);
    env.rotation.set(0.9, -1.3, -0.5);
    seal.position.z = 4; seal.scale.setScalar(1.6);
    seal.visible = false;

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.to(cam.position, { z: dist, y: 0.25, duration: 3.2, ease: 'power2.inOut' }, 0)
      .to(env.position, { x: 0, y: 0, z: 0, duration: 2.0 }, 0.1)
      .to(env.rotation, { x: -0.08, y: 0.12, z: 0.02, duration: 2.2, ease: 'power2.out' }, 0.1)
      .to(env.rotation, { x: 0, y: 0, z: 0, duration: 1.2, ease: 'sine.inOut' }, 2.2);

    // flowers bloom in
    this.flora.forEach((m, i) => {
      tl.to(m.scale, { x: m.userData.s, y: m.userData.s, z: m.userData.s, duration: 1.4, ease: 'back.out(1.6)' }, 0.9 + i * 0.07);
      tl.from(m.rotation, { z: m.rotation.z - 1.2, duration: 1.6, ease: 'power2.out' }, 0.9 + i * 0.07);
    });

    // the seal presses down
    tl.set(seal, { visible: true }, 1.9)
      .to(seal.position, { z: 0.1, duration: 0.55, ease: 'power4.in' }, 1.9)
      .to(seal.scale, { x: 1, y: 1, z: 1, duration: 0.55, ease: 'power4.in' }, 1.9)
      .fromTo(seal.rotation, { z: -1.4 }, { z: 0, duration: 0.55, ease: 'power3.in' }, 1.9)
      .to(env.position, { z: -0.12, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out' }, 2.45)
      .to(seal.scale, { x: 1.08, y: 0.94, duration: 0.12, yoyo: true, repeat: 1 }, 2.45)
      .to(this.sweep, { intensity: 6, duration: 0.25, yoyo: true, repeat: 1 }, 2.45)
      .to(this.petals, { wind: 1.4, duration: 0.3, yoyo: true, repeat: 1 }, 2.45);

    // a light sweeps across, the seal warms and glows
    tl.to(this.sweep.position, { x: 4, duration: 1.4, ease: 'sine.inOut' }, 2.6)
      .to(this.sweep, { intensity: 3.5, duration: 0.7, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 2.6)
      .to([face, side], { emissiveIntensity: 0.9, duration: 0.6, ease: 'sine.in' }, 3.0)
      .to(seal.rotation, { z: 0.06, duration: 0.05, yoyo: true, repeat: 5, ease: 'none' }, 3.45);

    // crack!
    tl.to(hl.position, { x: -0.55, y: -2.6, z: 1.2, duration: 1.1, ease: 'power2.in' }, 3.75)
      .to(hl.rotation, { z: 1.4, x: -1.2, duration: 1.1, ease: 'power1.in' }, 3.75)
      .to(hr.position, { x: 0.55, y: -2.8, z: 1.0, duration: 1.15, ease: 'power2.in' }, 3.75)
      .to(hr.rotation, { z: -1.3, x: -1.4, duration: 1.15, ease: 'power1.in' }, 3.75)
      .to([face, side], { emissiveIntensity: 0, duration: 0.5 }, 3.8);

    // the flap lifts over the top and settles behind
    tl.to(flap.rotation, { x: -(Math.PI + 0.32), duration: 1.0, ease: 'power2.inOut' }, 3.9)
      .to(flap.position, { z: -0.035, duration: 0.3, ease: 'none' }, 4.35);

    // the card rises out
    tl.to(card.position, { y: CH * 0.92, duration: 1.15, ease: 'power2.inOut' }, 4.7)
      .to(cam.position, { y: CH * 0.55, duration: 1.3, ease: 'power2.inOut' }, 4.6);

    // the envelope falls away, the card turns to us and we glide into it
    tl.add(() => {
      // detach the card so the envelope can drop
      card.updateWorldMatrix(true, false);
      const wp = new THREE.Vector3(); card.getWorldPosition(wp);
      env.remove(card); this.scene.add(card); card.position.copy(wp);
    }, 5.75);
    tl.to(env.position, { y: -7, duration: 1.3, ease: 'power3.in' }, 5.8)
      .to(env.rotation, { x: 0.9, duration: 1.3, ease: 'power2.in' }, 5.8);
    this.flora.forEach((m, i) => {
      tl.to(m.position, { x: m.position.x * 2.6, y: m.position.y * 2.2, duration: 1.4, ease: 'power3.in' }, 5.8 + (i % 4) * 0.03);
    });
    tl.to(card.position, { y: 0.1, z: 0.6, duration: 1.0, ease: 'power2.inOut' }, 5.85)
      .fromTo(card.rotation, { y: 0 }, { y: Math.PI * 2, duration: 1.1, ease: 'power2.inOut' }, 5.85)
      .to(cam.position, { y: 0.1, duration: 1.0, ease: 'power2.inOut' }, 5.85)
      .to(this.petals, { wind: -1.2, duration: 0.6, yoyo: true, repeat: 1 }, 5.9)
      .to(cam.position, { z: () => this.cardDist + 0.6, duration: 1.1, ease: 'power3.inOut' }, 6.85)
      .add(onReveal, 7.55);

    if (reduced) tl.timeScale(2.4);
    return tl;
  }

  dispose() {
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const m = o.material;
      if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { x.map?.dispose(); x.dispose(); });
    });
  }
}
