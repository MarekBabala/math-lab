# Geometry & Physics Solver Engine — Consolidated Blueprint & Ideation Log

## 1. Core Vision & Requirements
Build a high-performance, responsive web-based visualization tool for educational geometry and physics, capable of handling both:
1. **Interactive Exploration:** Smooth, sub-millisecond dragging and manipulation of geometric figures in the browser.
2. **Dataset Visualization:** Processing and visualizing school-provided datasets efficiently without freezing the UI thread.

---

## 2. Python vs. Rust vs. WebAssembly (Efficiency & Architecture)

A key architectural decision is keeping each language strictly where it excels to avoid browser bloat and serialization bottlenecks:

| Layer | Technology | Role & Responsibility | Why It Fits |
| :--- | :--- | :--- | :--- |
| **Offline Prototyping & Data Prep** | **Python** | Formula exploration, math prototyping, baseline validation, and cleaning/checking school CSV datasets. | Fast to iterate, interactive, great ecosystem for data exploration. **Kept completely out of the browser runtime** to avoid heavy payload overhead (e.g., Pyodide). |
| **Production Compute Engine** | **Rust → WebAssembly (`.wasm`)** | Heavy geometry/physics solvers and batch dataset evaluation (`batch_triangle_sums`). | Near-native execution speed in the browser sandbox with predictable memory usage and zero garbage collection pauses. |
| **UI Shell & Interactivity** | **Astro JS + React** | Static shell, routing, state management, pointer dragging (`requestAnimationFrame`), and canvas/SVG rendering. | Lightweight shell with fast cold loads; React handles UI state while Astro keeps shipped JS minimal. |

### Performance & Responsiveness Guardrails
* **Avoid Cross-Boundary Object Churn:** Never pass nested JS objects across the JS–WASM boundary inside a drag/scrub loop. Use flat coordinates or contiguous `Float64Array` buffers (`&[f64]` in Rust) to keep memory contiguous and GC pressure near zero.
* **Respect the Frame Budget:** Keep pointer dragging on `requestAnimationFrame`. For tiny single-triangle drags, plain JS is already sub-millisecond—WASM earns its keep on **batch operations** over thousands of dataset rows or heavy spatial queries.
* **Immutable Artifacts:** Pin `wasm-bindgen` / `wasm-pack` versions in CI and serve `.wasm` files as content-hashed, immutable static assets for fast cold loads.

---

## 3. Repository Layout (Trimmed & Practical)

```text
geom-viz/
├── apps/
│   └── web/                  # Astro shell + React canvas/controls
├── crates/
│   └── geom-kernel/          # Single focused wasm-bindgen crate (no workspace sprawl)
└── scripts/
    └── validate_csv.py       # Offline Python script to validate school datasets
```

*(Note: Originally considered a multi-crate monorepo with `crates/solver-core/` and dynamic plugin discovery, which was deferred in favor of a single `geom-kernel` crate until 3+ distinct solvers require it.)*

---

## 4. Slimmed-Down Rust + WASM Kernel (Current Implementation)

To prevent serialization overhead and over-engineering, the core Euclidean triangle angle sum solver uses flat numeric signatures and a contiguous batch evaluator:

```rust
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn triangle_angles_deg(
    ax: f64, ay: f64,
    bx: f64, by: f64,
    cx: f64, cy: f64,
) -> Vec<f64> {
    let abx = bx - ax; let aby = by - ay;
    let acx = cx - ax; let acy = cy - ay;
    let bax = ax - bx; let bay = ay - by;
    let bcx = cx - bx; let bcy = cy - by;

    let angle = |u1: f64, u2: f64, v1: f64, v2: f64| {
        let nu = (u1 * u1 + u2 * u2).sqrt();
        let nv = (v1 * v1 + v2 * v2).sqrt();
        if nu == 0.0 || nv == 0.0 {
            return f64::NAN;
        }
        let cos_t = ((u1 * v1 + u2 * v2) / (nu * nv)).clamp(-1.0, 1.0);
        cos_t.acos().to_degrees()
    };

    vec![
        angle(abx, aby, acx, acy),
        angle(bax, bay, bcx, bcy),
        angle(-abx, -aby, -acx, -acy),
    ]
}

/// Batch evaluator for school datasets: input [ax, ay, bx, by, cx, cy, ...]
/// Output per triangle: [angle_a_deg, angle_b_deg, angle_c_deg, abs_err_from_180]
#[wasm_bindgen]
pub fn batch_triangle_sums(coords: &[f64]) -> Vec<f64> {
    let mut out = Vec::with_capacity((coords.len() / 6) * 4);
    for tri in coords.chunks_exact(6) {
        let angles = triangle_angles_deg(tri[0], tri[1], tri[2], tri[3], tri[4], tri[5]);
        let sum = angles[0] + angles[1] + angles[2];
        out.push(angles[0]);
        out.push(angles[1]);
        out.push(angles[2]);
        out.push((sum - 180.0).abs());
    }
    out
}
```

---

## 5. Archived Ideations & Future Expansion (Post-MVP)

These concepts were brainstormed for when the project scales beyond a single dataset/solver:

### A. Plugin & Schema-Driven UI
* Define a shared Rust `Solver` trait.
* Each solver module exports a parameter schema (types, defaults, validation bounds).
* The frontend dynamically reads the exported schema to render UI controls without modifying frontend code when new solvers are added.

### B. Extended 14-Row Triangle Proof Parameter Schema
Originally drafted to support non-Euclidean geometries and step-by-step formal proof tracing inside Rust (currently simplified to TypeScript-side display and pure Euclidean checks):

| # | Parameter | Type / Default | Validation / Constraint |
|---|---|---|---|
| 1 | `vertex_a` | `[f64; 2]` • Required | Finite coordinates; must be distinct from `vertex_b` and `vertex_c`. |
| 2 | `vertex_b` | `[f64; 2]` • Required | Finite coordinates; must be distinct from `vertex_a` and `vertex_c`. |
| 3 | `vertex_c` | `[f64; 2]` • Required | Finite coordinates; must not be collinear with `vertex_a` and `vertex_b`. |
| 4 | `angle_unit` | `AngleUnit` • `AngleUnit::Radians` | Valid enum variant: `Radians` or `Degrees`. |
| 5 | `geometry_model` | `GeometryModel` • `GeometryModel::Euclidean` | Supported variant: `Euclidean`, `Spherical`, or `Hyperbolic`. |
| 6 | `target_sum` | `f64` • `PI` (`180.0` deg) | Finite; must match selected `geometry_model` (`PI` rad for Euclidean). |
| 7 | `angle_tolerance` | `f64` • `1e-9` | Finite, strictly positive, and `< 0.1` in `angle_unit`. |
| 8 | `collinearity_eps` | `f64` • `1e-12` | Finite and `> 0.0`; rejects triangles with signed area `<= eps`. |
| 9 | `curvature_radius` | `Option<f64>` • `None` | `Some(r)` requires finite `r > 0.0`; required for `Spherical` or `Hyperbolic`. |
| 10 | `proof_strategy` | `ProofStrategy` • `ParallelPostulate` | Valid variant: `ParallelPostulate`, `ExteriorAngle`, or `VectorDot`. |
| 11 | `check_triangle_inequality` | `bool` • `true` | Enforces strict `a + b > c` side-length checks. |
| 12 | `emit_steps` | `bool` • `true` | Populates the returned `Vec<ProofStep>` trace. |
| 13 | `max_steps` | `usize` • `64` | Inclusive range `1..=1024`; bounds emitted proof trace length. |
| 14 | `fail_on_degenerate` | `bool` • `true` | Returns `Err(ProofError::Degenerate)` on zero-area input. |

---

## 6. Immediate Next Steps for the New Project
1. Scaffold `apps/web` (Astro + React) and `crates/geom-kernel` (`wasm-bindgen`).
2. Add `scripts/validate_csv.py` and inspect the actual columns/format of the school-provided dataset.
3. Wire up a `Float64Array` pipeline from the CSV parser directly into `batch_triangle_sums`.

---

## 7. Best Ideas for Math-Lab

*Added on 24 December 2026, after testing the ideas above against the Math-Lab code. Sections 1 to 6 are the original text, unchanged.*

### In use now

| Idea | What Math-Lab does with it |
| :--- | :--- |
| Rust for heavy spatial work (section 2) | Rust paints the 3D lesson, four pixels at a time. That makes it almost three times as fast as the same method in JavaScript. [How the playground works](technology.md) has the details. |
| Plain JavaScript for small drags (section 2) | The triangle lesson did not change. All its math for one drag takes about four millionths of a second. |
| One small Rust crate (section 3) | [`crates/geom-kernel`](../crates/geom-kernel) |
| Flat lists of numbers between JavaScript and Rust (section 2) | JavaScript sends a few short lists and reads the finished picture straight from Rust's memory. |
| Fixed tool versions and a separate `.wasm` file (section 2) | Builds are repeatable. Only visitors who open the 3D lesson download the file. |
| Reject broken triangles (section 5B, rows 1 to 3, 8 and 14) | The site already did this. See `drawable` in [`geometry.mjs`](../geometry.mjs). |

### Best ideas to build next

1. **A triangle on a ball** (section 5B, rows 5, 6 and 9). This is the best new lesson in the blueprint, and it needs no Rust. Walk from the North Pole to the equator, a quarter of the way around it, and back to the pole. That triangle has three right angles, so they add up to 270°. The larger the triangle, the larger the sum. The first lesson should then say "any flat triangle".
2. **A second proof of 180°** (section 5B, row 10). Treat the corners as complex numbers. Then (B − A)/(C − A) · (C − B)/(A − B) · (A − C)/(B − C) is always −1, which is a half turn. SymPy can prove this in a few lines in the Python panel.
3. **The school's measurements** (section 1). If pupils measured angles with a protractor, show their sums next to the proof. Measurements scatter around 180°, and a proof does not. This needs a real file first. Keep pupils' data out of this public repository.

### Left out

| Idea | Why |
| :--- | :--- |
| React and `apps/web` (section 3) | The lessons work without React, which would add at least 69 KB to a 96 KB page, both compressed. Moving the site would also mean setting up publishing again. |
| `batch_triangle_sums` in Rust (section 4) | Plain JavaScript is just as fast. Both take 6 to 9 thousandths of a second for 100,000 triangles. |
| No Python in the browser (section 2) | The Python panel is part of the lessons. It only loads when a visitor presses Run. |
| `requestAnimationFrame` for drags (section 2) | Browsers already group fast pointer moves. A drag at normal speed caused one redraw per frame. |
| Long cache times for the `.wasm` file (section 2) | GitHub Pages sets its own. The page does ask for the exact version it was built with, so old and new files never mix. |
| Plugins and the full 14-row table (section 5) | They pay off with many solvers. Math-Lab has one. |
| `validate_csv.py` (section 3) | There is no dataset to check yet. |

### Fix before reusing sections 4 and 5

* **Angle C is wrong.** The third line in section 4 measures angle A again. With A = (0, 0), B = (3, 0) and C = (0, 4) it returns 90°, 53.13° and 90°, which add up to 233.13°. The line should be `angle(-acx, -acy, -bcx, -bcy)`.
* **Very small angles come out as zero.** `acos` loses them. `geometry.mjs` uses `atan2`, which keeps them.
* **A sum of 180° cannot find bad data.** Any three corners that form a triangle give 180°, even after a typing mistake. Only measured angles can miss it.
* **Row 8 rejects good triangles.** The signed area is negative when the corners run clockwise. Compare its absolute value.
* **Row 6 needs a formula, not a fixed number.** On a ball of radius R, the sum is 180° plus the area divided by R², converted from radians to degrees.
