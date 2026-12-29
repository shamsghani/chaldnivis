# Chladni Plate Visualizer (`CHLADNI_TERM`)

Interactive browser-based Chladni plate (vibrating sand patterns) simulator and real-time music visualizer styled as a monochrome terminal interface — pure HTML, CSS, and vanilla JavaScript with zero build step.

**Live site:** https://shamsghani.github.io/chaldnivis/

## Features

- **Plate Geometry**: Switch between **Square** (superposed cosine eigenmodes), **Circle** (Bessel function `J_m` modes via 64-point midpoint quadrature), and **Screen** (edge-to-edge widescreen plate matching your stage/screen aspect ratio with isotropic physics & collisions).
- **Driver Modes**:
  - **Frequency**: Tune `100–2400 Hz` with an interactive monochrome Lorentzian resonance spectrum and one-click snap to resonance.
  - **Modes (`m, n`)**: Directly control nodal counts, square symmetry mix (`−` / `+`), and circular rotation angle.
  - **Music**: Visualize **Audio Files** (drag & drop anywhere), built-in **Demo** (118 BPM groove), **Mic**, or **Tab Audio** with five reactive styles:
    - **Beat Morph**, **EDM** (plate ring-down tail, kick-pop → decay-snap convergence, snare symmetry flips, drop detection), **3-Band**, **Sweep**, and
    - **Raw Audio** (pure un-AGC'd PCM RMS + direct FFT-bin eigenmode superposition of the top 6 excited modes, zero beat/ring FX).
- **Sand Physics** (`PHYSICS` tab):
  - **Collisions** *(default)*: Uniform spatial-hash grain-to-grain collisions with dry-sand inelastic damping.
  - **Anti-Clump**: Coarse granular pile-pressure avalanching for smooth even ribbons.
  - **Classic**: Lightweight dust simulation with no grain repulsion.
- **View Modes & Surfaces** (`SURFACE` tab):
  - **Sand**, **Thermal** (2D heat diffusion/cooling PDE with blackbody forged-steel color ramp and stoke/quench brushes), and **Hybrid** views.
  - **Plate Colors**: **Obsidian**, **Black**, **Midnight**, **Bronze**, **Oxblood**, **Forest**, plus a custom color picker.
  - **Sand Materials**: **Quartz**, **Brass**, **Salt**, **Phosphor**, **Ember**, **Rose**, **Amethyst**, **Cobalt**, **Emerald**, **Onyx**, **Kinetic** (black sand on a pitch-black plate that glows midnight blue → electric cyan → white when moving), plus a custom color picker.
- **Direct Interactions, Fullscreen & Recording**:
  - **Sprinkle** / **Stir** directly on the plate (`Scatter` to reset).
  - **Save PNG** snapshot or **REC** clean canvas video muxed with live audio (VP9/Opus WebM or fallback).
  - **True Fullscreen** (`F`): enters native browser fullscreen and hides all UI chrome; moving the mouse briefly reveals the exit pill.
  - Collapsible bottom-left **HELP `^`** drawer.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / Pause simulation |
| `R` | Scatter sand uniformly |
| `M` | Toggle audio sine tone (Frequency / Modes) |
| `H` | Toggle wave-field heatmap (Sand view) |
| `V` | Cycle view mode (`Sand` → `Thermal` → `Hybrid`) |
| `F` | Toggle True Fullscreen |
| `Esc` | Exit True Fullscreen |

## Running Locally

Open `index.html` directly in a browser, or serve the folder over HTTP (recommended for Mic/Tab Audio):

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.
