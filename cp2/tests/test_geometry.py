"""Unit tests for the geometry and scaling helpers in sim.py (ported from yMain.js)."""
import math

import pytest

import sim


# --- vectors -------------------------------------------------------------------------------

def test_rotate_quarter_turn_counterclockwise():
    assert sim.rotate_angle(1.0, 0.0, math.pi / 2) == pytest.approx((0.0, 1.0))


def test_rotation_preserves_length():
    assert sim.vec_norm(*sim.rotate_angle(3.0, 4.0, 1.234)) == pytest.approx(5.0)


def test_unit_vec_scales_to_length_and_handles_zero():
    assert sim.unit_vec(3.0, 4.0, 10.0) == pytest.approx((6.0, 8.0))
    assert sim.unit_vec(0.0, 0.0, 2.0) == (2.0, 0.0)


def test_reflect_off_horizontal_normal_flips_y():
    assert sim.reflect_vec(1.0, -1.0, 0.0, 5.0) == pytest.approx((1.0, 1.0))
    assert sim.reflect_vec(1.0, -1.0, 0.0, 0.0) == (1.0, -1.0)  # zero normal: unchanged


def test_clamp_accepts_bounds_in_either_order():
    assert sim.clamp(5, 0, 1) == 1 and sim.clamp(-5, 1, 0) == 0 and sim.clamp(0.5, 1, 0) == 0.5


# --- intersections ------------------------------------------------------------------------------

def test_ray_hits_segment_in_front():
    assert sim.ray_intersect_seg(0, 0, 1, 0, 2, -1, 2, 1) == pytest.approx((2.0, 0.0))


def test_ray_misses_segment_behind_or_beside():
    assert sim.ray_intersect_seg(0, 0, 1, 0, -2, -1, -2, 1) is None   # behind
    assert sim.ray_intersect_seg(0, 0, 1, 0, 2, 1, 2, 3) is None      # off the end
    assert sim.ray_intersect_seg(0, 0, 1, 0, 0, 1, 5, 1) is None      # parallel


def test_ray_hits_nearest_side_of_circle():
    assert sim.ray_intersect_circle(0, 0, 1, 0, 5, 0, 1) == pytest.approx((4.0, 0.0))


def test_ray_from_inside_circle_exits_forward():
    assert sim.ray_intersect_circle(5, 0, 1, 0, 5, 0, 1) == pytest.approx((6.0, 0.0))


def test_ray_misses_circle_and_zero_direction_is_none():
    assert sim.ray_intersect_circle(0, 0, 1, 0, 5, 3, 1) is None
    assert sim.ray_intersect_circle(0, 0, 0, 0, 0, 0, 1) is None


@pytest.mark.parametrize("p, expected", [((1, 1), (1, 0)), ((-3, 1), (0, 0)), ((7, -2), (2, 0)),
                                         ((0, 5), (0, 0))])
def test_closest_point_on_segment(p, expected):
    """Projection inside the segment, otherwise the nearer endpoint."""
    assert sim.closest_point_on_segment(*p, 0, 0, 2, 0) == pytest.approx(expected)


def test_closest_point_on_vertical_and_degenerate_segments():
    assert sim.closest_point_on_segment(3, 1, 0, 0, 0, 2) == pytest.approx((0, 1))
    assert sim.closest_point_on_segment(3, 1, 1, 1, 1, 1) == (1, 1)


# --- feature scaling ------------------------------------------------------------------------------

def test_positions_map_from_arena_to_unit_interval():
    assert sim.scale_to(-1, -1, 1, 0, 1) == 0 and sim.scale_to(1, -1, 1, 0, 1) == 1
    assert sim.scale_to(0, -1, 1, 0, 1) == 0.5


def test_lengths_are_halved():
    assert sim.scale_length_to(0.4, -1, 1, 0, 1) == pytest.approx(0.2)


def test_degenerate_ranges_return_input():
    assert sim.scale_to(3, 1, 1, 0, 1) == 3 and sim.scale_length_to(3, 1, 1, 0, 1) == 3


def test_scale_features_layout():
    x, y, vx, vy, rays = sim.scale_features(0.0, -1.0, 0.02, -0.01, [1.0, 2.0])
    assert (x, y) == (0.5, 0.0)
    assert (vx, vy) == pytest.approx((0.01, -0.005))
    assert rays == [0.5, 1.0]
