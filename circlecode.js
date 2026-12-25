// The Python program of the Unit circle: the numbers of the picture, and the limit that the film shows.
import { nice } from './calculus.js'
import { tangent } from './circlewords.js'

// θ in the program: np.pi / 3 for π/3, and a number for the rest
const angle = (theta) =>
  nice(theta).includes('π')
    ? nice(theta).replace(/(\d)π/, '$1 * π').replace('π', 'np.pi').replace('/', ' / ').replace('−', '-')
    : String(+theta.toPrecision(10))
// The three areas nest only in the first quarter, and tan θ does not exist at 90° and 270°.
export const program = (theta) => `import numpy as np

theta = ${angle(theta)}   # the angle, in radians
print("theta =", round(theta, 4), "radians =", round(np.degrees(theta), 2), "degrees")
${tangent(theta) === null ? '# tan does not exist here. The huge number is only there because np.pi is not exactly π.\n' : ''}print("(cos, sin) =", np.cos(theta).round(4) + 0.0, np.sin(theta).round(4) + 0.0, "  tan =", np.tan(theta).round(4) + 0.0)
${theta > 0 && theta < Math.PI / 2 ? 'print("areas: triangle", round(np.sin(theta) / 2, 4), " sector", round(theta / 2, 4), " big triangle", round(np.tan(theta) / 2, 4))\n' : ''}
# A radian is the angle whose arc is as long as the radius.
print()
print("1 radian =", round(180 / np.pi, 4), "degrees")
print("six radii fit around the circle, and 2*pi - 6 =", round(2 * np.pi - 6, 5), "is left")

# Close to 0, sin(theta), theta and tan(theta) are almost the same.
print()
print("theta      sin(theta)      tan(theta)      sin(theta) / theta")
for t in [1, 0.1, 0.01]:
    print(f"{t:<10} {np.sin(t):<15.8f} {np.tan(t):<15.8f} {np.sin(t) / t:.6f}")`
