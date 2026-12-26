# How the playground works

Math-Lab is one web page. All the math happens in the visitor's browser, so there is no server to run or pay for. Three languages share the work: JavaScript, Rust and Python.

## Who does what

| Part of the site | Runs on | Files |
| :--- | :--- | :--- |
| Triangles | JavaScript, drawn as SVG | [`triangles.js`](../triangles.js), [`geometry.mjs`](../geometry.mjs), [`Triangles.astro`](../Triangles.astro) |
| Point | JavaScript, drawn on a canvas | [`point.js`](../point.js), [`things.js`](../things.js), [`exact.js`](../exact.js), [`digits.mjs`](../digits.mjs) |
| Equations | JavaScript, drawn on a canvas | [`solver.js`](../solver.js), [`curves.js`](../curves.js), [`lines.js`](../lines.js), [`crossings.js`](../crossings.js), [`planes.js`](../planes.js), [`equations.mjs`](../equations.mjs), [`solve.mjs`](../solve.mjs), [`pairs.mjs`](../pairs.mjs) |
| Functions | JavaScript, drawn on a canvas | [`move.js`](../move.js), [`movecode.js`](../movecode.js), [`growth.js`](../growth.js), [`growthdraw.js`](../growthdraw.js), [`growthfilm.js`](../growthfilm.js), [`growth.mjs`](../growth.mjs), [`functions.mjs`](../functions.mjs) |
| Limits | JavaScript, drawn on a canvas | [`near.js`](../near.js), [`laws.js`](../laws.js), [`far.js`](../far.js), [`farinfo.js`](../farinfo.js), [`asks.js`](../asks.js), [`farcode.js`](../farcode.js), [`lanes.js`](../lanes.js), [`swings.js`](../swings.js), [`board.js`](../board.js), [`formula.js`](../formula.js), [`limits.mjs`](../limits.mjs), [`terms.mjs`](../terms.mjs), [`reach.mjs`](../reach.mjs), [`steps.mjs`](../steps.mjs), [`exact.mjs`](../exact.mjs), [`guesses.mjs`](../guesses.mjs) |
| Calculus | JavaScript, drawn on a canvas | [`calculus.js`](../calculus.js), [`slope.js`](../slope.js), [`motion.js`](../motion.js), [`motiondraw.js`](../motiondraw.js), [`motionfilm.js`](../motionfilm.js), [`motion.mjs`](../motion.mjs), [`sums.js`](../sums.js), [`table.js`](../table.js), [`sofar.js`](../sofar.js), [`calculator.js`](../calculator.js), [`functions.mjs`](../functions.mjs), [`numeric.mjs`](../numeric.mjs), [`samples.mjs`](../samples.mjs) |
| Algebra, Geometry, Pythagorean theorem, Trigonometry | JavaScript, drawn on a canvas | [`app.js`](../app.js) |
| Complete the square in Algebra | JavaScript, drawn on a canvas | [`square.js`](../square.js), [`squaredraw.js`](../squaredraw.js), [`square.mjs`](../square.mjs) |
| Proofs | JavaScript, drawn on a canvas | [`cheat.js`](../cheat.js), [`cheatdraw.js`](../cheatdraw.js), [`cheat.mjs`](../cheat.mjs), [`box.js`](../box.js), [`boxdraw.js`](../boxdraw.js), [`box.mjs`](../box.mjs), [`chain.js`](../chain.js), [`chaindraw.js`](../chaindraw.js), [`chain.mjs`](../chain.mjs) |
| The puzzle in Pythagorean theorem | JavaScript, drawn on a canvas | [`puzzle.js`](../puzzle.js), [`pieces.mjs`](../pieces.mjs) |
| Circle | JavaScript, drawn on a canvas | [`pie.js`](../pie.js), [`unroll.js`](../unroll.js), [`rolling.js`](../rolling.js), [`around.js`](../around.js), [`rope.js`](../rope.js), [`inside.js`](../inside.js), [`insidefilm.js`](../insidefilm.js), [`insidedraw.js`](../insidedraw.js), [`slices.mjs`](../slices.mjs), [`around.mjs`](../around.mjs), [`rope.mjs`](../rope.mjs), [`proof.mjs`](../proof.mjs), [`rounds.mjs`](../rounds.mjs), [`blocks.js`](../blocks.js), [`blocksdraw.js`](../blocksdraw.js), [`blocks.mjs`](../blocks.mjs), [`angles.js`](../angles.js), [`anglesdraw.js`](../anglesdraw.js), [`angles.mjs`](../angles.mjs) |
| The unit circle in Trigonometry | JavaScript, drawn on a canvas | [`circle.js`](../circle.js), [`circledraw.js`](../circledraw.js), [`circlefilm.js`](../circlefilm.js), [`circlewords.js`](../circlewords.js), [`circlecode.js`](../circlecode.js), [`circle.mjs`](../circle.mjs) |
| Slope of sine in Trigonometry | JavaScript, drawn on a canvas | [`sine.js`](../sine.js), [`sinedraw.js`](../sinedraw.js), [`sine.mjs`](../sine.mjs) |
| What these lessons share | JavaScript | [`lesson.js`](../lesson.js), [`paper.js`](../paper.js) |
| Sphere | **Rust** paints the solids. JavaScript draws the labels, lines and handles on top | [`stage.js`](../stage.js), [`volume.js`](../volume.js), [`slicing.js`](../slicing.js), [`skin.js`](../skin.js), [`peel.js`](../peel.js), [`flat.js`](../flat.js), [`spin.js`](../spin.js), [`spindraw.js`](../spindraw.js), [`spinfilm.js`](../spinfilm.js), [`spin.mjs`](../spin.mjs), [`ball.mjs`](../ball.mjs), [`solids.mjs`](../solids.mjs) |
| 3D mathematics | **Rust**, drawn on a canvas | [`crates/geom-kernel`](../crates/geom-kernel), [`kernel.js`](../kernel.js), `drawSpatial` in [`app.js`](../app.js) |
| The painter for solids that turn around an axis: slices, rings, a ball, a sheet | **Rust**, drawn on a canvas | [`solids.rs`](../crates/geom-kernel/src/solids.rs), [`solids.mjs`](../solids.mjs), [`kernel.js`](../kernel.js), [the description](solids.md) |
| Python workspace and proofs | Python, through [Pyodide](https://pyodide.org) | [`python-worker.js`](../python-worker.js), [`triangles.py`](../triangles.py) |
| Layout and style | Astro and CSS | [`Workshop.astro`](../Workshop.astro), [`lab.css`](../lab.css) |

**SVG** keeps every line and corner as its own object, which makes corners easy to grab and move. A **canvas** is a grid of pixels, which suits pictures that change completely from one moment to the next.

## Sharp on every screen

A drawing looks blurry when its pixels do not line up with the pixels of the screen. In Math-Lab every canvas has exactly one pixel for each pixel of the screen, on ordinary and on high-resolution screens. [`paper.js`](../paper.js) asks the browser for the exact number and adjusts it when the window changes. Beyond three screen pixels per point of the layout nobody can see the difference, so it stops there.

The drawing also grows with the window. On a large screen the letters, lines and handles grow along with it.

`paper.js` is the shared paper under every canvas lesson. It fits the numbers of a lesson between the buttons and the captions, places the dots on round numbers, and has the pens, labels and handles that all lessons use. Every handle is a real button, so it also works with a finger and with the arrow keys.

## A hundred steps closer

An ordinary number in JavaScript is full after about 16 digits. In **Point**, visitors can go ten times closer a hundred times, and every step needs one more digit.

So [`digits.mjs`](../digits.mjs) counts in whole numbers instead. JavaScript calls them `BigInt`, and they can be as long as you like. The place of a point is its distance from 0, counted in steps of 1/10<sup>120</sup>. ⅓ is then 10<sup>120</sup> divided by 3. Newton’s method gives √2, and a formula that John Machin found in 1706 gives π. The tests compare the first hundred digits of √2 and π with published tables.

On the way there, the camera flies. Its depth is a single number: 3 means that one step on the ruler is 1/1000 long, and between two rulers the number has a fraction. The marks, their numbers, the dots of the paper and the pencil drawings in [`things.js`](../things.js) all follow from it. The drawings have their true size, if 1 is 1 cm, from a ladybug down to a proton.

## Solving is a film

In **Equations**, [`equations.mjs`](../equations.mjs) reads what a visitor types. It counts in fractions, so ⅓ stays ⅓ and no answer is off by a rounding error. Then it solves the equations one step at a time, like a person would on paper.

[`film.js`](../film.js) turns these steps into a film, and [`solver.js`](../solver.js) shows it. It works out in advance which number flies where, and when. The film has one clock, and everything on the screen depends only on the time it shows: the numbers in the air, the rows, the lines and the planes. That is why it can stop at any moment, go one step ahead, or run backwards under your hand.

Every step changes the equations, but never their answer. You can see it in the graph: the lines turn, and their crossing stays where it is. [`curves.js`](../curves.js) draws that for one variable, [`lines.js`](../lines.js) for two and [`planes.js`](../planes.js) for three.

With one variable, a side can also have x² or x³. [`solve.mjs`](../solve.mjs) then looks for the way that a person would take:

1. If x² or x³ stands alone, take the root: x² = 9 has the answers 3 and −3.
2. Bring everything to one side and split it into brackets: (x + 2)(x − 3) = 0. A product is 0 only when one of its brackets is 0. With x³, the first bracket comes from trying small numbers.
3. If no simple brackets fit, build a square: x² − 2x = 1 turns into (x − 1)² = 2, and x is 1 ± √2.
4. Some equations with x³ have no such way. Then the computer closes in on every crossing, one digit after the other.

Only the last way and the roots end in rounded numbers. The page writes them with ≈.

While an equation changes, `curves.js` mixes the old curve with the new one: first a little of the new one, then more and more. Both have the same answers, so every mixture has them as well, and no crossing ever leaves its x. That is also how a curve can fall apart into straight lines: every answer has its own pair of curves, and at the beginning all pairs are the same.

### Two curves

With two variables, an equation can be a curve as well, such as a circle or a parabola. [`pairs.mjs`](../pairs.mjs) solves them like this:

1. Find out what y is. If one equation says y = x + 1, write x + 1 for y in the other one. Now only x is left, and the four ways above solve it.
2. Two circles have the same x² and y². Take one equation away from the other, and only a straight line is left. It goes through both crossings.
3. Put every x back into the easier equation to get its y. The answers come in pairs.
4. Some curves have no short way. Then the computer closes in on all crossings at once.

The page tries every short way and shows the easiest one: few steps, short lines and small powers.

The answers do not come from these steps. [`meet.mjs`](../meet.mjs) finds all crossings first, in a way that works for any two curves up to x³. It turns both equations into one long equation without y, finds every x in it, and looks for the y that fits both. When the curves have a whole line or circle in common, it takes this part out first, so that it does not hide the other crossings. So the steps can be checked: `npm test` puts every crossing into every line of 500 calculations.

[`shapes.mjs`](../shapes.mjs) knows what a curve is. It writes (x − 6)² + y² = 25 when that says more than x² + y² − 12x = −11, and it knows what happens to the equation when a hand pulls at the middle or the edge of a circle. [`trace.mjs`](../trace.mjs) draws curves that have no "y =". It lays a grid over the paper and asks in every corner if the left side is bigger than the right side. The curve runs between corners with different answers.

[`crossings.js`](../crossings.js) puts it all on the paper. When y leaves an equation, its curve turns into upright lines. Mixing the old and the new curve works here, too: both are 0 at every crossing, so every mixture is 0 there as well, and no crossing moves.

### Three planes

Planes cut through each other, so none of them is completely in front. `planes.js` cuts every plane along the others and paints the parts from back to front. After **New numbers** it also looks for a side from which no plane is seen edge-on, because it would look like a line there.

## Any function you like

In **Functions**, **Limits** and **Calculus**, visitors type a function, and the whole lesson follows it. [`functions.mjs`](../functions.mjs) reads the text sign by sign and builds a tree out of it. For 2x + 1, that is a sum of a product and a number. The text never runs as code, so nothing that people type can break the page. If something is missing, one short sentence says what.

One tree is enough for everything else:

- **Height:** f(x) at any x.
- **Slope:** the formula f′, made with the rules of a textbook.
- **Area:** a formula F whose slope is f, if a small table knows one. Otherwise the page says so and adds up.
- **Python:** the same function, written for SymPy.

The letters a, b, c and k stay letters in the tree. A slider only changes the number that a letter stands for.

[`numeric.mjs`](../numeric.mjs) knows no formulas. It asks for heights, like a calculator, and turns them into sums, slopes and zeros. The exact area next to a sum comes from a stricter way:

1. Look for places where f shoots up without end or has no value. If they leave no area, the page says where the trouble is and shows no number.
2. For a polynomial, work with fractions. The area under x² from 0 to 2 is 8/3, not 2.6667.
3. For any other function, cut the area into 32 pieces and look at 15 places in each. Two different sums come out of these places. Where they are the farthest apart, cut again, until they agree in about 12 digits.

Every tab has a film, and it works like the ones in Equations: the drawing follows the time that the film shows. When a hand moves something, the film stops, and what it has changed stays.

A new function does not just appear, either. For 0.6 seconds, the page mixes the old curve with the new one, and it measures the mixture for every picture. That is why all the numbers run along.

The paper moves along as well. From one picture to the next, it always zooms by the same factor. So the way from x² to e^(8x), which is a billion times higher, takes no longer than any other.

A table of measurements has no function between its points. [`table.js`](../table.js) adds up its strips, each with its own width, and never says that a sum is too low or too high, because nobody knows.

### Move a graph

In **Functions**, the new graph is g(x) = a · f(b(x − c)) + d. [`move.js`](../move.js) never moves a picture. It moves points: (p, f(p)) lands on (p ÷ b + c, a · f(p) + d). The film changes one number after the other, first b and c, which belong to x, then a and d, which belong to y.

The two orange points turn this around. When a hand drops one of them, the page works out which numbers bring it there. The first point finds c and d, the second one b and a.

`moved` in [`functions.mjs`](../functions.mjs) writes b(x − c) into the tree of f wherever there is an x. That gives the formula of g, which **Open g in Calculus** hands over to the next lesson.

The dotted curve of the game is drawn by a counter instead of real chance. So everybody gets new curves, and the tests can play the same game again.

### Growth

The tab **Growth** has two pictures. **Chop the year** pays $1 at 100% in more and more parts. [`growth.mjs`](../growth.mjs) lists the balance after every payment, (1 + 1/n)ⁿ at the end, and the drawing and the numbers use the same list.

**Straighten it** squeezes the tall part of the y-axis. A height y is drawn at 1 + (yᵖ − 1) ÷ p, and p goes from 1 to 0. At p = 0 this is 1 + ln y, a log axis, and a·bˣ is a straight line with the slope ln b. This way to get there is our own, not a standard one from textbooks. The numbers on the axis stay the true heights.

### Add an example or a question

The examples are in [`samples.mjs`](../samples.mjs). Each one has a name, a function, two ends and a point, and shows up in the menu of every tab.

Every tab has a list called `tasks`. One question has up to four parts:

- `says` returns the question.
- `done` returns the answer as soon as the drawing is right.
- `solve` returns what **Show me** changes.
- `when` tells for which functions the question makes sense. Leave it out if it always does.

`npm test` tries every question with every example. It fails if one cannot be solved, or if it is solved before anybody has done something.

### A car on a road

The tab Motion needs the moments when the car turns around, because the distance traveled is added up from one turn to the next. [`motion.mjs`](../motion.mjs) looks at the velocity at 2,000 moments and finds each change of sign exactly. A second look at 11,111 moments checks that no turn was missed. If the two disagree, or if there are more than 500 turns, the page says that it cannot follow the car.

### What a calculator does

The guidebook of the TI-84 Plus names the methods behind two of its functions. `nDeriv` takes a small step to both sides and divides. `fnInt` uses the method of Gauss and Kronrod, which looks at a few places that are chosen very well. The tab **Calculator** shows both at work.

We found no public description of the details. So the 15 places, the rule for cutting and the search for a zero are the choice of this page, and the lesson says so.

All these methods can be wrong. A corner has no slope, but `nDeriv` finds one, and a narrow spike can fall between the places. The page compares every answer with its own, more careful one, and warns when they differ.

## Where a curve is heading

**Limits** asks which height a curve is heading for, close to a place or far out. The page has two ways to find that out, and they know nothing about each other.

### With numbers only

[`limits.mjs`](../limits.mjs) knows no rules. It asks a function for its heights, like a calculator, and looks into the function only for what heights cannot show (below):

1. Look at the heights next to the place through a small window. Then take a window that is four times closer, and again, until the 16 digits of the computer are used up.
2. Write down the lowest and the highest height of every window. That makes two rows of numbers.
3. See where the rows go. If both head for the same number, that is the limit. If even the lowest heights climb without end, the answer is ∞. If the two rows stay apart, the heights go up and down forever, and there is no limit.

Far out, the same steps work with windows that are four times farther away each time.

Rounding is the hard part. For a computer, 1 − cos(x) is 0 as soon as x is tiny. So the page keeps track of how far off a height can be, and it stops looking before the rounding takes over. Other heights change so slowly that no row of numbers can tell where they end up. Then the page says that it does not know.

Two more things can hide from the windows.

**Poles between the samples.** x · tan(1/x) has poles as close to 0 as you like, and the samples step over every one of them. So the page also looks into the function. Where the bottom of a fraction, the cosine in a tangent or the sine in a cosecant changes its sign between two neighbours, it is 0 in between. The page finds that place and looks at the two numbers of the computer on both sides of it. If the heights there are far above everything else in the window, that is a pole, unless the top is 0 there as well. Poles in all of the windows closest to the place mean that the heights do not head for a number.

**Numbers that no computer can hold.** x¹⁰⁰/2ˣ climbs to 10¹⁷² and then falls, but a computer has no number for 2ˣ from x = 1,024 on. [`terms.mjs`](../terms.mjs) knows how large such a height is, because it works with logarithms. Where the height itself fits, the page takes it from there, and the windows go on. Where it does not, only the end counts: the biggest heights fall below 10⁻³⁰⁰ and keep falling, which is 0, or even the smallest ones climb above 10³⁰⁰ and keep climbing. If that does not tell, the page says that it does not know, unless the heights had settled on a number before.

A number that holds out to x = 10³⁰ is looked at once more at 10¹⁰⁰, 10²⁰⁰ and 10³⁰⁰, because x/10³⁰⁰ + 1 is 1 for a computer until then.

Some functions turn only beyond everything that a computer can hold. x^0.01/ln(x)¹⁰ falls for a very long time and climbs only after x = e¹⁰⁰⁰, which is about 10⁴³⁴. The numbers cannot tell, and the page is wrong there: it says 0.

As a test, we gave it 158 functions that it had never seen, close to the places where each of them is interesting and far out on both sides. We compared the 330 answers with SymPy and with numbers of 120 digits, and checked by hand where both fail, as they do for poles. None of the answers was wrong, and once it said that it does not know. An earlier list of 609 functions had shown the poles and the large numbers: 36 of its 1,318 answers were wrong, and after the repairs one is (x^0.01/ln(x)¹⁰).

### Line by line

The tab **Step by step** writes a limit down like a teacher at the board. [`steps.mjs`](../steps.mjs) tries to put the place in for x. If that gives something like 0/0, it looks for the move that helps: cancel a common factor, multiply with the conjugate, use a known limit such as sin(u)/u, divide by the highest power, squeeze. L'Hospital's rule comes last. It counts with fractions, roots, π and e, and never rounds.

Before the page shows a solution, it compares it with the numbers from the first way. If the two do not agree, it shows no answer at all. If no rule helps, it says so and shows what the numbers say.

[`formula.js`](../formula.js) sets the lines like a printed book. Every part of a formula has a name, and it keeps that name from line to line. That is how [`board.js`](../board.js) knows where the x + 1 flies to when x − 1 cancels.

### Far away

In **To Infinity and Beyond**, x walks away: 10, 100, 1,000, 10,000. [`reach.mjs`](../reach.mjs) finds the lowest and the highest height that the curve still has beyond x. The film draws them as a box. When the box gets flatter and flatter, the curve has a limit. Soon the box is thinner than a line on the screen, so a lens shows the same piece of the paper many times larger. Very far out, the rounding of the computer is larger than the box. Such heights do not count, and where none is left, there is no lens.

[`terms.mjs`](../terms.mjs) splits a function into its terms and works out how much each of them counts at x. It works with logarithms, so it can also compare numbers with thousands of digits, and write down heights that are too small or too large for a computer, such as 5 · 10⁻⁴³⁵.

### Guess first

Every tab asks for a guess before it shows an answer. The answers to choose from are in [`guesses.mjs`](../guesses.mjs). Each wrong one comes from a typical mistake and says what is wrong with it, with numbers that you can check. For a function that somebody types, the page makes up the answers itself.

## How slices find π

In **Circle**, a circle that is 1 wide rolls along a line, and its rim ends at π. The picture alone cannot say what the digits are, so the lesson measures two other ways around ([`slices.mjs`](../slices.mjs)):

- The straight edges of the slices are shortcuts, so together they are shorter than the rim.
- Straight pieces that touch the rim from outside are a detour, so together they are longer.

With 6 slices these are exactly 3 and 2√3 ≈ 3.4642, so π is in between. When every slice is cut in two, the new numbers come from the old ones, without any angle and without π:

1. The new way outside is 2 · inside · outside ÷ (inside + outside).
2. The new way inside is the square root of the old way inside times the new way outside.

This is what Archimedes did up to 96 slices. The lesson can go on to 2¹⁰⁰, with whole numbers of 70 digits (`BigInt`), as in **Point**. The number below is always rounded down and the number above always up, so 3.1410 < π < 3.1428 is true and not only nearly true. The digits that both numbers share are certain.

The other tabs do not need this. In **Around**, everything is counted in radii, so the picture for a coin is the picture for the Earth. In **Inside**, every slice and every ring is a shape with a place and a turn for each moment ([`proof.mjs`](../proof.mjs)). A test adds up their areas at many moments, because a proof with moving pieces is only right if nothing gets lost on the way.

## Two blocks that count π

In **Count π**, a small block stands between a wall and a heavy block that slides in. There is no friction, and no hit loses energy. With a block that is 100 times as heavy there are 31 hits, with 10,000 times 314, and with 1,000,000 times 3141.

[`blocks.mjs`](../blocks.mjs) counts the hits with whole numbers only (`BigInt`), so no speed is ever rounded. The proof finds the same number in another way:

1. Multiply each speed by the square root of its mass, and draw the two numbers as one point. The energy never changes, so the point stays on a circle.
2. Every hit is a mirror. The mirror of the wall and the mirror of the blocks meet at a small angle α.
3. Two mirrors make a turn of 2α, so the points stand 2α apart around the circle. When there is no room for one more, the hits are over. That gives π ÷ α, rounded up, minus 1.

When the big block is 100 times as heavy, α becomes about ten times smaller, and that is one more digit of π. The rule was checked for up to 400 digits after the 3. Nobody has proved that it works for ever.

Most hits of a real run come in a fraction of a second. The film gives every hit the same time, so that they can be seen, and the text below the lesson says so.

## An angle that stays the same

In **Angles in a circle**, A and B stay where they are, and P rides along the circle. The angle at P is always half of the angle in the middle. [`angles.mjs`](../angles.mjs) describes every point by its degrees on the circle, so half of an arc is exact and nothing is measured on the drawing.

The line from P through the center cuts the angle into two parts. Each part belongs to a triangle with two equal sides, so the angle outside at the center is twice as large. When the center is inside the angle, the two parts add. When it is outside, one part is taken away. The tests check the rule on 4,000 random places, with the coordinates of the points.

A visitor can also pull P off the circle. Inside it the angle is larger, and outside it is smaller. That is the way back: on one side of AB, only the points of the circle see exactly half.

## Complete the square

x² + bx is a square with the side x and two strips with the width b/2. One corner is missing, and it is a square with the side b/2. With that corner, the whole is (x + b/2)².

[`square.mjs`](../square.mjs) counts with fractions made of whole numbers (`BigInt`), so b = 5 gives a corner of 25/4 and not 6.25 with rounding behind it. A root that is not a fraction stays a root, such as −3 + √2, and the decimal number next to it says "≈".

Three cases need more care. When b is negative, the strips are taken away, and the corner is taken away twice, so it comes back once. When a is not 1, the corner counts a times. When the lowest point of a parabola that opens upward is above the axis, there are no roots. With a = 0 there is no square at all, and the page explains that instead of drawing something wrong.

The film is a function of the time. Every picture can be calculated on its own, so visitors can stop the film anywhere, change a number and go on.

## Pictures that cheat

**Proofs** starts with two pictures that look right. Its numbers are in [`cheat.mjs`](../cheat.mjs).

**64 = 65.** Two triangles and two trapezoids make a square of 8 by 8 and then a rectangle of 13 by 5. The slanted edges have the slopes 3/8 and 2/5, which is almost the same. So they do not touch, and a thin gap of exactly 1 square stays open. The sides 3, 5, 8 and 13 are Fibonacci numbers. With the other sizes from 5 to 55, the rectangle is one square too large or one too small, in turn. When it is too small, the pieces lie on top of each other. The tests add up the areas of the pieces at many moments of the film: nothing grows on the way.

**π = 4.** A staircase around a circle that is 1 wide stays 4 long, however many steps it has. Every point of it comes as close to the circle as you like, and the area inside it comes closer to π/4. Only its length does not follow, because the steps never turn into the direction of the circle.

## A box that grows

**Growing box** makes a square, a cube or a rectangle with the sides f(x) and g(x) a little larger. A square with the side x gains two strips, x · h each, and a corner, h · h. Divided by h, that is 2x + h. When h goes to 0, 2x is left.

[`box.mjs`](../box.mjs) finds the pieces in the same way for two or three sides: a piece for every choice of sides that grow. It multiplies the sides of each piece and never takes one large area away from another, so even a tiny corner has the right size. The bars beside the box show every piece divided by h. That is the point of the proof: the corner is not only small, it is small compared with h.

A visitor can type any f and g. If one of them has no slope at that place, such as |x| at 0, the page says so and shows no rule.

## A step through two rulers

**Chain rule** has three rulers: x, u = g(x) and y = f(u). A step Δx on the first one becomes Δu on the second and Δy on the third. A magnifying glass enlarges all three by the same number, so the pieces can be compared. The two stretchings multiply: Δy ÷ Δx = (Δy ÷ Δu) · (Δu ÷ Δx).

This breaks when Δu is 0, because nothing can be divided by 0. So the proof below the picture uses f′(u) as the second factor in that case, and the product is still right. One of the examples shows it. [`chain.mjs`](../chain.mjs) finds the pieces and the slopes for any g and f that a visitor types. Where one of them has no slope or no value, the page says which one, and claims no rule.

## A triangle that turns

**Slope of sine** shows why the slope of the sine is the cosine. A point P on the unit circle is pushed by a small angle h, to Q. The straight step from P to Q has the length 2 · sin(h/2), and it stands at a right angle to the radius at θ + h/2. So the triangle of that radius, turned by a quarter turn and made smaller, is exactly the small triangle of the step.

That gives a formula without any rounding: rise ÷ h = cos(θ + h/2) · sin(h/2) ÷ (h/2). When h goes to 0, the first factor goes to cos θ and the second one to 1. The unit circle has the proof for the second one.

[`sine.mjs`](../sine.mjs) computes the slope with this formula and never as a difference of two heights. For a tiny h, the two heights are almost the same number, and taking one from the other would leave mostly rounding errors.

With degrees, a push of h moves the point only π/180 · h along the circle, so the slope is π/180 · cos θ.

## Pieces of paper

[`pieces.mjs`](../pieces.mjs) calculates the five pieces of the puzzle for any right triangle. The canvas draws them. On top of each piece lies a button that you cannot see, cut to exactly the same shape. That makes a piece as easy to grab as it looks, and it also works with a finger and with the keyboard.

## From code to page

Astro packs the layout, styles, fonts and JavaScript into a single file, `index.html`. GitHub Pages publishes that file from the root of the main branch.

Two larger pieces stay outside and load only when someone needs them:

- **Rust** loads when a visitor opens a lesson that needs it, such as **Sphere** or **3D mathematics**. The file is 157 KB. A few older browsers get a slower one of 168 KB that does the same.
- **Python** loads when a visitor presses **Run Python** for the first time.

## Add a lesson

A new lesson gets the look, the full screen button, the challenge strip and the Python card from the shared layout. You write only the math. Start with the lesson **Geometry**, which is short and stands in `app.js`, and read the [design guide](../DESIGN.md).

1. Add an icon to [`Icon.astro`](../Icon.astro), and the lesson to the list `labs` in [`Workshop.astro`](../Workshop.astro).
2. Write three functions, in a file of their own if they get long:
   - One opens the lesson. It calls `shell()` from [`lesson.js`](../lesson.js) with the sliders, the texts and the picture for people who cannot see it. `ask()` puts a question into the strip below.
   - One draws. `sheet()` from [`paper.js`](../paper.js) fits your numbers onto the paper. Then `curve`, `line`, `dot` and `tag` draw on it, `handle` makes a point that visitors can move, and `piece` makes a piece of paper.
   - One returns the Python program with the numbers of the current drawing.
3. Add an entry to `modules` at the top of [`app.js`](../app.js): the title, a sentence about the lesson, the start values and the three functions as `open`, `draw` and `code`.

For a lesson with tabs, write `parts` instead of the three functions. Each part has its own name, icon and three functions, and all parts share the start values. **Point**, **Equations**, **Algebra**, **Functions**, **Pythagorean theorem**, **Circle**, **Trigonometry**, **Limits**, **Calculus**, **Proofs** and **Sphere** work like this. The `id` of a part ends up in the address, as in `#pythagoras/puzzle`.

## Rust in the 3D lessons

### See it running

Open **3D mathematics**, press F12, choose the **Network** tab and reload the page. The file `geom_kernel_bg.wasm` in the list is the Rust code, compiled to WebAssembly.

You can also see the difference. JavaScript draws the first picture at once and builds every ball from 504 flat tiles. A moment later Rust takes over and the balls turn perfectly round.

### How Rust paints a picture

1. JavaScript sends a few short lists of numbers: the camera, the floor, the three circles and the formula of the tangent planes.
2. Rust works through the picture row by row. For each row it finds which pixels every surface covers.
3. At each pixel it finds how far away every surface is. On a flat surface that distance grows by the same amount from one pixel to the next. On a ball it comes from the Pythagorean theorem.
4. It paints the farthest surface first and the closest one last. The floor and the planes are see-through, so the colors mix on the way.
5. JavaScript puts the finished picture on the canvas and adds the dark line, the points and the letters.

While you turn the view, Rust paints at most 1.5 million pixels per picture, which keeps the movement smooth on very large screens. As soon as the view rests, it paints every pixel of the screen.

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
2. Edit [`crates/geom-kernel/src/scene.rs`](../crates/geom-kernel/src/scene.rs) or [`crates/geom-kernel/src/solids.rs`](../crates/geom-kernel/src/solids.rs) and the files in its folder.
3. Run these commands in the project folder:

```sh
npm run test:rust
npm run build:rust
npm run build
npm test
```

The first build downloads the exact compiler named in `rust-toolchain.toml` and takes a minute or two. `npm test` tells you if you forgot to rebuild the Rust code or the page.

## Solids in Rust

The same engine room paints slices, rings, a ball, a tube, a rolled-out sheet, glass panes and a table with a shadow. [`solids.mjs`](../solids.mjs) describes them as plain data, `Painter.draw_solids` paints them, and [the description of solids](solids.md) has every number and rule. The lesson **Sphere** uses it through [`stage.js`](../stage.js), which also puts the labels, lines and handles in their places in 3D. This is what happens for one picture:

1. JavaScript turns the parts and the camera into three flat lists of numbers.
2. Rust sorts the parts along their axis. A line of sight meets slices in that order, so it takes the nearest one first and looks at a pixel only until something covers it.
3. For each pixel it calculates exactly where the line of sight meets a cylinder, a cone, a sphere, a disc, a plane or the bent sheet. Nothing is made of triangles, so circles stay round at every size, and the light changes smoothly.
4. A pixel that lies next to another surface gets eight more lines of sight. That is what takes the steps out of the edges.
5. Glass and the table get a depth and an alpha at every pixel. All layers are put over the paper from far to near, pixel by pixel, so a pane that cuts through a ball is right everywhere. The shadow is a small picture in the coordinates of the table, blurred and looked up at each pixel.

Parts of a stack, an exact ray caster and the formulas of the solids check each other in `solids.test.mjs` and `npm run test:rust`.

### How fast solids are

These are times for one picture of the scenes in the films, in milliseconds. Each is the fastest of 25 pictures (12 at 2560 × 1440) painted by the compiled file in Chromium 159, in the best of several runs. The computer was shared and busy, and slower than the one behind the times in [Why Rust helps here](#why-rust-helps-here): in the same minutes, the painter of 3D mathematics needed 9.3 ms for 1513 × 860 pixels, where that table says 4.0 ms. So the number in brackets is the time divided by 2.3, an estimate for a computer like that one. Node 26 takes about 15 % longer than Chromium.

| Scene | 1 million pixels | 1.5 million pixels | 2560 × 1440 |
| :--- | ---: | ---: | ---: |
| 8 strips under the curve, glass ball, table | 10.1 (4.3) | 14.2 (6.1) | 36.9 (15.9) |
| 8 coins with a quarter missing | 18.9 (8.1) | 25.6 (11.0) | 63.5 (27.3) |
| 32 coins | 27.6 (11.9) | 36.6 (15.7) | 82.6 (35.5) |
| 64 coins | 38.3 (16.5) | 49.8 (21.4) | 109.5 (47.1) |
| 8 rings sliding onto the glass tube | 28.4 (12.2) | 39.0 (16.8) | 100.4 (43.2) |
| 24 thin rings | 33.3 (14.3) | 43.4 (18.7) | 99.3 (42.7) |
| The sheet, rolled up, 60 % and flat | 13.2, 22.3, 14.3 (5.7, 9.6, 6.2) | 18.0, 30.8, 19.5 (7.7, 13.2, 8.4) | 45.6, 81.8, 49.3 (19.6, 35.2, 21.2) |
| The tube seen from its end | 26.4 (11.4) | 32.1 (13.8) | 63.2 (27.2) |

The goals were 8 ms at 1 million pixels, 14 ms at 1.5 million and 120 ms at 2560 × 1440. At rest, every scene stays below 120 ms at 2560 × 1440 in Chromium, even on this slow computer. While a view moves, the plain scenes are fast enough: strips, 8 coins (just over the goal), and the sheet. Scenes with many coins or rings are not. Of the 40 ms for 64 coins, about 11 ms go to finding the faces, 17 ms to colors and smooth edges, 8 ms to the table and its shadow, and 3 ms to the glass ball. Every pixel next to another face takes eight more lines of sight, and 64 coins have up to 87,000 such pixels, against 18,000 for 8 coins. When such a scene moves, paint fewer pixels, as the 3D lesson does.

## What the tests check

| Command | What it checks |
| :--- | :--- |
| `npm test` | Angles, areas and medians of 2,000 random triangles. The first hundred digits of √2, π and ⅓. In 7,500 equations, 1,000 systems and 500 pairs of curves, no step changes an answer. For 600 pairs of curves, a second method finds the same crossings. In 540 films, every number reaches its box. Equations with x² and x³ have as many answers as their curves have crossings. The slope formulas of 2,900 random functions and the area formulas of 1,700 fit their curves. For 300 functions, the page finds the same limits as SymPy with numbers only, from the left and from the right, and it solves 595 limits line by line with the right answer. In 227 films of the Calculus lesson and in every film of the Functions, Circle, Limits and Sphere lessons and of the unit circle, the pen never gets a wrong number, every calculation on the screen is right, and each question can be solved. The numbers of slices, rings and sheets fit their formulas, and the compiled Rust paints the same faces as an exact ray caster in 50 random scenes. The five pieces of the puzzle fill the big square without a gap or an overlap, for 307 triangles. The compiled Rust matches its source and paints in the colors of the other lessons. The page is up to date, and every lesson is in the menu and has an icon and a Python example. |
| `npm run test:rust` | Both planes touch every ball exactly once and never cut into one, the closer ball hides the other, and strange numbers never stop the painter. For solids: the four-pixel kernels give the hits of a plain one-pixel version, circles are round at every size, flat strips show from both sides, slices that touch leave no gap, glass tints and a solid wins over glass that lies on it, the table has grid lines on whole numbers and a shadow, a sheet is stable while it unrolls, a fading solid fades its shadow, a huge list is quick, and NaN, infinity, 1e300, zero radius and thickness, reversed ranges and exact quarter turns never stop the painter. |
| `npm run test:python` | The formulas in the `.py` files give the right answers. |
