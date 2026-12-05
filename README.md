# KineAtlas (`KineAtlas · 肌动图谱`)

> **Where muscles start, where they attach, and how human tissues move — easy to understand at a glance with real-time interactive diagrams.**

KineAtlas is a zero-backend, real-time interactive human anatomy and tissue biomechanics web platform designed for figure artists, sports & rehabilitation clinicians, and medical/kinesiology learners.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/computersciencefreshmen/kineatlas)

---

## Key Features

- **10 Live Parametric Tissue Rigs (`60 FPS` SVG Kinematics)**:
  1. **Biceps Brachii** (`Musculus biceps brachii`) — Elbow flexion, forearm supination & 3rd-class lever mechanics
  2. **Pectoralis Major** (`Musculus pectoralis major`) — Clavicular, sternocostal & abdominal heads with bilaminar twist
  3. **Forearm Pronation & Supination** (`Articulatio radioulnaris`) — Radius crossover over ulna & folded-ribbon pivot analogy
  4. **Deltoid & Scapulohumeral Rhythm** (`Musculus deltoideus`) — Anterior/lateral/posterior abduction + supraspinatus initiation
  5. **Hamstrings & Posterior Chain** (`Musculi ischiocrurales`) — Biarticular hip extension & knee flexion torque
  6. **Core Cylinder & Spine Chain** (`Rectus abdominis & Columna vertebralis`) — Intervertebral disc wedging & spinous extension limits
  7. **Achilles Tendon & Triceps Surae** (`Tendo calcaneus`) — Collagen crimp straightening, elastic recoil & plantar windlass
  8. **Thoracic Diaphragm & Ribcage** (`Diaphragma et Cavitas thoracis`) — Bucket-handle rib expansion & Boyle's law pressure piston
  9. **Cardiac Myocardium & Valves** (`Myocardium et Valvae cordis`) — 4-chamber systole/diastole, wall thickening & Purkinje conduction
  10. **Sarcomere Sliding Filament** (`Sarcomera · Myofilamentum`) — ATP myosin cross-bridge cycling, shrinking I-band & H-zone

- **6 Interactive Dissection Layers**:
  - **Origin & Insertion** (Royal Blue `#2E66B8` proximal anchors / Leaf Green `#2E8B57` distal insertions)
  - **Force Vectors** (Crimson `#BB4D4D` prime mover, Blue synergist, Green antagonist arrows)
  - **Onion-Skin Excursion Ghosts** (multi-frame start-to-peak arc overlay)
  - **Simplified Geometric Form** (mechanical levers, pulleys, pistons, ratchets)
  - **Deep Layer Cutaway** (revealing deeper muscles, joint capsules, nerves, and ligaments)
  - **Bilingual + Latin Callouts** (`EN / 简体中文` + italicized anatomical nomenclature)

- **Interactive Studio Workbench**:
  - Real-time timeline scrubber (`01 / 60`), frame-by-frame stepping, `0.25×`–`2×` speed control
  - Concentric, Eccentric, and Isometric contraction modes
  - Instant single-frame **PNG (`2×`)** and **SVG** plate export
  - 15-chapter anatomical curriculum roadmap with one-click Studio launch

---

## Tech Stack

- **React 18** + **TypeScript** (strict mode)
- **Vite 5** + **Tailwind CSS v3**
- **Lucide React** icons
- Pure deterministic SVG biomechanical kinematics (`src/utils/kinematics.ts`)

---

## Local Development

```bash
npm install
npm run dev
```

Build & type-check:

```bash
npx tsc --noEmit
npm run build
```

---

## License

Built for anatomical, artistic, and biomechanical education.
