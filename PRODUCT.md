# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Students and curious adults who want to see why a piece of math is true. They sit at a laptop or desktop with a mouse or trackpad and explore on their own, one idea at a time.

Teachers who show an idea to a class, for example in AP Calculus AB or BC. They need one clear picture for each idea, functions of their own, and questions for the class.

## Product Purpose

Math-Lab lets people move a drawing and watch what changes and what stays the same. Each lesson then explains why, and shows the same math as Python they can run and edit. It succeeds when a visitor can say in their own words why the result has to be true.

## Positioning

A live drawing, the proof behind it and working Python sit side by side in one page. There is nothing to install, no account and no server.

## Operating Context

- Laptop or desktop first. Phones must keep working.
- Published by GitHub Pages from the root of the main branch as one built file, `index.html`.
- The drawings work offline once the page has loaded. Python needs a connection the first time it runs.

## Capabilities and Constraints

- Fourteen lessons: Point, Equations, Algebra, Functions, Geometry (Monge's theorem), Triangles, Pythagorean theorem, Circle, Trigonometry, Limits, Calculus, Proofs, Sphere and 3D mathematics. Another page is the Python workspace.
- A lesson with several ideas has tabs: two in Point, three in Equations, two in Algebra, three in Triangles, two in Pythagorean theorem, two in Functions, five in Circle, three in Trigonometry, four in Limits, five in Calculus, three in Proofs and three in Sphere. Every tab has its own address, such as `#pythagoras/puzzle`, except those in Triangles.
- JavaScript draws the lessons, Rust paints the 3D views of Sphere and 3D mathematics, and Python runs through Pyodide.
- Equations solves equations with one, two or three variables. With one variable, x² and x³ work as well. With two, an equation can be a line, a parabola, a circle or another curve up to x³. With three, everything is a flat plane.
- Functions, Limits and Calculus take any function of x that a visitor types. In Limits and Calculus, up to three letters in it can have sliders. In Move a graph, the letters a, b, c and d belong to the move. In Growth, a is the start and b is the factor of every step. Growth gives no advice about money: every amount is an example. Sums can also use a table of measurements. Motion takes a function of t, the position or the velocity of a car, and keeps apart what people mix up: displacement and distance, velocity and speed, a negative acceleration and slowing down. A teacher of AP Calculus AB or BC should be able to show Limits and Calculus in class, so their words follow the course description of the College Board, and they say what is not part of the course, such as Simpson's rule.
- Circle proves π, 2πr and πr² with films that a hand can stop and take over. The digits of π come from slices with straight edges, with one fraction and one square root for each cut, and only digits that are certain are shown as such. A few numbers of slices, such as 7, need the sine, and the lesson says so. Its real circles and the people who hunted for π have a source in the code. Count π is about an ideal world without friction, and says so. The number of hits is the first digits of π only for 1, 100, 10,000 and 1,000,000 kg. That this goes on for ever is checked for 400 more digits but not proved, and the lesson says that too. Angles in a circle proves that the angle at the edge is half of the angle in the middle, for every place on the same arc. It has to show all three cases: the center on a side, inside and outside the angle. The first case needs only a triangle with two equal sides, and the other two add or take away two of them. One picture shows only one case, and the lesson says so. A visitor can also leave the circle and see that the angle is then larger or smaller.
- The unit circle in Trigonometry has no function to type, only an angle, in radians or in degrees. Its idea is that an angle is a length. Slope of sine, the tab next to it, shows why the slope of the sine is the cosine. It has to be exact for every push h, not only look right for a small one: the slope of the step is cos(θ + h/2) times sin(h/2) ÷ (h/2), and only then h goes to 0. That the second factor goes to 1 is proved in the unit circle, and the lesson links to it. It also shows why Calculus counts angles in radians: in degrees, every slope is π/180 times as large.
- Functions and Limits ask for a guess before they show anything. Every wrong answer comes from a typical mistake and says what is wrong with it. The page finds limits by looking at heights, so it can be unsure, and then it says so. Step by step writes down only what the rules of a course allow, and says when they do not help.
- Complete the square in Algebra finds the lowest point, the roots and the quadratic formula from one picture. It works with fractions and never rounds them. It also handles a negative b, an a that is not 1, and a parabola without roots. With a = 0 there is no square, and the lesson says so.
- Proofs is about what a proof is for. Its first tab, Spot the cheat, shows two pictures that look right and are wrong: 64 = 65 and π = 4. It has to say what each picture gets wrong and what it gets right: the area inside the staircase does come closer to the area of the circle, but its length does not come closer to the way around. Its second tab, Growing box, shows where 2x, 3x² and the product rule come from. It has to say why the corner may go: divided by the step h, it still goes to 0, and being small is not enough. Where a function has no slope, it claims nothing. Its third tab, Chain rule, sends a step through two functions. It has to show that the second slope is read at u = g(x), where the step lands, and not at x. The usual short proof divides by Δu, which can be 0, so the text below gives the proof that also works then.
- Sphere shows real balls as well: a marble, a tennis ball, a soccer ball, the Moon and the Earth. The marble is an ordinary one. The sizes of the others come from the rules of the sport or from NASA, and the lesson says so. Spin a curve takes any function, and a second one for the hole. It stays with discs and washers, as in AP Calculus, and says that the shell method is not part of the course.
- The repository is public. Pupils' or school data must never be added to it.
- Undecided: whether the school's angle measurements become a lesson. No data file exists yet.

## Brand Commitments

- The name is Math-Lab. The logo writes it as "MathLab" next to a white Sigma on a purple tile.
- The Sigma logo and the purple stay.
- The Triangles page is the model for every other lesson: its paper, handles, panel, colors and challenge strip.
- It has to look professionally made.

## Evidence on Hand

The lessons themselves, and proofs that the tests check. There are no testimonials, visitor numbers or study results, so never write any.

## Product Principles

1. Move first, explain second.
2. The drawing is the largest thing on the screen.
3. Every result can be checked, by a proof and by running Python.
4. Lessons work alike. The same control sits in the same place and does the same thing.
5. Nothing stands between a visitor and the lesson: no account, no install, no wait.

## Accessibility & Inclusion

No formal standard has been chosen. Until one is, aim for WCAG 2.2 AA: readable contrast, visible focus, and a way to do everything with the keyboard.
