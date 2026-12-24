"""Geometry: Monge's theorem and the external centers of similitude."""
from math import hypot, isclose


def external_center(A: tuple[float, float], B: tuple[float, float],
                    r_a: float, r_b: float) -> tuple[float, float]:
    """Calculate the finite intersection of a pair of common external tangents."""
    if min(r_a, r_b) <= 0:
        raise ValueError("Radii must be positive.")
    if isclose(r_a, r_b):
        raise ValueError("Equal radii have parallel external tangents.")
    if hypot(A[0] - B[0], A[1] - B[1]) <= abs(r_a-r_b):
        raise ValueError("No two distinct common external tangents.")
    return tuple((r_a*b - r_b*a) / (r_a-r_b) for a, b in zip(A, B))


def monge_residual(centers, radii) -> float:
    """The signed double area of the triangle of three external centers."""
    A, B, C = centers
    ra, rb, rc = radii
    P = external_center(A, B, ra, rb)
    Q = external_center(A, C, ra, rc)
    R = external_center(B, C, rb, rc)
    return (Q[0]-P[0])*(R[1]-P[1]) - (Q[1]-P[1])*(R[0]-P[0])


if __name__ == "__main__":
    print(monge_residual([(-3,-1),(1,2),(3,-1.4)], [.7,1.4,2.2]))
