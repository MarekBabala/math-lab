"""Algebra: solve and evaluate a quadratic equation."""
from math import sqrt


def discriminant(a: float, b: float, c: float) -> float:
    """For ax² + bx + c, the discriminant determines the real roots."""
    return b**2 - 4*a*c


def real_roots(a: float, b: float, c: float) -> tuple[float, ...]:
    """Find real roots of a quadratic (or a nonconstant linear equation)."""
    if a == 0:
        if b == 0:
            raise ValueError("A constant equation has either no roots or all real roots.")
        return (-c / b,)

    delta = discriminant(a, b, c)
    if delta < 0:
        return ()
    if delta == 0:
        return (-b / (2*a),)
    return tuple(sorted(((-b - sqrt(delta)) / (2*a), (-b + sqrt(delta)) / (2*a))))


def evaluate(a: float, b: float, c: float, x: float) -> float:
    """Calculate the value of the polynomial at x."""
    return a*x**2 + b*x + c


if __name__ == "__main__":
    print(real_roots(1, -2, -3))  # (-1.0, 3.0)
