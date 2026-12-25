# Solids that turn around an axis

[`solids.mjs`](../solids.mjs) describes a picture of slices, rings, a tube, a ball, a rolled-out sheet, glass panes and a table as plain data. Rust paints it ([`crates/geom-kernel/src/solids.rs`](../crates/geom-kernel/src/solids.rs)). This page is for anyone who builds a lesson on top of it, and for anyone who writes a second painter for browsers without Rust. Such a painter has to look the same, so every rule that matters is written down here.

Browsers that cannot run vector instructions (Safari before 16.4, for example) get a second compiled file, made from the same Rust code without them. It paints the same pictures to the last bit, only about three times slower. See [Every browser](#every-browser).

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
| `slices(f, from, to, n, options)` | `n` slices of the solid that `f` turns around the axis. `rule` is `'left'`, `'middle'` or `'right'`. `gap` leaves out a share of every slice. `pull` slides the slices apart. `hole` is a function or a number for a washer. `keep` is the part of the turn that is there. `smooth` (0 to 1) takes the light of the wall, and of the flat ends between the slices, from the round solid that `f` makes. `colors`, `cut`, `alpha`, `axis`, `at` |
| `slice({ from, to, radius: [r0, r1], hole, keep, ... })` | one slice, disc, washer, cone or strip |
| `ballPiece({ center, radius, base, top, axis })` | half a ball standing on its face, or a whole one |
| `ring({ radius, center, from, to, tau })` | a ring of a ball between two planes on its way to the tube: `R(x) = (1 - tau) sqrt(r² - x²) + tau r` |
| `rings(radius, n, { tau })` | `n` rings of equal height. `tau` can be a function of the number of the ring |
| `skin(radius, from, to, options)` | a smooth skin of any curve |
| `sheet({ radius, kappa, from, to, stripes })` | the wall of the tube, cut along the top and rolled out: `P(x, s) = (x, -r + (1 - cos κs)/κ, sin(κs)/κ)`, −πr ≤ s ≤ πr. κ = 1/r is the tube, κ = 0 is flat. Stable all the way |
| `ball`, `tube`, `pane`, `table` | glass and the table. A `ball` with alpha 1 is a solid. Glass around a solid of the same radius loses its tint, because a solid wins within three quarters of a pixel: make the glass a little wider (the lesson Sphere takes 1.015 r) |

A slice that is turned by 0° is a flat strip with no thickness. It can be seen from both sides, and it is the start of the film in which strips spin into slices. Slices of up to 200 are fine.

`smooth` is for the film in which coins melt into a ball. At 0 every slice is lit as the cylinder or cone that it is. At 1 the normal of its wall, and of the flat ends where one slice steps down to the next, is the normal of the solid at that place, so that 200 slices in one color are lit exactly like the solid: inside the outline the two pictures differ by 3 levels at the most. In between the normals are mixed. The volume does not depend on it. The faces of a missing wedge are never smoothed. They are `cut`, which is pale violet (`PALE_VIOLET`, `#d9d1ff`, the tint that the strips in Sums have) unless a part says otherwise.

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

These rules are the same in every painter. The constants are in `kernel.rs`, `glass.rs` and `shadow.rs` of the Rust crate, and in `lit` of `solids.mjs`, which a test compares with the painted pixels of a ball.

- **Light** comes from the upper left and the front and does not turn with the camera: the direction to it is (−0.36, 0.75, 0.55). For a surface turned toward the viewer, `key` is the cosine between its normal and that direction (−1 to 1) and `up` the cosine with straight up. The light wraps a little around the far side, so that a ball keeps a round gradient and does not end in a flat plateau: `dark = 1 − clamp((key + 0.35) / 1.35)`. In the dark, every channel `c` of a color loses `dark · (d + 0.12 · −ln(c / 255))`, with `d` = (0.28, 0.30, 0.10) for red, green and blue. Blue loses least and dark channels lose more, so violet gets deeper and more violet and orange stays orange, never brown. What faces down gets pale violet back from the table: `+ (196, 182, 255 − c) · 0.22 · max(−up, 0) · dark`. Where a surface faces the light, a soft white spot shines: `+ (255 − c) · 0.55 · max(key, 0)²⁴`. 
- **A surface without an inside** (skin, sheet) is seen from both sides. The side that faces away from the axis is colored. The other is mixed 35 % with white. The normal that faces the viewer lights it.
- **Flat faces** (the ends of slices and the faces where a wedge is missing) have their own constant normal, so they differ in brightness from the round wall. The faces of a wedge are colored with `cut`.
- **Thin lines** are drawn where parts meet: the ends of every slice, ring and stripe, and the rim of every flat end. 1 CSS pixel wide, `1 − 0.42 · line` times the color, where `line` is the share of the pixel that the line covers. A line around a point (a ring that ends at a pole) is left out. When the parts are only a few pixels wide the lines would beat against the pixels, so they fade with the width `p` of the part on the screen in CSS pixels, by `clamp((p − 2.5) / 4)`, and the colors of two neighbors come together by the same rule. Sixty-four slices at 350 pixels are one smooth color with no moiré.
- **Edges** have no steps. A pixel that has a neighbor showing another surface is painted from eight lines of sight inside it. This is left out where all neighbors have colors within 5 levels of it, which cannot be told apart. A gap narrower than a pixel between pixels that show the same stack (a slit between two rings that slide) would only make dots that come and go, so the share of lines of sight that pass through it counts as `smoothstep((share − 0.25) / 0.65)`: the slit opens when it is wide enough to be steady. Lines between the segments of one smooth ring need no extra lines.
- **Glass** has a low alpha in the middle and gets denser toward its outline: `alpha + rim · (1 − |n · eye|)³`, denser still where it faces the light, with a line 1.4 CSS pixels wide along the outline (alpha 0.34, color (150, 138, 226)), so that clear glass has an edge on white paper. Where a ball faces the light, a crisp spot of white shines (`max(key, 0)³²`, up to 0.75 opaque), and its far side is a little denser (up to 0.10), so that the spot has something to shine on. A tube has the same, with a ring of the same line at both ends.
- **Order**: every part is put over the paper at its depth, far to near, at every pixel. A solid wins over glass that lies on it within three quarters of a pixel.
- **The table** is pale glass with grid lines on whole multiples of `step`, one CSS pixel wide. Lines of one family fade out when they come closer than 8 CSS pixels (`clamp((distance − 3) / 5)`, so they are gone at 3), because a hatched band is no grid. The border is a line of its own and stays. The table does not fade out at its edges: a small table has four edges, as the floor in 3D mathematics.
- **The shadow** is the shadow of every solid along the light onto the table. It turns the glass toward (72, 50, 175) by at most 0.4, where a solid touches the table, and by `0.4 / (1 + h / 400)` where what throws it is `h` CSS pixels above it, so it is darkest at the contact and pale at its far end. Its edge reaches about 12 CSS pixels into the light, the same at every density, so a picture does not change when the screen sharpens it. Glass throws a faint shadow of a quarter of that, so that a glass ball sits on the table. A sheet throws the shadow of the whole strip it sweeps, not of its lines.
- **Paper** is white, `(255, 255, 255)`, and every pixel of the picture is opaque.

## Every browser

`kernel.js` asks the browser once, with a tiny module that holds one vector instruction (`WebAssembly.validate`). A browser that accepts it loads `geom_kernel_bg.wasm`. Any other loads `geom_kernel_plain_bg.wasm`. Both are made by `npm run build:rust` ([`build.mjs`](../crates/geom-kernel/build.mjs)) from the same Rust code, the second with `RUSTFLAGS` set to `-C target-feature=-simd128`, which wins over `.cargo/config.toml`. `build.mjs` checks that `geom_kernel.js`, the JavaScript that starts a file, is byte for byte the same for both. The fingerprint `pkg/source.sha256` covers the sources and `build.mjs`, `astro.config.mjs` copies both files into `dist`, and `kernel.test.mjs` checks that the plain file is valid, has no vector features, and paints the same bytes as the other, for the solids and for 3D mathematics.

The pictures of the two files are identical to the last bit: in 516 pictures of the solids (43 scenes of the films, six cameras each, at 756 × 430 and at 350 × 300 with density 2) and in 80 pictures of 3D mathematics, no byte differs. The plain file is about 2.7 times slower in Chromium and 2.9 times in Firefox, which is why a lesson paints fewer pixels while something moves.

## What is checked

- `solids.test.mjs` compares the numbers with their formulas, the colors of a painted ball with `lit` on its lit and its dark side, and the picture of the compiled Rust with an exact ray caster ([`solids.ray.test.mjs`](../solids.ray.test.mjs)) in 50 random scenes, with turns of almost a whole turn and sheets that are almost flat among them. The ray caster shares no code with Rust. It also checks that 200 slices with `smooth` are the ball, that a shadow is darkest at the contact, that clear glass has a rim, that dense grid lines fade, and that lists of the wrong length and pictures of no pixels stop nothing.
- `kernel.test.mjs` checks that the plain file is valid, has no vector features, and paints the same bytes as the other.
- `npm run test:rust` checks the four-pixel kernels against a plain one-pixel version, round shapes at every size, flat strips from both sides, slices that touch with no gap, a turn of almost a whole turn, a sheet that is nearly flat, a gap narrower than a pixel, glass and shadow, a sheet that is stable when it unrolls, and strange numbers: NaN, infinity, 1e300, zero radius or thickness, a range that runs backward, no slices, yaw and pitch of exactly 0° and 90°.
- Outside the tests, 6,400 random scenes of every kind of part, with cameras along and across the axis, were compared with the ray caster at 1.6 million random pixels after the last repair. Six pixels differed, all at a grazing edge or between two surfaces that lie on each other.
