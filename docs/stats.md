# How much of Math-Lab is written in which language

Counted on December 26, 2026, with the new tabs Complete the square and Spot the cheat. Comments and empty lines count as well.

| Language | Files | Lines | Share | What it does |
| :--- | ---: | ---: | ---: | :--- |
| JavaScript | 146 | 64,700 | 86 % | The math, drawings and films of every lesson. 22,000 of the lines are tests. |
| CSS | 1 | 3,000 | 4 % | Colors, sizes and places of everything on the page |
| **Rust** | 13 | **6,700** | **9 %** | Paints the pictures in Sphere and in 3D mathematics. 1,200 of the lines are tests. |
| Python | 9 | 300 | 0.4 % | Proofs and examples in the Python workspace. 80 of the lines are tests. |
| HTML | 4 | 260 | 0.4 % | The frame of the page, written as `.astro` files |
| JSON | 1 | 23 | less than 0.1 % | `package.json`, the list of tools |
| **Total** | 174 | **75,000** | | |

Files that a tool writes are not in the table: the finished `index.html`, the compiled Rust and `package-lock.json` (3,900 lines of JSON).

## How far is Rust?

Two of the fourteen lessons run on Rust: **Sphere** and **3D mathematics**. While you turn a picture there, Rust calculates every pixel. In 3D mathematics that is almost three times as fast as the same method in JavaScript ([times](technology.md#why-rust-helps-here)). Both lessons share one compiled file of 157 KB, and only visitors who open one of them download it.

JavaScript does all other math on the site. Python runs only when somebody presses **Run Python**.

| Part | Runs on | Is Rust worth it? |
| :--- | :--- | :--- |
| 3D mathematics | Rust | Done |
| Sphere: slices, rings, balls and a rolled-out sheet in 3D | Rust | Done ([how it works](solids.md)). A round surface has to be calculated pixel by pixel, and that is what Rust is good at. JavaScript adds the labels, the lines, the handles and the flat shapes at the end of a film. |
| Equations with three variables | JavaScript | Perhaps. JavaScript cuts the planes along each other before it paints them. Rust could compare their distances at every pixel instead. |
| Two curves with x³ and very large numbers | JavaScript | Perhaps. A few of them take seconds. Nobody has measured yet how much faster Rust would be. |
| Triangles, Algebra, Calculus and the rest | JavaScript | No. One step takes a tiny part of a second, so nobody would notice a difference. |

## Why GitHub shows other numbers

GitHub shows about a quarter HTML and less Rust than this table. It counts characters instead of lines, and it takes the finished `index.html` for HTML that somebody wrote. Most of that file is JavaScript, packed by a tool.

## Count again

Run this in the project folder:

```sh
for kind in rs py css astro; do
  echo "$kind $(git ls-files "*.$kind" | xargs cat | wc -l)"
done
echo "js $(git ls-files '*.js' '*.mjs' | grep -v /pkg/ | xargs cat | wc -l)"
```
