# Trisha & Uday — Wedding E‑Card

A 3D wedding invitation: an envelope that opens by itself (wax seal cracks, flap lifts, card rises),
then a scroll-through invitation framed by 3D roses and eucalyptus.

- **3D:** three.js — roses, eucalyptus, wax seal, envelope and petals are modelled in code
- **Animation:** GSAP + ScrollTrigger (opening timeline, scroll reveals), Motion (Framer Motion for the DOM; springs, tilt, flip counters), Lenis (smooth scroll)
- **Palette:** desert rose · rosewood · dusty rose · dusty sage · eucalyptus
- Same layout on every screen: everything is sized from the invitation column

## Run locally
```
npm install
npm run dev
```

## Build
```
npm run build   # output in dist/
```
