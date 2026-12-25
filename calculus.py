"""Calculus with numbers only: the slope and the area of f(x) = x²."""


def f(x: float) -> float:
    return x**2


def derivative(x: float) -> float:
    """The exact derivative of x² is 2x."""
    return 2*x


def slope_from_both_sides(x: float, h: float = 0.001) -> float:
    """Estimate the derivative like a graphing calculator."""
    return (f(x + h) - f(x - h))/(2*h)


def strip_width(n: int, start: float, end: float) -> float:
    if not isinstance(n, int) or n <= 0:
        raise ValueError("The number of strips must be a positive integer.")
    return (end - start)/n


def midpoint_area(n: int, start: float = 0, end: float = 2) -> float:
    """Estimate the integral with n strips that are as high as f in their middle."""
    dx = strip_width(n, start, end)
    return sum(f(start + (i + 0.5)*dx)*dx for i in range(n))


def trapezoid_area(n: int, start: float = 0, end: float = 2) -> float:
    """Estimate the integral with n strips that have slanted lids."""
    dx = strip_width(n, start, end)
    return sum((f(start + i*dx) + f(start + (i + 1)*dx))/2*dx for i in range(n))


def simpson_area(n: int, start: float = 0, end: float = 2) -> float:
    """Put a parabola on every two strips. It is 2/3 midpoint and 1/3 trapezoid."""
    if n % 2:
        raise ValueError("Simpson needs an even number of strips.")
    return (2*midpoint_area(n//2, start, end) + trapezoid_area(n//2, start, end))/3


if __name__ == "__main__":
    print("Exact integral:", 8/3)
    print("Midpoint:      ", midpoint_area(8))
    print("Trapezoid:     ", trapezoid_area(8))
    print("Simpson:       ", simpson_area(8))
    print("Slope at 1.5:  ", slope_from_both_sides(1.5))
