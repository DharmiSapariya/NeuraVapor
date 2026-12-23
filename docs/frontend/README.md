# Frontend · Step 1

Both builds use the same saved SimHW samples, fixed browser age clock, empty run list and reduced motion. Chrome ran with software WebGL. These comparisons check layout at two viewport sizes. They do not test a physical phone or live hardware.

[Baseline checks](step1-before.txt) · [Split checks](step1-split.txt) · [Final checks](step1-after.txt) · [Original line counts](lines-before.txt) · [Final line counts](lines-after.txt)

The original bundle came from commit ec61928. The split keeps the same request timeout, poll spacing, history limits, visibility handling and loss thresholds. Four tests cover source labels. Only the Hall import path changed in the existing tests.
All 32 pairs have the same image dimensions. Maximum changed pixel fraction was 0.1510%. Each comparison counts every RGB change. The capture harness delays repeat polling and uses a fixed sample age. No regions were excluded.


## bench · 1440 · dark · idle

1440 × 1519 · 49 changed pixels (0.0022%)

| Before | After |
|---|---|
| ![Original bench · 1440 · dark · idle](before/bench-1440-dark-idle.png) | ![Refactor bench · 1440 · dark · idle](after/bench-1440-dark-idle.png) |

## bench · 1440 · dark · running

1440 × 1519 · 159 changed pixels (0.0073%)

| Before | After |
|---|---|
| ![Original bench · 1440 · dark · running](before/bench-1440-dark-running.png) | ![Refactor bench · 1440 · dark · running](after/bench-1440-dark-running.png) |

## bench · 1440 · light · idle

1440 × 1519 · 91 changed pixels (0.0042%)

| Before | After |
|---|---|
| ![Original bench · 1440 · light · idle](before/bench-1440-light-idle.png) | ![Refactor bench · 1440 · light · idle](after/bench-1440-light-idle.png) |

## bench · 1440 · light · running

1440 × 1519 · 1150 changed pixels (0.0526%)

| Before | After |
|---|---|
| ![Original bench · 1440 · light · running](before/bench-1440-light-running.png) | ![Refactor bench · 1440 · light · running](after/bench-1440-light-running.png) |

## bench · 390 · dark · idle

390 × 2814 · 1657 changed pixels (0.1510%)

| Before | After |
|---|---|
| ![Original bench · 390 · dark · idle](before/bench-390-dark-idle.png) | ![Refactor bench · 390 · dark · idle](after/bench-390-dark-idle.png) |

## bench · 390 · dark · running

390 × 2843 · 124 changed pixels (0.0112%)

| Before | After |
|---|---|
| ![Original bench · 390 · dark · running](before/bench-390-dark-running.png) | ![Refactor bench · 390 · dark · running](after/bench-390-dark-running.png) |

## bench · 390 · light · idle

390 × 2814 · 293 changed pixels (0.0267%)

| Before | After |
|---|---|
| ![Original bench · 390 · light · idle](before/bench-390-light-idle.png) | ![Refactor bench · 390 · light · idle](after/bench-390-light-idle.png) |

## bench · 390 · light · running

390 × 2843 · 262 changed pixels (0.0236%)

| Before | After |
|---|---|
| ![Original bench · 390 · light · running](before/bench-390-light-running.png) | ![Refactor bench · 390 · light · running](after/bench-390-light-running.png) |

## hall · 1440 · dark · idle

1440 × 1401 · 284 changed pixels (0.0141%)

| Before | After |
|---|---|
| ![Original hall · 1440 · dark · idle](before/hall-1440-dark-idle.png) | ![Refactor hall · 1440 · dark · idle](after/hall-1440-dark-idle.png) |

## hall · 1440 · dark · running

1440 × 1401 · 61 changed pixels (0.0030%)

| Before | After |
|---|---|
| ![Original hall · 1440 · dark · running](before/hall-1440-dark-running.png) | ![Refactor hall · 1440 · dark · running](after/hall-1440-dark-running.png) |

## hall · 1440 · light · idle

1440 × 1401 · 145 changed pixels (0.0072%)

| Before | After |
|---|---|
| ![Original hall · 1440 · light · idle](before/hall-1440-light-idle.png) | ![Refactor hall · 1440 · light · idle](after/hall-1440-light-idle.png) |

## hall · 1440 · light · running

1440 × 1401 · 158 changed pixels (0.0078%)

| Before | After |
|---|---|
| ![Original hall · 1440 · light · running](before/hall-1440-light-running.png) | ![Refactor hall · 1440 · light · running](after/hall-1440-light-running.png) |

## hall · 390 · dark · idle

390 × 2478 · 44 changed pixels (0.0046%)

| Before | After |
|---|---|
| ![Original hall · 390 · dark · idle](before/hall-390-dark-idle.png) | ![Refactor hall · 390 · dark · idle](after/hall-390-dark-idle.png) |

## hall · 390 · dark · running

390 × 2507 · 83 changed pixels (0.0085%)

| Before | After |
|---|---|
| ![Original hall · 390 · dark · running](before/hall-390-dark-running.png) | ![Refactor hall · 390 · dark · running](after/hall-390-dark-running.png) |

## hall · 390 · light · idle

390 × 2478 · 779 changed pixels (0.0806%)

| Before | After |
|---|---|
| ![Original hall · 390 · light · idle](before/hall-390-light-idle.png) | ![Refactor hall · 390 · light · idle](after/hall-390-light-idle.png) |

## hall · 390 · light · running

390 × 2507 · 218 changed pixels (0.0223%)

| Before | After |
|---|---|
| ![Original hall · 390 · light · running](before/hall-390-light-running.png) | ![Refactor hall · 390 · light · running](after/hall-390-light-running.png) |

## rig · 1440 · dark · idle

1440 × 1905 · 49 changed pixels (0.0018%)

| Before | After |
|---|---|
| ![Original rig · 1440 · dark · idle](before/rig-1440-dark-idle.png) | ![Refactor rig · 1440 · dark · idle](after/rig-1440-dark-idle.png) |

## rig · 1440 · dark · running

1440 × 1905 · 104 changed pixels (0.0038%)

| Before | After |
|---|---|
| ![Original rig · 1440 · dark · running](before/rig-1440-dark-running.png) | ![Refactor rig · 1440 · dark · running](after/rig-1440-dark-running.png) |

## rig · 1440 · light · idle

1440 × 1905 · 91 changed pixels (0.0033%)

| Before | After |
|---|---|
| ![Original rig · 1440 · light · idle](before/rig-1440-light-idle.png) | ![Refactor rig · 1440 · light · idle](after/rig-1440-light-idle.png) |

## rig · 1440 · light · running

1440 × 1905 · 146 changed pixels (0.0053%)

| Before | After |
|---|---|
| ![Original rig · 1440 · light · running](before/rig-1440-light-running.png) | ![Refactor rig · 1440 · light · running](after/rig-1440-light-running.png) |

## rig · 390 · dark · idle

390 × 2931 · 44 changed pixels (0.0038%)

| Before | After |
|---|---|
| ![Original rig · 390 · dark · idle](before/rig-390-dark-idle.png) | ![Refactor rig · 390 · dark · idle](after/rig-390-dark-idle.png) |

## rig · 390 · dark · running

390 × 2960 · 13 changed pixels (0.0011%)

| Before | After |
|---|---|
| ![Original rig · 390 · dark · running](before/rig-390-dark-running.png) | ![Refactor rig · 390 · dark · running](after/rig-390-dark-running.png) |

## rig · 390 · light · idle

390 × 2931 · 182 changed pixels (0.0159%)

| Before | After |
|---|---|
| ![Original rig · 390 · light · idle](before/rig-390-light-idle.png) | ![Refactor rig · 390 · light · idle](after/rig-390-light-idle.png) |

## rig · 390 · light · running

390 × 2960 · 151 changed pixels (0.0131%)

| Before | After |
|---|---|
| ![Original rig · 390 · light · running](before/rig-390-light-running.png) | ![Refactor rig · 390 · light · running](after/rig-390-light-running.png) |

## runs · 1440 · dark · idle

1440 × 900 · 50 changed pixels (0.0039%)

| Before | After |
|---|---|
| ![Original runs · 1440 · dark · idle](before/runs-1440-dark-idle.png) | ![Refactor runs · 1440 · dark · idle](after/runs-1440-dark-idle.png) |

## runs · 1440 · dark · running

1440 × 900 · 62 changed pixels (0.0048%)

| Before | After |
|---|---|
| ![Original runs · 1440 · dark · running](before/runs-1440-dark-running.png) | ![Refactor runs · 1440 · dark · running](after/runs-1440-dark-running.png) |

## runs · 1440 · light · idle

1440 × 900 · 92 changed pixels (0.0071%)

| Before | After |
|---|---|
| ![Original runs · 1440 · light · idle](before/runs-1440-light-idle.png) | ![Refactor runs · 1440 · light · idle](after/runs-1440-light-idle.png) |

## runs · 1440 · light · running

1440 × 900 · 104 changed pixels (0.0080%)

| Before | After |
|---|---|
| ![Original runs · 1440 · light · running](before/runs-1440-light-running.png) | ![Refactor runs · 1440 · light · running](after/runs-1440-light-running.png) |

## runs · 390 · dark · idle

390 × 844 · 44 changed pixels (0.0134%)

| Before | After |
|---|---|
| ![Original runs · 390 · dark · idle](before/runs-390-dark-idle.png) | ![Refactor runs · 390 · dark · idle](after/runs-390-dark-idle.png) |

## runs · 390 · dark · running

390 × 844 · 13 changed pixels (0.0039%)

| Before | After |
|---|---|
| ![Original runs · 390 · dark · running](before/runs-390-dark-running.png) | ![Refactor runs · 390 · dark · running](after/runs-390-dark-running.png) |

## runs · 390 · light · idle

390 × 844 · 182 changed pixels (0.0553%)

| Before | After |
|---|---|
| ![Original runs · 390 · light · idle](before/runs-390-light-idle.png) | ![Refactor runs · 390 · light · idle](after/runs-390-light-idle.png) |

## runs · 390 · light · running

390 × 844 · 151 changed pixels (0.0459%)

| Before | After |
|---|---|
| ![Original runs · 390 · light · running](before/runs-390-light-running.png) | ![Refactor runs · 390 · light · running](after/runs-390-light-running.png) |
