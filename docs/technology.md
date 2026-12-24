# How the playground works

Math-Lab is one web page. All the math happens in the visitor's browser, so there is no server to run or pay for. Three languages share the work: JavaScript, Rust and Python.

## Who does what

| Part of the site | Runs on | Files |
| :--- | :--- | :--- |
| Triangles | JavaScript, drawn as SVG | [`triangles.js`](../triangles.js), [`geometry.mjs`](../geometry.mjs), [`Triangles.astro`](../Triangles.astro) |
| Algebra, Geometry, Pythagorean theorem, Trigonometry, Calculus | JavaScript, drawn on a canvas | [`app.js`](../app.js) |
| 3D mathematics | **Rust**, drawn on a canvas | [`crates/geom-kernel`](../crates/geom-kernel), [`kernel.js`](../kernel.js), `drawSpatial` in [`app.js`](../app.js) |
| Python workspace and proofs | Python, through [Pyodide](https://pyodide.org) | [`python-worker.js`](../python-worker.js), [`triangles.py`](../triangles.py) |
| Layout and style | Astro and CSS | [`Workshop.astro`](../Workshop.astro), [`lab.css`](../lab.css), [`styles.css`](../styles.css) |

**SVG** keeps every line and corner as its own object, which makes corners easy to grab and move. A **canvas** is a grid of pixels, which suits pictures that change completely from one moment to the next. Every canvas uses the full resolution of the screen, up to two pixels for each point of the layout.

## From code to page

Astro packs the layout, styles, fonts and JavaScript into a single file, `index.html`. GitHub Pages publishes that file from the root of the main branch.

Two larger pieces stay outside and load only when someone needs them:

- **Rust** loads when a visitor opens **3D mathematics**. The file is 45 KB.
- **Python** loads when a visitor presses **Run Python** for the first time.

## Rust in the 3D lesson

### See it running

Open **3D mathematics**, press F12, choose the **Network** tab and reload the page. The file `geom_kernel_bg.wasm` in the list is the Rust code, compiled to WebAssembly.

You can also see the difference. JavaScript draws the first picture at once and builds every ball from 504 flat tiles. A moment later Rust takes over and the balls turn perfectly round.

### How Rust paints a picture

1. JavaScript sends a few short lists of numbers: the camera, the floor, the three circles and the formula of the tangent planes.
2. Rust works through the picture row by row. For each row it finds which pixels every surface covers.
3. At each pixel it finds how far away every surface is. On a flat surface that distance grows by the same amount from one pixel to the next. On a ball it comes from the Pythagorean theorem.
4. It paints the farthest surface first and the closest one last. The floor and the planes are see-through, so the colors mix on the way.
5. JavaScript puts the finished picture on the canvas and adds the purple line, the points and the letters.

### Why Rust helps here

Rust is not faster by itself. The gain comes from painting **four pixels in one step**, which JavaScript cannot do. These are the times for one picture, measured with Node 26 on one computer. Yours will differ.

| Same method, written in | 756 × 430 pixels | 1513 × 860 pixels |
| :--- | ---: | ---: |
| JavaScript | 3.1 ms | 10.9 ms |
| Rust, one pixel at a time | 2.8 ms | 10.4 ms |
| Rust, four pixels at a time | **1.1 ms** | **4.0 ms** |

The other lessons stay in JavaScript. All the triangle math for one drag takes about four millionths of a second, so there is nothing left to speed up.

### If Rust cannot run

The JavaScript picture stays. That happens in a browser that is too old or blocks WebAssembly, when the download fails, and if Rust ever stops while drawing. The download is tried again the next time the lesson opens.

### Change the Rust code

You need Rust only for this. Everyone else uses the compiled files in `crates/geom-kernel/pkg`, which are part of the repository.

1. Install Rust with [rustup](https://rustup.rs). It also needs a C compiler, such as `build-essential` on Ubuntu or the Xcode command line tools on a Mac. On Windows, rustup offers to install one.
2. Edit [`crates/geom-kernel/src/scene.rs`](../crates/geom-kernel/src/scene.rs).
3. Run these commands in the project folder:

```sh
npm run test:rust
npm run build:rust
npm run build
npm test
```

The first build downloads the exact compiler named in `rust-toolchain.toml` and takes a minute or two. `npm test` tells you if you forgot to rebuild the Rust code or the page.

## What the tests check

| Command | What it checks |
| :--- | :--- |
| `npm test` | Angles, areas and medians of 2,000 random triangles. The compiled Rust matches its source, the page matches the compiled Rust, and the tangent plane covers the largest ball. |
| `npm run test:rust` | Both planes touch every ball exactly once and never cut into one, the closer ball hides the other, and strange numbers never stop the painter. |
| `npm run test:python` | The Python examples give the right answers. |
