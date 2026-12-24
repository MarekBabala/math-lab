"""Trigonometry: relate circular motion to a sine wave."""
from math import sin, cos, radians, pi


def sine_wave(x: float, amplitude: float = 1, frequency: float = 1,
              phase_degrees: float = 0) -> float:
    """x is measured in radians; phase is supplied in degrees."""
    return amplitude * sin(frequency*x + radians(phase_degrees))


def unit_circle(angle_degrees: float) -> tuple[float, float]:
    """Return the (cos θ, sin θ) coordinates of a point on the unit circle."""
    theta = radians(angle_degrees)
    return cos(theta), sin(theta)


def period(frequency: float) -> float:
    if frequency <= 0:
        raise ValueError("Frequency must be positive.")
    return 2*pi/frequency


if __name__ == "__main__":
    print(unit_circle(45))
