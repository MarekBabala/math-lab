"""A symbolic area proof and an exact check on a triangle you can edit."""
from sympy import Point, Line, Polygon, symbols, simplify

# 1. Drop a perpendicular from the top of a triangle.
# The two pieces are halves of rectangles of widths x and b - x.
b, h, x = symbols("b h x", positive=True)
left = x * h / 2
right = (b - x) * h / 2
print("For every triangle:", simplify(left + right))
print("Notice that x disappears!")

# 2. Try the points from the drawing. The longest side is first.
A, B, C = Point(2, 1), Point(12, 1), Point(6, 7)
base = A.distance(B)
height = Line(A, B).distance(C)
area = base * height / 2

# SymPy can also measure a polygon straight from its coordinates.
check = abs(Polygon(A, B, C).area)
print("Base × height ÷ 2 =", round(float(area), 4))
print("Polygon area     =", round(float(check), 4))
print("Exact match?", simplify(area - check) == 0)
