"""Run with python -m unittest discover -s . -v from the website root."""
import math
import unittest
from algebra import real_roots
from geometry import external_center, monge_residual
from pythagoras import hypotenuse, square_areas, rearrangement_area
from trigonometry import sine_wave, unit_circle, period
from calculus import (
    centered_slope, derivative, left_area, midpoint_area, right_area, simpson_area, trapezoid_area
)


class MathLabTests(unittest.TestCase):
    def test_quadratic(self):
        self.assertEqual(real_roots(1, -2, -3), (-1, 3))
        self.assertEqual(real_roots(1, 0, 1), ())
        self.assertEqual(real_roots(1, -2, 1), (1,))
        self.assertEqual(real_roots(0, 2, -4), (2,))

    def test_monge(self):
        self.assertAlmostEqual(monge_residual([(-3,-1),(1,2),(3,-1.4)], [.7,1.4,2.2]), 0)
        with self.assertRaises(ValueError):
            external_center((0,0),(3,0),1,1)
        with self.assertRaises(ValueError):
            external_center((0,0),(0,0),1,2)

    def test_pythagorean_triples(self):
        for a,b,c in [(3,4,5),(5,12,13),(8,15,17),(1.25,4.75,math.hypot(1.25,4.75))]:
            self.assertAlmostEqual(hypotenuse(a,b), c)
            x,y,z = square_areas(a,b)
            self.assertAlmostEqual(x+y,z)
            self.assertAlmostEqual(rearrangement_area(a,b), z)

    def test_pythagorean_invalid(self):
        for a in (0,-1,float('nan'),float('inf')):
            with self.assertRaises(ValueError):
                hypotenuse(a,4)

    def test_trig(self):
        self.assertAlmostEqual(sine_wave(math.pi/2),1)
        x,y = unit_circle(45)
        self.assertAlmostEqual(x*x+y*y,1)
        self.assertAlmostEqual(period(2),math.pi)

    def test_calculus(self):
        self.assertEqual(derivative(1.5),3)
        self.assertAlmostEqual(midpoint_area(8),2.65625)
        self.assertLess(abs(midpoint_area(50)-8/3),abs(midpoint_area(8)-8/3))
        self.assertAlmostEqual(centered_slope(1.5),3)
        self.assertAlmostEqual(left_area(4),1.75)
        self.assertAlmostEqual(right_area(4),3.75)
        self.assertAlmostEqual(trapezoid_area(4),2.75)
        self.assertAlmostEqual(simpson_area(4),8/3)
        for area,n in ((left_area,1.5),(right_area,0),(midpoint_area,0),(trapezoid_area,-1),(simpson_area,3)):
            with self.assertRaises(ValueError):
                area(n)


if __name__ == '__main__':
    unittest.main()
