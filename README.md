# Chladni Plate Visualizer

Interactive browser-based Chladni plate (vibrating sand patterns) simulator and real-time music visualizer — pure HTML, CSS, and vanilla JavaScript with zero build step.

**Live site:** https://shamsghani.github.io/chaldnivis/

## Features

- **Plate Geometry**: Switch between **Square** (superposed cosine eigenmodes) and **Circle** (Bessel function `J_m` modes via 64-point midpoint quadrature) with an uninterrupted center-post-free plate.
- **Driver Modes**:
  - **Frequency Sweep**: Tune `100–2400 Hz` with an interactive Lorentzian resonance spectrum and one-click snap to resonance.
  - **Direct Modes (`m, n`)**: Directly control nodal counts, square symmetry mix (`−` / `+`), and circular rotation angle.
  - **Music Visualizer**: Visualize **Audio Files** (drag & drop anywhere), built-in **Demo Beat** (118 BPM groove), **Mic / Line-In**, or **Tab / System Audio** with **Beat Morph**, **EDM** (plate ring-down tail, kick-pop → decay-snap convergence, snare symmetry flips, drop detection), **3-Band**, and **Sweep** reactive styles.
- **Sand Physics** (`Vibration & Sand`):
  - **Collisions** *(default)*: Uniform spatial-hash grain-to-grain collisions with dry-sand inelastic damping.
  - **Anti-Clump**: Coarse granular pile-pressure avalanching for smooth even ribbons.
  - **Classic**: Lightweight dust simulation with no grain repulsion.
- **View Modes & Materials**:
  - **Sand**, **Thermal** (2D heat diffusion/cooling PDE with blackbody forged-steel color ramp and stoke/quench brushes), and **Hybrid** views.
  - **Quartz**, **Brass**, **Salt**, **Phosphor**, and **Kinetic** (black sand on a pitch-black plate that glows midnight blue → electric cyan → white when moving).
- **Direct Interactions & Recording**:
  - **Sprinkle** / **Stir** directly on the plate (`Scatter` to reset).
  - **Save PNG** snapshot or **Record** clean `800×800` canvas video muxed with live audio (VP9/Opus WebM or fallback).
  - **Cinema Mode** (`F`) for full-viewport playback.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / Pause simulation |
| `R` | Scatter sand uniformly |
| `M` | Toggle audio sine tone (Frequency / Modes) |
| `H` | Toggle wave-field heatmap (Sand view) |
| `V` | Cycle view mode (`Sand` → `Thermal` → `Hybrid`) |
| `F` | Toggle Cinema Mode |

## Running Locally

Open `index.html` directly in a browser, or serve the folder over HTTP (recommended for Mic/Tab Audio):

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.
