"""Check the dissection and both area calculations with exact SymPy arithmetic."""
import unittest
from sympy import Line, Point, Polygon, simplify, symbols


class TriangleProof(unittest.TestCase):
    def test_symbolic_width_cancels(self):
        b, h, x = symbols("b h x", positive=True)
        self.assertEqual(simplify(x*h/2 + (b-x)*h/2), b*h/2)

    def test_independent_area(self):
        for xy in [((0, 0), (4, 0), (0, 3)), ((2, 3), (5, 8), (4, 2)),
                   ((-4, 1), (4, 1), (0, 2)), ((-2, 9), (11, 8), (3, -7))]:
            points = list(map(lambda p: Point(*p), xy))
            for _ in range(3):
                a, b, c = points
                area = a.distance(b)*Line(a, b).distance(c)/2
                self.assertEqual(simplify(area - abs(Polygon(*points).area)), 0)
                points = points[1:] + points[:1]
