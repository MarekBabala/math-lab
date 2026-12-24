# Math-Lab

[Open The Magic of Triangles](https://marekbabala.github.io/math-lab/#triangles)

Draw one triangle, then use it to explore three ideas. Try guessing what will stay the same before you drag a corner.

1. **Angle sum.** Draw a line through C parallel to AB. Move copies of angles A and B next to C. Alternate interior angles are equal, so the three colored corners fill a straight angle of 180°. The drawing uses full precision. The displayed degrees are rounded together to keep their sum at 180°.
2. **Area.** The longest side makes a handy base because the perpendicular from the third corner lands inside it, even for an obtuse triangle. Cut parallel to the base at half the height. Split the top along the perpendicular and rotate each smaller piece a half turn around its side midpoint. The same pieces fill a rectangle of width b and height h/2. Its area is bh/2. The formula works with any base and its corresponding perpendicular height.
3. **Balance point.** A median joins a vertex to the midpoint of the opposite side. Let M be the midpoint of BC. Traveling two thirds from A to M gives A + ⅔(M − A) = (A + B + C)/3. Starting at B or C gives the same average. This is the center of mass of a flat triangle with uniform density.

## A first coding experiment

Choose **Python proof** and **Run Python**. The first part asks SymPy to simplify the sum of two half-rectangles. Look for the variable that disappears. The second part calculates the area of your drawing two ways.

Try changing the points to A = (0, 0), B = (8, 0) and C = (3, 5). Predict the area. Change only C to (6, 5). What happened? Now change C to (6, 10). Which change doubled the area?

Each run happens in a browser worker using Pyodide 0.27.7. The first run needs an internet connection to download Python and packages from jsDelivr. The interactive diagrams work independently of Python. The workshop also includes algebra, Monge’s theorem, the Pythagorean theorem, trigonometry, calculus and 3D geometry. The Python workspace includes NumPy and Matplotlib examples.

## Develop with Node 26 and Astro

The project uses Node.js 26.15.1 and Astro 7.5.3. With Node 26.15.1 installed, run these commands in the project directory.

```sh
npm ci
npm run dev
```

The first command installs the exact packages in the lockfile. The second starts Astro in the foreground. Open the local address printed by Astro. The development script uses `--ignore-lock` to keep the development server attached to the terminal. Stop it with Ctrl+C.

| File | What to change |
| --- | --- |
| `Workshop.astro` | Layout and subjects |
| `Triangles.astro` | Buttons, diagram and challenge |
| `geometry.mjs` | Angle, altitude, centroid and rotation math |
| `triangles.js` | Drawing and proof animation |
| `triangles.py` | Editable SymPy example used by the workshop |
| `triangle-python.js` | Transfer the current drawing to Python |
| `app.js` | Existing experiments and workspace |
| `crates/geom-kernel/src/scene.rs` | The 3D view, painted pixel by pixel in Rust |
| `kernel.js` | Load the Rust painter and show its picture |
| `lab.css` | Layout, type and colors |

## Test and build

```sh
npm test
npm run build
npm run preview
```

The geometry tests check all three medians, angles, the altitude, area and rotated endpoints across hand-picked shapes and 2,000 seeded sample drawings. The Astro build writes a static site to `dist/`. Preview serves that build. The browser uses a relative worker URL so the same bundle works at the root or at `/math-lab/`.

For optional local Python checks, use a Python environment with pip.

```sh
python -m pip install -r requirements.txt
python triangles.py
npm run test:python
```

Here `-m` runs an installed module, and `-r` reads the dependency list. The test script runs `python -m unittest discover -s . -v`. The `discover` command locates test files, `-s .` sets the starting directory and `-v` prints the name of each test.

## Rust in the 3D lesson

Rust paints the **3D mathematics** lesson. [How the playground works](docs/technology.md) explains how it does that and how to change it. The rest of the documentation is in [`docs/`](docs/README.md).

## Publish

GitHub Pages serves the root of the main branch. Edit the Astro, CSS, JavaScript or Python sources and run `npm run build` before committing. After a change in Rust, run `npm run build:rust` first. The Astro configuration registers `Workshop.astro` as the home page and writes the fully built `index.html` to the repository root as well as `dist/`. Commit the updated HTML alongside the source changes. Keep `.nojekyll`, the Python worker and font licenses at the root. The page loads the compiled Rust from `crates/geom-kernel/pkg`, so commit that folder too.

Everything runs in the visitor’s browser. Node, Astro and Rust are build tools. Visitors do not need an account, a local Python install or a Node server.
