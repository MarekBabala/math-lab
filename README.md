# Math-Lab

An interactive mathematics workshop built as a beginner-friendly programming project. Explore math visually, then learn how to calculate the same results with Python.

## Open the lab

The project is a static website; no build command, backend, database, API key, or AWS service is required.

To work locally from this directory:

```bash
python -m http.server 8000
```

- `-m` runs a Python module as a script.
- `http.server` is Python's built-in development web server.
- `8000` is the port number.

Open <http://localhost:8000/>. Stop the server with Ctrl+C. Do not open index.html as a file: worker and module loading may be blocked by browser security rules.

## Learning modules

| Module | Interactive exploration | Python source |
|---|---|---|
| Algebra | Polynomial graphs, roots, discriminants, vertex | `python/algebra.py` |
| Geometry | Monge's three-circle theorem, tangents, collinearity | `python/geometry.py` |
| Pythagorean theorem | Right triangles, square areas, four-step rearrangement proof | `python/pythagoras.py` |
| Trigonometry | Waves and animated unit circle | `python/trigonometry.py` |
| Calculus | Derivatives and midpoint integration | `python/calculus.py` |
| 3D mathematics | Spheres between common tangent planes | `python/geometry.py` |
| Python workspace | Editable Python and library examples | `python-worker.js` |

## Try a Python module

```bash
python -m python.pythagoras
```

`-m` runs the module inside the `python` package. Change the two legs in its final code block and predict the result before running again. All the reusable calculation modules and unit tests use Python's standard library, so they need no pip install.

Run the tests:

```bash
python -m unittest discover -s tests -v
```

- `discover` finds test files automatically.
- `-s tests` selects the tests directory.
- `-v` displays each test by name (verbose mode).

## How the technology works

- **HTML and CSS:** structure and layout.
- **JavaScript and Canvas:** instant slider calculations and graph rendering.
- **Pyodide:** real Python 3 compiled to WebAssembly, running in a dedicated Web Worker.
- **SymPy:** symbolic math.
- **NumPy:** numerical arrays.
- **Matplotlib:** off-screen chart rendering (Agg backend).
- **GitHub Pages:** static hosting.

The first Python run downloads pinned Pyodide and requested packages from jsDelivr; this requires internet access. The live experiments and the local Python modules are usable without that download. The 3D illustration is an orthographic Canvas projection, not a WebGL engine.

## Publish to GitHub Pages

1. Create a public repository named `math-lab`.
2. Upload all the files and folders from this directory to the root of the `main` branch (including `.nojekyll`).
3. Open Settings → Pages and select **Deploy from a branch**.
4. Select `main`, `/(root)`, and Save. Wait for GitHub's deployment.

The public URL will be `https://marekbabala.github.io/math-lab/` when the deployment succeeds.

## Suggested next steps

- Add quiz feedback and more worked examples.
- Introduce a true WebGL 3D viewer with Three.js.
- Use Plotly.js for additional interactive graph options.
- Add keyboard controls and more accessibility tests.
- Keep the Python math logic independent of the visual interface.

The mathematical demonstrations illustrate formulas numerically; the proof modules also explain the reasoning. The 3D Monge construction requires the indicated nondegeneracy condition. Experimental contributions and test cases are welcome.
