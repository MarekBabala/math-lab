# Solids that turn around an axis

[`solids.mjs`](../solids.mjs) describes a picture of slices, rings, a tube, a ball, a rolled-out sheet, glass panes and a table as plain data. Rust paints it ([`crates/geom-kernel/src/solids.rs`](../crates/geom-kernel/src/solids.rs)). This page is for anyone who builds a lesson on top of it, and for anyone who writes a second painter for browsers without Rust. Such a painter has to look the same, so every rule that matters is written down here.

## Use it

```js
import * as S from './solids.mjs'
import { loadSolids } from './kernel.js'

const R = 2
const scene = [
  S.table({ y: -R }),
  S.slices((x) => Math.sqrt(R * R - x * x), -R, R, 8, { keep: [Math.PI / 2, 2 * Math.PI] }),
  S.ball({ center: [0, 0, 0], radius: R }), // see-through glass around it
  S.pane({ plane: 'x', value: 1.2, size: [2, 2] }), // a teal knife
]
const camera = S.camera({ yaw: 24, pitch: 16, scale: 77.5, width: 756, height: 430 })

const paint = await loadSolids() // null if this browser cannot run Rust
paint?.(ctx, scene, camera) // fills the whole canvas
const label = S.project(camera, [1.2, 2, 0]) // { x, y, depth } in CSS pixels, for letters over the picture
console.log(S.volume(scene.flat()), S.zone(R, -0.5, 1))
```

A picture is a pure function of the scene and the camera. To animate, build the scene again for every moment from the film time. Nothing is kept between pictures. To hide a part, leave it out. To fade a part, give it an alpha: glass (ball, tube, pane, table) and also solids. A solid that fades shows its first surface only, and its shadow gets lighter with it.

## The world and the camera

x to the right, y up, z toward the viewer at yaw 0. A point beside the x-axis is `(x, r cos t, r sin t)`: t = 0 is up, 90° is toward the viewer, 180° is down, 270° is away. A part can turn around the y-axis instead (`axis: 'y'`). Its angles then start one step along: `(r sin t, y, r cos t)`, so t = 0 is toward the viewer. `at` says where the axis line runs: `[y, z]` for the x-axis and `[z, x]` for the y-axis.

The camera is orthographic. Yaw and pitch are in degrees in `S.camera`, `scale` is CSS pixels per unit, `center` is the point in the middle of the picture, `density` the screen pixels per CSS pixel. Leave `density` out, and `loadSolids` reads it from the canvas (`lists` takes 1), so that one camera serves every screen.

```
eye   = (sin yaw cos pitch, sin pitch, cos yaw cos pitch)
right = (cos yaw, 0, -sin yaw)
up    = (-sin yaw sin pitch, cos pitch, -cos yaw sin pitch)
pixel = middle + ((p - center) . right, -(p - center) . up) * scale
depth = -(p - center) . eye        smaller is closer
```

Yaw and pitch of exactly 0° or 90° are fine. A flat part seen exactly edge on is not seen at all.

## The parts

| Builder | What it makes |
| :--- | :--- |
| `slices(f, from, to, n, options)` | `n` slices of the solid that `f` turns around the axis. `rule` is `'left'`, `'middle'` or `'right'`. `gap` leaves out a share of every slice. `pull` slides the slices apart. `hole` is a function or a number for a washer. `keep` is the part of the turn that is there. `colors`, `cut`, `alpha`, `axis`, `at` |
| `slice({ from, to, radius: [r0, r1], hole, keep, ... })` | one slice, disc, washer, cone or strip |
| `ballPiece({ center, radius, base, top, axis })` | half a ball standing on its face, or a whole one |
| `ring({ radius, center, from, to, tau })` | a ring of a ball between two planes on its way to the tube: `R(x) = (1 - tau) sqrt(r² - x²) + tau r` |
| `rings(radius, n, { tau })` | `n` rings of equal height. `tau` can be a function of the number of the ring |
| `skin(radius, from, to, options)` | a smooth skin of any curve |
| `sheet({ radius, kappa, from, to, stripes })` | the wall of the tube, cut along the top and rolled out: `P(x, s) = (x, -r + (1 - cos κs)/κ, sin(κs)/κ)`, −πr ≤ s ≤ πr. κ = 1/r is the tube, κ = 0 is flat. Stable all the way |
| `ball`, `tube`, `pane`, `table` | glass and the table. A `ball` with alpha 1 is a solid |

A slice that is turned by 0° is a flat strip with no thickness. It can be seen from both sides, and it is the start of the film in which strips spin into slices. Slices of up to 200 are fine.

The rings of the ball at τ = 0 are exact pieces of a sphere, and at τ = 1 exact cylinders. Between them the profile is a smooth curve with a corner every 3° (the `step` option) and the exact normal at each corner.

## The numbers

`S.lists(scene, camera)` gives `{ camera, parts, profiles }`, the flat lists that `Painter.draw_solids` reads. Their layout is at the top of [`solids.mjs`](../solids.mjs) and of [`solids.rs`](../crates/geom-kernel/src/solids.rs).

The numbers of a picture come from the same data that is painted:

| Function | Result |
| :--- | :--- |
| `S.volume(parts)` | the volume of slices and ball pieces, exact: π w (r0² + r0 r1 + r1²)/3, a ball piece by its integral, minus the hole, times the share of the turn |
| `S.area(parts)` | the area of rings and skins. A zone of a ball is exactly 2π r h, wherever it is. A sheet is its length times its height |
| `S.zone(r, from, to)` | 2π r h |
| `S.sheetSize(sheet)` | `{ length: 2π r, height }` |
| `S.bounds(scene)`, `S.fit(scene, options)` | the box around the solids, and a camera that shows all of it |

Middle slices of a ball are 1 + 1/(2n²) of its volume, and left or right slices 1 − 1/n².

## How it should look

These rules are the same in every painter.

- **Light** comes from the upper left and the front and does not turn with the camera: the direction to it is (−0.36, 0.75, 0.55). A surface with the cosine `f` between its normal and that direction (0 if negative) takes the color `c + (shadow − c) · 0.3 (1 − f)`, with shadow (60, 50, 120), and then `+ (255 − c) · 0.45 f¹⁶`. This is the light of the lesson 3D mathematics.
- **A surface without an inside** (skin, sheet) is seen from both sides. The side that faces away from the axis is colored. The other is mixed 35 % with white. The normal that faces the viewer lights it.
- **Flat faces** (the ends of slices and the faces where a wedge is missing) have their own constant normal, so they differ in brightness from the round wall. The faces of a wedge are colored with `cut`.
- **Thin lines** are drawn where parts meet: the ends of every slice, ring and stripe, and the rim of every flat end. 1 CSS pixel wide, `1 − 0.42 · line` times the color, where `line` is the share of the pixel that the line covers. A line around a point (a ring that ends at a pole) is left out.
- **Edges** have no steps. A pixel that has a neighbor showing another surface is painted from eight lines of sight inside it. Lines between the segments of one smooth ring need no extra lines.
- **Glass** has a low alpha in the middle and gets denser toward its outline: `alpha + rim · (1 − |n · eye|)³`. The front of a glass ball also gets a soft highlight where it faces the light.
- **Order**: every part is put over the paper at its depth, far to near, at every pixel. A solid wins over glass that lies on it within three quarters of a pixel.
- **The table** is pale glass with grid lines on whole multiples of `step`, one line wide. Its shadow is the shadow of every solid along the light onto the table, blurred over about 14 CSS pixels (the same softness at every density, so that a picture does not change when the screen sharpens it), darkening the glass by up to 50 % toward the shadow color. A sheet throws the shadow of the whole strip it sweeps, not of its lines.
- **Paper** is white, `(255, 255, 255)`, and every pixel of the picture is opaque.

## What is checked

- `solids.test.mjs` compares the numbers with their formulas, and the picture of the compiled Rust with an exact ray caster ([`solids.ray.test.mjs`](../solids.ray.test.mjs)) in 50 random scenes. The ray caster shares no code with Rust.
- `npm run test:rust` checks the four-pixel kernels against a plain one-pixel version, round shapes at every size, flat strips from both sides, slices that touch with no gap, glass and shadow, a sheet that is stable when it unrolls, and strange numbers: NaN, infinity, 1e300, zero radius or thickness, a range that runs backward, no slices, yaw and pitch of exactly 0° and 90°.
