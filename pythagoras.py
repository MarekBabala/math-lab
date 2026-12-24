"""Pythagoras: compute side lengths and understand the area proof."""
from math import hypot, isfinite


def hypotenuse(a: float, b: float) -> float:
    """The hypotenuse of a right triangle with positive legs a and b."""
    if not all(isfinite(v) and v > 0 for v in (a, b)):
        raise ValueError("Both legs must be finite and positive.")
    # hypot(a, b) computes sqrt(a² + b²) robustly.
    return hypot(a, b)


def square_areas(a: float, b: float) -> tuple[float, float, float]:
    """Return the areas of the two leg squares and hypotenuse square."""
    c = hypotenuse(a, b)
    return a*a, b*b, c*c


def rearrangement_area(a: float, b: float) -> float:
    """Outer square minus the area of four congruent right triangles."""
    hypotenuse(a, b)  # Validate that we have a real right triangle.
    outer_square = (a + b)**2
    four_triangles = 4 * (a*b/2)
    return outer_square - four_triangles


if __name__ == "__main__":
    a, b = 3, 4  # Try 5, 12 or 8, 15.
    print("Hypotenuse:", hypotenuse(a, b))
    print("Square areas:", square_areas(a, b))
    print("Rearrangement leaves:", rearrangement_area(a, b))
