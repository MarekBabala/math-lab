# How much of Math-Lab is written in which language

Counted on December 24, 2026, with the new Calculus lesson. Comments and empty lines count as well.

| Language | Files | Lines | Share | What it does |
| :--- | ---: | ---: | ---: | :--- |
| JavaScript | 57 | 20,500 | 69 % | The math, drawings and films of every lesson, and the description of solids. 3,500 of the lines are tests. |
| CSS | 1 | 2,400 | 8 % | Colors, sizes and places of everything on the page |
| **Rust** | 13 | **6,100** | **21 %** | Paints the picture in 3D mathematics, and every solid that turns around an axis. 1,100 of the lines are tests. |
| Python | 9 | 310 | 1 % | Proofs and examples in the Python workspace. 80 of the lines are tests. |
| HTML | 4 | 230 | 1 % | The frame of the page, written as `.astro` files |
| JSON | 1 | 23 | 0.1 % | `package.json`, the list of tools |
| **Total** | 85 | **29,500** | | |

Files that a tool writes are not in the table: the finished `index.html`, the compiled Rust and `package-lock.json` (3,900 lines of JSON).

## How far is Rust?

One of the nine lessons runs on Rust: **3D mathematics**. While you turn the picture, Rust calculates every pixel, and it is almost three times as fast there as the same method in JavaScript ([times](technology.md#why-rust-helps-here)). The compiled file is 155 KB since it also paints solids. Only visitors who open a lesson that needs it download it.

JavaScript does all other math on the site. Python runs only when somebody presses **Run Python**.

| Part | Runs on | Is Rust worth it? |
| :--- | :--- | :--- |
| 3D mathematics | Rust | Done |
| Slices, rings, balls and a rolled-out sheet in 3D | Rust | Painter done ([how it works](solids.md)). The lessons that use it come next. A round surface has to be calculated pixel by pixel, and that is what Rust is good at. |
| Equations with three variables | JavaScript | Perhaps. JavaScript cuts the planes along each other before it paints them. Rust could compare their distances at every pixel instead. |
| Two curves with x³ and very large numbers | JavaScript | Perhaps. A few of them take seconds. Nobody has measured yet how much faster Rust would be. |
| Triangles, Algebra, Calculus and the rest | JavaScript | No. One step takes a tiny part of a second, so nobody would notice a difference. |

## Why GitHub shows other numbers

GitHub shows about 52 % JavaScript, 38 % HTML, 4 % CSS and 3 % Rust. It counts characters instead of lines, and it takes the finished `index.html` for HTML that somebody wrote. Most of that file is JavaScript, packed by a tool.

## Count again

Run this in the project folder:

```sh
for kind in rs py css astro; do
  echo "$kind $(git ls-files "*.$kind" | xargs cat | wc -l)"
done
echo "js $(git ls-files '*.js' '*.mjs' | grep -v /pkg/ | xargs cat | wc -l)"
```
