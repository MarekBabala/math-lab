// The film of the Unit circle: when everything happens, where the point is at every moment, where One step
// stops, and what the caption says.
import { ease } from './paper.js'

// A ruler as long as the radius lies on the radius, stands up on the line x = 1 and bends around the
// circle. Five more follow, and 0.283 of a seventh is left. Then any angle θ: its arc unrolls onto the
// line, where sin θ and tan θ stand too, three areas nest, and the lens comes close to A. In the end the
// point goes back to where the visitor had put it, so that nothing jumps when the film starts again.
export const T = {
    fade: 0.6,
    ruler: [0.6, 1],
    swing: [1.2, 2.1],
    bend: [2.3, 3.8],
    wedge: [3.3, 4.1],
    copies: 4.5,
    each: 0.5,
    rest: [7.1, 7.8],
    gone: [8.6, 9.2],
    set: [9.2, 10.1],
    unroll: [10.4, 12.1],
    sin: [12.3, 13],
    tan: [13, 13.8],
    areas: 14.1,
    away: [16.2, 16.7],
    close: [
      [16.7, 18.2],
      [19, 20.2],
      [21, 22.2],
    ],
  },
  films = { story: ['Unroll', 22.2], radii: ['Count the rulers', 8.4], turn: ['Turn the point', 2.6] },
  kind = (s) => s.ask || 'story',
  film = (s) => ({ name: films[kind(s)][0], end: films[kind(s)][1] }),
  // The film shows the visitor's angle if the three lengths can be told apart, and 1 radian if not.
  filmAngle = (theta) => (theta >= 0.2 && theta <= 1.4 ? theta : 1)
// The angle that the picture shows at this moment: the point turns out of A to the angle of the film,
// slides down toward 0 in the same time for every factor of ten, and goes back to the visitor's angle.
export function look(s) {
  const { t, theta } = s,
    phi = filmAngle(theta),
    [first, second, back] = T.close
  if (kind(s) === 'turn') return { theta: theta + (s.aim - theta) * ease(t, 0.2, 2.2) }
  if (!t || kind(s) === 'radii' || t < T.set[0]) return { theta }
  if (t < first[0]) return { theta: phi * ease(t, ...T.set) }
  const down = phi * (0.1 / phi) ** ease(t, ...first)
  if (t < second[0]) return { theta: down }
  if (t < back[0]) return { theta: 0.1 * 0.1 ** ease(t, ...second) }
  return { theta: 0.01 + (theta - 0.01) * ease(t, ...back) }
}
// The times where One step stops
export const stops = (s) => {
    const all = [2.15, 4.15, 8.4, 10.15, 12.15, 13.85, 15.95, 18.2, 20.2, 22.2]
    return kind(s) === 'story' ? all : kind(s) === 'radii' ? all.slice(0, 3) : [2.6]
  },
  // A visitor takes over the angle that the picture shows.
  adopt = (s) => ({ theta: +look(s).theta.toPrecision(4), ask: false }),
  captions = [
    [0, 'Take a ruler as long as the radius.'],
    [T.swing[0] - 0.1, 'Stand it up at A on the line x = 1. It touches the circle.'],
    [T.bend[0], 'Bend it around the circle. It covers an angle of 1 radian.'],
    [T.copies, 'How many rulers fit around the circle?'],
    [T.rest[0], 'Six, and ≈ 0.283 of a seventh: all around is 2π ≈ 6.283 radii.'],
    [T.set[0], 'Take any angle θ. Its arc is θ rulers long.'],
    [T.unroll[0], 'Unroll the arc onto the line x = 1. Its length is θ.'],
    [T.sin[0], 'On the tangent line x = 1 stand two more: sin θ and tan θ.'],
    [T.areas, 'Three areas lie inside each other. So sin θ &lt; θ &lt; tan θ.'],
    [T.away[0], 'Now close in on A. The three lengths crowd together.'],
    [T.close[0][1], 'At θ = 0.1, sin θ ÷ θ ≈ 0.99833.'],
    [T.close[1][0], 'Ten times closer.'],
    [T.close[1][1], 'At θ = 0.01 it is ≈ 0.99998. It heads for 1.'],
    [T.close[2][0], 'Now back to your angle.'],
  ]
