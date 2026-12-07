# Pressure reconstruction from multi-plane PIV

**Report:** https://jingxuanfeng.github.io/piv-pressure-reconstruction/

Five synchronized PIV planes measure only the in-plane velocity (u, v). Can they recover the out-of-plane velocity w and the pressure of a turbulent channel flow? This repository hosts the research report for that question.

Jingxuan Feng, University of Toronto. Supervised by Professor Pierre Sullivan.

## Overview

- **Synthetic measurement pipeline.** Channel-flow DNS from the Johns Hopkins Turbulence Databases is rendered into synthetic particle-image pairs with SynthPix. OpenPIV then turns those images into u and v on five nearby planes. Every reconstruction can therefore be scored against a known ground truth.
- **Physics-informed neural network.** A multi-head PINN takes (x, y, z, t) as input. It fits the measured u and v, and infers w and pressure through the 3D continuity and Navier–Stokes equations. Training runs on GPUs on the Trillium cluster.
- **Controlled experiments.** The study compares three velocity-label sources, two architectures and five training seeds over five independent 100-frame windows, changing one setting at a time.
- **Physics diagnostics.** These include a DNS momentum budget, spatial-filtering tests and a frozen-velocity least-squares pressure inversion, which together identify what limits the pressure reconstruction.

## Main results

The table gives the correlation of the reconstructed fluctuations with DNS. Each value is the mean over five windows on the central plane.

| Field | Correlation |
|---|---|
| u′ (measured) | 0.91 |
| v′ (measured) | 0.85 |
| w′ (inferred) | 0.44 |
| p′ (inferred) | 0.45 |

- Pressure correlation improved from 0.25 with the first 3D model, to 0.35 with cosine learning-rate decay, to 0.45 with separate output heads.
- The pressure output is not the bottleneck. For one window, pressure integrated from the network's own velocity field is no better than the network's pressure output (0.40 versus 0.43). The same integration of DNS velocity recovers 0.997. The largest fixable error is the out-of-plane velocity w, which PIV does not measure.

Definitions, scope and limitations are given in the report.

## Repository contents

This repository contains only the static report website. It contains no training code, model checkpoints or raw DNS/PIV data.

| Path | Content |
|---|---|
| `index.html`, `styles.css`, `*.mjs` | Report page and interactive tables |
| `data/` | Evaluation metrics behind the tables and figures |
| `assets/` | Figures (PNG and PDF) |
| `vendor/katex/` | Equation rendering |

To view it locally, serve the folder over HTTP, for example with `python3 -m http.server 8000`, and open `http://localhost:8000`. Opening `index.html` directly from disk does not load the data.

## Acknowledgments

- [Professor Pierre Sullivan](https://www.mie.utoronto.ca/faculty_staff/sullivan/), for research supervision.
- Dhiraj Baidwan, for the original single-slice PINN implementation that this work builds on.
- [Johns Hopkins Turbulence Databases](https://turbulence.pha.jhu.edu/docs/README-CHANNEL.pdf), for the channel-flow DNS.
- [SynthPix](https://github.com/antonioterpin/synthpix), for synthetic particle-image generation.
- Ali Shirinzad's [OpenPIV-Python-CPU tutorial](https://github.com/ali-sh-96/openpiv-python-cpu/blob/8ed5929192fed32b74de01e128ba7069d488674d/openpiv_cpu/tutorials/openpiv_python_cpu_tutorial.ipynb), for the processing workflow.
