"""Reusable mathematical functions for Math-Lab.

Run independently with Python 3. SymPy is needed only for exact_roots.
"""
from math import isclose, sqrt

def exact_roots(a, b, c):
    """Return symbolic solutions of ax² + bx + c = 0."""
    import sympy as sp
    x = sp.symbols("x")
    return sp.solve(sp.Eq(a*x**2 + b*x + c, 0), x)

def external_center(A, B, r_a, r_b):
    """External center of similitude of circles with distinct radii."""
    if isclose(r_a, r_b):
        raise ValueError("Equal radii have parallel common external tangents.")
    return tuple((r_a*b - r_b*a)/(r_a-r_b) for a,b in zip(A,B))

def discriminant(a,b,c):
    return b*b-4*a*c

def monge_residual(centers, radii):
    """Twice the signed area of the triangle of three external centers."""
    A,B,C=centers
    ra,rb,rc=radii
    P=external_center(A,B,ra,rb)
    Q=external_center(A,C,ra,rc)
    R=external_center(B,C,rb,rc)
    return (Q[0]-P[0])*(R[1]-P[1])-(Q[1]-P[1])*(R[0]-P[0])
