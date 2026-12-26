---
name: Math-Lab
description: Interactive math lessons on a sheet of dotted paper
colors:
  purple: "#6146ed"
  purple-text: "#5841db"
  purple-light: "#9582ff"
  wash: "#f5f3ff"
  tint: "#efebff"
  tint-edge: "#d9d1ff"
  ink: "#211f3c"
  strong: "#3b3955"
  text: "#56566e"
  muted: "#68697f"
  pale: "#8a8aa0"
  page: "#f7f8fc"
  soft: "#f5f4fb"
  paper: "#ffffff"
  line: "#e4e4ee"
  edge: "#dcdbe9"
  orange: "#fa873b"
  orange-text: "#bd4b06"
  teal: "#08b5a1"
  teal-text: "#007d6e"
  violet: "#7757fa"
  violet-text: "#6343dc"
  solved: "#e3faf4"
  solved-text: "#00705f"
  warning: "#fff1e4"
  warning-text: "#85450b"
typography:
  display:
    fontFamily: "Manrope, DM Sans, sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 1.22
    letterSpacing: "-1.25px"
  formula:
    fontFamily: "Manrope, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Manrope, DM Sans, sans-serif"
    fontSize: "21px"
    fontWeight: 780
    lineHeight: 1.3
    letterSpacing: "-0.65px"
  question:
    fontFamily: "DM Sans, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 680
    lineHeight: 1.4
    letterSpacing: "-0.35px"
  body:
    fontFamily: "DM Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.68
  explanation:
    fontFamily: "DM Sans, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.58
  label:
    fontFamily: "DM Sans, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 610
  control:
    fontFamily: "DM Sans, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 630
  code:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "14px"
    lineHeight: 1.7
rounded:
  button: "9px"
  box: "10px"
  card: "18px"
spacing:
  tight: "8px"
  panel: "16px"
  cards: "20px"
components:
  button-primary:
    backgroundColor: "{colors.purple}"
    textColor: "{colors.paper}"
    rounded: "{rounded.box}"
    padding: "10px 18px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.purple-text}"
  button-tool:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.strong}"
    typography: "{typography.control}"
    rounded: "{rounded.button}"
    padding: "8px 13px"
    height: "36px"
  button-tool-hover:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.purple}"
  choice:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.strong}"
    rounded: "{rounded.button}"
    padding: "8px 13px"
    height: "36px"
  choice-active:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.purple}"
  tab:
    textColor: "{colors.muted}"
    padding: "10px 3px 13px"
  tab-active:
    textColor: "{colors.purple}"
  menu-item:
    textColor: "{colors.text}"
    rounded: "{rounded.box}"
    padding: "12px 11px"
  menu-item-active:
    backgroundColor: "{colors.tint}"
    textColor: "{colors.purple-text}"
  card:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.card}"
  formula-box:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink}"
    typography: "{typography.formula}"
    rounded: "{rounded.box}"
    padding: "13px 8px"
  challenge-strip:
    backgroundColor: "{colors.tint}"
    textColor: "{colors.ink}"
    typography: "{typography.question}"
    padding: "8px 20px"
  challenge-strip-solved:
    backgroundColor: "{colors.solved}"
    textColor: "{colors.ink}"
  warning-note:
    backgroundColor: "{colors.warning}"
    textColor: "{colors.warning-text}"
    rounded: "{rounded.box}"
    padding: "11px 14px"
---

# Design System: Math-Lab

## Overview

**Creative North Star: "A sheet of dotted paper"**

Every lesson is a sheet of paper with one drawing on it. The visitor picks up a colored point and moves it, and the drawing answers at once. Everything around the paper is there to help with that, so it stays quiet: white cards, thin gray lines and one purple.

The Triangles page set this look, and every other lesson follows it. A visitor who knows one lesson knows them all. The drawing is on the left, the numbers and controls are on the right, and a question to try is below.

**Key Characteristics:**

- The drawing is the largest thing on the screen.
- Color always has a meaning. It never decorates.
- Points with a halo can be moved. Nothing else has one.
- All parts of a lesson fit in the window of a laptop, without scrolling.
- Movement explains something, or there is none. Visitors who asked their computer for less movement see the result at once.

## Colors

White paper on a cool, very light gray page, one purple for actions, and three bright colors that belong to the math.

### Primary

- **Sigma purple** (#6146ed): the logo, the main button and the main curve of a drawing. Purple text uses the slightly darker #5841db.
- **Light purple** (#9582ff): the ring around the element that has the focus, and finished steps.
- **Wash** (#f5f3ff) behind results, and **tint** (#efebff) behind the current menu item and the challenge. Tinted areas have a border in #d9d1ff.

### The three things in a drawing

- **Orange** (#fa873b), **teal** (#08b5a1) and **violet** (#7757fa): the first, second and third thing in a drawing, always in this order. They are the corners A, B and C, the circles A, B and C, and the sides a, b and c.
- Words and numbers use the darker partner of each color: #bd4b06, #007d6e and #6343dc. The bright shades are too pale to read as text.
- In Calculus, each color belongs to a kind of number: orange to heights, the slope of the tangent and everything that a hand holds, teal to widths, steps and the slope between two points, violet to sums, areas and the centered slope. The function itself is purple. Gray parts are an error. An area below the x-axis has stripes, because it counts as negative.
- In Motion, the position and the car are purple, velocity and acceleration are orange because they are slopes, the displacement is violet and the distance traveled is teal.
- In Move a graph, orange is what a and d do to the heights, and teal is what b and c do to the widths. The new graph g is purple. The graph of f before the move is a pale dashed purple line, and the curve to cover is dotted. While the film runs, a card shows how x and y change: beside the drawing on wide paper, above it on a phone.
- In Complete the square, purple is the function and the square x², orange is b, its two strips, the lowest point and everything that a hand holds, and teal is the corner and the roots. A strip that is taken away has stripes. A guess is gray.
- In Growth, the curve is purple, orange is the heights and everything that a hand holds, and teal is a width in time or the factor from one step to the next. Gray is for comparing, such as simple interest.
- In Limits, orange is the place that x comes closer to and the height that everything is heading for. Teal is how far away x still is: the two points, their distance and the boxes around their heights. In Rules, f is purple, g is teal and the result is orange. A guess is a gray dashed line.
- In Circle, teal is the way around, orange is the radius, the width and everything that a hand holds, and violet is the slices and the area. In The number π, orange is also the straight edge of a slice, which is a bit too short, and violet the piece around it, which is a bit too long. A caption changes only when its picture does. In Count π, violet is a hit (the number, the flash and the points), teal the hidden circle, and orange the angle between the two mirrors and what a hand holds. The blocks are plain paper. In Angles in a circle, teal is the arc that P looks at and the angle in the middle, orange the angle at the edge and what a hand holds. Of the two triangles in the proof, one is orange and one violet, and equal angles have the same color and the same number of lines. Radii and chords are ink, and a guess is gray.
- In Unit circle, the angle and its arc are orange, the sine is purple and the cosine teal, as in the waves next to it. The tangent and the ruler are ink. In Slope of sine, purple is also the rise, teal the way to the side, and orange the push h and what a hand holds. The step and the radii are ink, and a guess is gray. When the big triangle has turned, its sides change their colors, because a length to the side has become a rise.
- In Proofs, the pieces are plain paper in slate and sand, so that no color gives the cheat away. Orange is the square that hides, solid as a gap and hatched as an overlap, and everything that a hand holds. Teal is the slope of the triangles' edges and the staircase, violet the slope of the trapezoids' edges, and purple the circle. Ink is what is exact, and gray is a guess. In Growing box, violet is the box, orange the strips and slabs that become the slope, and teal the step h and every piece that goes away. In Chain rule, teal is the step on all three rulers, orange the stretchings, the ring where a slope is read and what a hand holds, and purple the two functions with their threads. In a window that is less than 740px high, the drawing of Proofs is 476px high, so that the question below it stays on the screen.
- In Sphere, orange is a radius and everything that a hand holds, teal is a thickness, a length around the ball and the zone between two planes, and violet is a volume or an area. Coins and belts next to each other are violet and light violet, so that they can be counted. The glass table and the glass around the ball have no color of their own. Until a visitor has guessed, or the film has shown it, the result says "?". In Spin a curve, the function is purple, the curve of the hole is teal, and the line that everything spins around is orange, because a hand can move it.

### Neutral

- **Ink** (#211f3c): titles, values and dark lines in a drawing. It is also the background of code.
- **Strong** (#3b3955) on buttons, **text** (#56566e) for explanations and **muted** (#68697f) for captions and the small numbers on the axes.
- **Pale** (#8a8aa0) only for signs between numbers and for disabled buttons.
- **Page** (#f7f8fc) behind the cards. **Line** (#e4e4ee) around cards and **edge** (#dcdbe9) around buttons.

### Signals

- **Mint** (#e3faf4) means that the visitor solved the challenge.
- **Peach** (#fff1e4) with brown text (#85450b) explains why something does not work with these numbers.

### Named Rules

**The Same Color Rule.** A thing has the same color in the drawing, on its slider and in the formula.

**The Two Shades Rule.** Lines, surfaces and handles use the bright shade, letters use the dark one.

## Typography

**Display Font:** Manrope, for titles, formulas and the logo.
**Body Font:** DM Sans, for everything else, including the letters in the drawing.
**Code Font:** the monospaced font of the visitor's computer.

Both fonts are part of the page, so they look the same everywhere. θ, π and Δ come from the Greek part of Manrope, because DM Sans has no Greek letters.

### Hierarchy

- **Display** (800, 34px, 1.22): the name of the lesson, once per page.
- **Formula** (800, up to 32px): the result that the lesson is about. A long formula gets smaller so that it stays on one line.
- **Title** (780, 21px): the heading of a panel or a text.
- **Question** (680, 17px): the challenge.
- **Body** (400, 16px, 1.68): reading text below the drawing, at most 64 characters wide.
- **Explanation** (400, 15px): the text next to the drawing.
- **Label** (610, 14px): sliders and facts. Values that change use digits of equal width, so they do not jump.
- **Control** (630, 13px): buttons and captions on the paper.

## Layout

The menu is 244px wide. Next to it, the drawing takes all the space that the panel leaves. The panel is 24% of the window wide, but at least 324px and at most 410px.

The first screen holds a whole lesson: the heading, the tabs, the drawing with its panel, and the challenge. The drawing gets all the height that the others leave, and at least 500px (440px in Triangles). The browser works this out, so there are no heights to keep up to date.

- Up to 820px high: tighter gaps in the heading, the panel and the menu.
- Up to 899px high: also a smaller heading (28px) and a lower challenge strip.
- Up to 959px high, in Calculus: when the letters of a function have sliders, the sliders of Slope and Calculator take one row instead of two. The gaps get smaller there, and next to a table as well.
- Up to 1240px wide: a 220px menu and a 310px panel.
- Up to 1120px wide: the menu slides in from the side.
- Up to 760px wide: one column, for phones.
- From 1550px wide: a 262px menu with larger letters. In a window that is also 900px high, everything in the panel is 12% larger.
- From 2200px wide and 1100px high: a 500px panel, with everything in it 30% larger.

On large paper, `paper.js` scales letters, lines and handles up to 1.8 times.

Full screen shows the drawing, the panel and the challenge. The menu, the heading and the tabs go away.

## Elevation & Depth

The page is almost flat. Cards have a thin border and a shadow that is barely visible (`0 3px 8px #31286304, 0 1px 2px #31286304`).

A clear shadow belongs to things that the visitor can pick up: handles (`0 2px 4px #211c5238`), slider thumbs (`0 2px 5px #211c5247`) and pieces of paper. A piece lifts off when it is picked up, and its shadow grows to `0 9px 22px #211c524d`. Only the help window floats above the page (`0 24px 80px #10053133`).

## Shapes

Cards have round corners of 18px, boxes inside them 10px and buttons 9px. Handles are circles. Pieces of paper have straight edges. Lines on the paper have round ends.

Dots on the paper are gray (#d3d3e3), about 28px apart, and always sit on round numbers. Text and values never lie directly on a line. They get a white edge, or a small white slip of paper with a thin border. The length of a side stands in a gap of its dimension line.

A drawing that reaches behind the buttons and captions fades out there. A drawing that fits between them, like the puzzle, needs no fade.

## Components

### Buttons

- **Main button** (purple, 44px high): one per panel. It plays, runs or goes to the next step.
- **Tool** (white, thin border, 36px high): everything else. On hover it turns a very light purple.
- **Square tool** (36 × 36px): grid, full screen and reset, always in this order in the top right corner of the paper.
- **Choice** (at least 42 × 36px): one of several signs, such as ½, ⅓, √2 and π. The chosen one is light purple.
- **Layer**: a tool with a small check mark in the color of the thing that it shows or hides.
- A disabled button is gray.

### Tabs

A lesson with several ideas has tabs above the drawing, each with an icon and one to three words. The open one is purple with a 3px line below it. The menu leads back to the tab that was open before.

### Handles

A colored circle with a white ring and a pale halo, 28px plus the halo, inside a button of at least 48px. The halo grows on hover. Every handle works with the mouse, a finger and the arrow keys. Shift makes the steps larger.

A plain dot with a white ring marks a result. It has no halo, because it cannot be moved.

### Pieces of paper

A piece has a pale fill and a 2.4px edge in the color of the thing that it was cut from. Its area is written in the middle, where it would balance. While a piece is close to its place, a dashed violet outline shows where it will land. With the keyboard, the arrow keys move it and Enter puts it into its place or back.

### Sliders

The thumb looks like a handle. The part of the track before the thumb has the same color as the thing that the slider changes, and the value is on the right above it.

A number that is worth typing stands in a small field above the slider, and both change together. π/2 is fine, too.

### Function

The first thing in the panel of Functions, Limits and Calculus: "f(x) =" and a text field, 44px high, with a small arrow for the examples. The drawing follows every key. While the text has a mistake, the last good function stays, and after a short pause a peach note right below the field says what to change. A field for a number does the same. The note never takes a click, so people can still use what lies under it. When two fields stand below each other, it goes away while somebody types in the other one. The letters a, b, c and k in the text get a slider right below it. A long function gets smaller letters, down to 13px, so that nothing of it is cut off.

### Film

The slider for the time with a small button that goes back to the start, and the purple button below it. They are always the last things in the panel. The button says what the film does, such as "Squeeze" or "Zoom in". A film with steps has the button "One step" as well, and small white gaps in the slider show where it stops. When two of them would be closer than 4% of the film, there are none.

### Lens

A round glass over the paper that shows a small place many times larger. Its tag says what it measures. On narrow paper the tag has only the number. Until the visitor has guessed, or the film has shown it, the number is "?".

### Motion

A road on top, and below it the graphs of position and velocity with one shared axis for the time. Acceleration is a third graph that is off at the start. A caption of the film is short enough for one line on a phone, so the drawing keeps its height. A number has a place beside the curve and the axis, never on them. A box says “?” while its number is the answer to the open question.

### Calculator

The display is dark like a code card: the question in the first row, up to three rows of work, and the answer in large digits on the right. The line below the drawing then says how to write the answer in an exam, or in peach, why not to trust it.

### Panel

It starts with the main result in a tinted box, continues with two numbers side by side and a few facts, and ends with the sliders. Controls stay at the same place while the text above them changes.

A proof in steps starts with numbered circles: the current one is purple, finished ones are light purple. The buttons for the next step come last. A proof that runs by itself has a slider for its progress, and a purple button that plays and pauses it.

### Equations

An equation is a row with a thin border, in the dark shade of its line or plane. It is a text field: a small pencil on the right says so, and a click shows what the visitor typed. The numbers of a system stand in columns, so equal letters are below each other. While a row changes, it has the pale shade of its color. An answer box says "x = ?" until its number arrives. There is one box for every answer, in the order of the crossings on the graph. "x ≈" announces a rounded number.

The calculation below the equation grows line by line. When the room runs out, the oldest lines leave at the top. With x² and x³ the lines stand in the middle, because one side can be much longer than the other.

Two equations with a curve stay at the top, each with its number. The lines below start below each other, in the color of the equation that they continue. A part that comes from the other equation keeps its own color. An x and its y share one box, with x above y. The boxes stand side by side, four of them in two rows, and more in rows of three. All lines have the same size. Only a very long one gets smaller letters, and one that would be longer than about 32 characters is worked out at once.

### Challenge strip

A ruler and a pencil, one question, and sometimes an answer field or a button that shows the answer. It turns mint as soon as the drawing answers the question, and then says what the visitor found out.

Some questions ask for a guess: "Guess first", with a few answers as small buttons. A click starts the film, which shows why. The strip turns mint and says "You got it!", or it says "Not quite", and one sentence explains the mistake. After a wrong guess, the right answer turns mint when the film is over. The guess itself stays in the drawing as a gray mark with a name, such as “Your guess: 3.5”, and every answer has a mark of its own. The strip has the same height for every answer, so the drawing never moves when somebody chooses. Nothing on the screen may give the answer away before the guess.

### Code card

Dark ink with colored Python. The same card shows the example below a lesson and the editor in the workspace.

### Focus

A 3px ring in light purple, 2px away from the element. On sliders and handles it sits around the thumb, so it never covers a label.

## Movement

Movement shows where something comes from. A number that changes sides flies there, with two pale copies behind it. A new number drops into its place. A line, curve or plane changes together with its equation. When an equation splits into brackets, its curve falls apart into one line for each answer. When a letter leaves an equation, its curve turns into upright or flat lines through the same crossings. A step that does not move the curve sends a light along it.

- A flying number takes 0.75 seconds. A movement that a visitor starts begins at once.
- Everything starts and ends slowly. A movement that is interrupted goes on from where it is.
- A long movement has a slider and a button that stops it.
- Things that pass by, such as the drawings in Point, are drawn in pencil gray. Color belongs to the math.
- With less movement, the result is there at once. Nothing flies, turns or swells.

## Do's and Don'ts

### Do:

- **Do** build a new lesson with `shell()` in `lesson.js` and the pens in `paper.js`. It then looks and works like the others.
- **Do** let the visitor move the math itself. A slider is the second way, not the first.
- **Do** round the numbers people read, and write a real minus sign (−).
- **Do** check a change at 1366 × 768, 1440 × 900, 1920 × 1080 and on a phone.

### Don't:

- **Don't** give a halo to a point that cannot be moved.
- **Don't** use orange, teal or violet for decoration.
- **Don't** show the same number twice in the panel.
- **Don't** write a new color value into `lab.css`. Use the variables at the top of the file.
- **Don't** add a second purple button to a panel.
- **Don't** change the Sigma logo or the purple.
