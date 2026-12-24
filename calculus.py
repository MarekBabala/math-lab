"""Calculus: derivatives and midpoint approximation for f(x) = x²."""


def f(x: float) -> float:
    return x**2


def derivative(x: float) -> float:
    """The exact derivative of x² is 2x."""
    return 2*x


def midpoint_area(n: int, start: float = 0, end: float = 2) -> float:
    """Estimate the integral using n equal-width midpoint rectangles."""
    if not isinstance(n, int) or n <= 0:
        raise ValueError("Rectangle count must be a positive integer.")
    dx = (end - start)/n
    return sum(f(start + (i + 0.5)*dx)*dx for i in range(n))


if __name__ == "__main__":
    print("Exact integral:", 8/3)
    print("Approximation:", midpoint_area(8))
