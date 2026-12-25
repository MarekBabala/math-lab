use super::hit::{Dir, MISS};
use super::kernel::{ItemK, Lanes};
use super::parts::{BALL, PANE, RECORD, SHEET, SKIN, SLICE, TABLE, TUBE};
use super::simd::F4;
use super::*;
use crate::scene::pack;
use std::f64::consts::{PI, TAU};

/// Repeatable numbers.
struct Dice(u64);
impl Dice {
    fn roll(&mut self, low: f64, high: f64) -> f64 {
        self.0 = self.0 * 16807 % 2147483647;
        low + (high - low) * self.0 as f64 / 2147483647.0
    }
    fn pick<T: Copy>(&mut self, items: &[T]) -> T {
        items[(self.roll(0.0, 0.999999) * items.len() as f64) as usize]
    }
}

type Part = [f64; RECORD];

fn part(numbers: &[(usize, f64)]) -> Part {
    let mut r = [0.0; RECORD];
    for &(k, v) in numbers {
        r[k] = v;
    }
    r
}

/// A slice along the x-axis with a color.
fn slice(from: f64, to: f64, radius: [f64; 2], hole: [f64; 2], turn: [f64; 2]) -> Part {
    part(&[
        (0, SLICE),
        (4, 119.0),
        (5, 87.0),
        (6, 250.0),
        (7, 1.0),
        (8, from),
        (9, to),
        (10, radius[0]),
        (11, radius[1]),
        (12, hole[0]),
        (13, hole[1]),
        (14, turn[0]),
        (15, turn[1]),
        (16, 250.0),
        (17, 135.0),
        (18, 59.0),
        (21, 0.6),
    ])
}

fn camera(yaw: f64, pitch: f64, scale: f64) -> [f64; 7] {
    [
        yaw.to_radians(),
        pitch.to_radians(),
        scale,
        0.0,
        0.0,
        0.0,
        1.0,
    ]
}

fn paint(
    width: usize,
    height: usize,
    camera: [f64; 7],
    parts: &[Part],
    profiles: &[f64],
) -> Vec<u32> {
    let flat: Vec<f64> = parts.iter().flatten().copied().collect();
    let scene = Solids::new(width, height, &camera, &flat, profiles);
    let (mut work, mut pixels) = (Work::default(), vec![0; width * height]);
    scene.paint(&mut work, false, &mut pixels);
    pixels
}

fn faces(
    width: usize,
    height: usize,
    camera: [f64; 7],
    parts: &[Part],
    profiles: &[f64],
) -> Vec<u32> {
    let flat: Vec<f64> = parts.iter().flatten().copied().collect();
    let scene = Solids::new(width, height, &camera, &flat, profiles);
    let (mut work, mut pixels) = (Work::default(), vec![0; width * height]);
    scene.paint(&mut work, true, &mut pixels);
    pixels
}

fn rgb(pixel: u32) -> [f32; 3] {
    [pixel & 255, pixel >> 8 & 255, pixel >> 16 & 255].map(|c| c as f32)
}

/// The four-lane kernels are the quick form of the hits in hit.rs.
#[test]
fn four_at_a_time_finds_the_same_hits_as_one_at_a_time() {
    let mut dice = Dice(5);
    let (mut tested, mut wrong) = (0, 0);
    for _ in 0..400 {
        let from = dice.roll(-2.0, 1.0);
        let radius = [dice.roll(0.2, 2.0), dice.roll(0.2, 2.0)];
        let radius = if dice.roll(0.0, 1.0) < 0.5 {
            [radius[0]; 2]
        } else {
            radius
        };
        let hole = if dice.roll(0.0, 1.0) < 0.4 {
            [radius[0] * 0.5, radius[1] * 0.4]
        } else {
            [0.0; 2]
        };
        let turn = if dice.roll(0.0, 1.0) < 0.5 {
            [0.0, TAU]
        } else {
            [dice.roll(0.0, 3.0), dice.roll(3.5, 7.0)]
        };
        let record = slice(from, from + dice.roll(0.1, 1.5), radius, hole, turn);
        let view = View::new(
            10,
            10,
            &camera(dice.roll(-180.0, 180.0), dice.roll(-89.0, 89.0), 30.0),
        );
        let stacks = parts::parse(&view, &record, &[], [-0.4, 0.7, 0.5]);
        let stack = &stacks[0];
        let item = &stack.items[0];
        let (ItemK::Slice(kernel), parts::Shape::Slice(exact)) =
            (item.kernel.as_ref().unwrap(), &item.shape)
        else {
            unreachable!()
        };
        for _ in 0..40 {
            let o = [
                dice.roll(-3.0, 3.0),
                dice.roll(-3.0, 3.0),
                dice.roll(-3.0, 3.0),
            ]
            .map(|c| c as f32);
            let (t, face) = kernel.hit4(o.map(F4::splat));
            let (t, face) = (t.array()[0], face.array()[0] as u8);
            let (te, fe) = exact.hit(&stack.dir, o);
            tested += 1;
            if face != fe || (t.is_finite() && (t - te).abs() > 1e-3 * (1.0 + t.abs())) {
                wrong += 1;
            }
        }
    }
    // A line that only touches an edge may go either way.
    assert!(wrong * 500 <= tested, "{wrong} of {tested} differ");
}

/// The same for the bands of a skin and for the sheet.
#[test]
fn four_at_a_time_finds_the_same_hits_of_bands_and_sheets() {
    let mut dice = Dice(8);
    let (mut tested, mut wrong) = (0, 0);
    for round in 0..300 {
        let from = dice.roll(-2.0, 1.0);
        let record = if round % 3 == 0 {
            let mut r = part(&[
                (0, SKIN),
                (4, 100.0),
                (7, 1.0),
                (10, 0.0),
                (11, 2.0),
                (14, 0.0),
                (15, TAU),
            ]);
            if dice.roll(0.0, 1.0) < 0.4 {
                r[14] = dice.roll(0.0, 3.0);
                r[15] = r[14] + dice.roll(1.0, 5.0);
            }
            r
        } else if round % 3 == 1 {
            part(&[
                (0, SKIN),
                (4, 100.0),
                (7, 1.0),
                (8, from),
                (9, from + dice.roll(0.2, 1.5)),
                (10, dice.roll(0.8, 2.0)),
                (15, TAU),
                (19, 1.0),
                (20, from + 0.5),
            ])
        } else {
            part(&[
                (0, SHEET),
                (2, -1.0),
                (4, 100.0),
                (7, 1.0),
                (8, from),
                (9, from + dice.roll(0.2, 1.5)),
                (10, dice.roll(0.5, 1.5)),
                (11, dice.pick(&[0.0, 0.3, 0.9, 1.0])),
            ])
        };
        let profile = [
            from,
            dice.roll(0.3, 1.5),
            0.0,
            1.0,
            from + dice.roll(0.2, 1.0),
            dice.roll(0.3, 1.5),
            0.0,
            1.0,
        ];
        let view = View::new(
            10,
            10,
            &camera(dice.roll(-180.0, 180.0), dice.roll(-89.0, 89.0), 30.0),
        );
        let stacks = parts::parse(&view, &record, &profile, [-0.4, 0.7, 0.5]);
        let Some(stack) = stacks.first() else {
            continue;
        };
        let item = &stack.items[0];
        for _ in 0..40 {
            let o = [
                dice.roll(-3.0, 3.0),
                dice.roll(-3.0, 3.0),
                dice.roll(-3.0, 3.0),
            ]
            .map(|c| c as f32);
            let ((t, face), (te, fe)) = match (item.kernel.as_ref().unwrap(), &item.shape) {
                (ItemK::Band(k), parts::Shape::Band(exact)) => {
                    (k.hit4(o.map(F4::splat)), exact.hit(&stack.dir, o))
                }
                (ItemK::Sheet(k), parts::Shape::Sheet(exact)) => {
                    (k.hit4(o.map(F4::splat)), exact.hit(&stack.dir, o))
                }
                _ => unreachable!(),
            };
            let (t, face) = (t.array()[0], face.array()[0] as u8);
            tested += 1;
            if face != fe || (t.is_finite() && (t - te).abs() > 1e-3 * (1.0 + t.abs())) {
                wrong += 1;
            }
        }
    }
    assert!(
        tested > 5000 && wrong * 500 <= tested,
        "{wrong} of {tested} differ"
    );
}

#[test]
fn the_scalar_hit_of_a_ball_is_where_the_ball_is() {
    let ball = hit::Slice {
        a: [-1.0, 1.0],
        outer: hit::Round::Sphere { c: 0.0, r: 1.0 },
        inner: [0.0; 2],
        wedge: None,
        smooth: None,
    };
    let dir = Dir {
        a: 0.0,
        p: 0.0,
        q: -1.0,
    };
    // Straight at the middle of the ball from the front: the surface is at depth -1.
    let (t, face) = ball.hit(&dir, [0.0, 0.0, 5.0]);
    assert_eq!(face, hit::WALL);
    assert!((t - 4.0).abs() < 1e-5, "{t}");
    assert_eq!(ball.hit(&dir, [0.0, 2.0, 5.0]), MISS);
}

/// A cylinder seen along its axis is a disc: every size paints the right area.
#[test]
fn a_cylinder_is_round_at_every_size() {
    for scale in [6.0, 17.0, 50.0, 140.0, 400.0] {
        let size = (scale * 2.4) as usize;
        let cylinder = slice(-1.0, 1.0, [1.0, 1.0], [0.0; 2], [0.0, TAU]);
        let pictures = faces(size, size, camera(90.0, 0.0, scale), &[cylinder], &[]);
        let covered = pictures.iter().filter(|&&p| p != 0xff00_0000).count() as f64;
        let exact = PI * scale * scale;
        assert!(
            (covered / exact - 1.0).abs() < 0.01 + 3.0 / scale,
            "scale {scale}: {covered} against {exact}"
        );
    }
}

/// A flat strip has no thickness and still shows when seen from the front, and not edge on.
#[test]
fn a_flat_strip_is_there_from_both_sides() {
    let strip = slice(-1.0, 1.0, [1.0, 1.0], [0.0; 2], [0.0, 0.0]);
    for yaw in [0.0, 180.0] {
        let covered = faces(80, 80, camera(yaw, 0.0, 30.0), &[strip], &[])
            .iter()
            .filter(|&&p| p != 0xff00_0000)
            .count();
        // The strip is 2 wide and 1 high.
        assert!(
            (covered as f64 / (2.0 * 30.0 * 30.0) - 1.0).abs() < 0.05,
            "yaw {yaw}: {covered}"
        );
    }
    let edge_on = faces(80, 80, camera(90.0, 0.0, 30.0), &[strip], &[])
        .iter()
        .filter(|&&p| p != 0xff00_0000)
        .count();
    assert!(edge_on < 80, "{edge_on} pixels edge on");
}

/// Slices that touch leave no crack between them, at any angle.
#[test]
fn slices_that_touch_leave_no_gap() {
    let mut dice = Dice(9);
    for _ in 0..30 {
        let r = dice.roll(0.5, 1.5);
        let stack: Vec<Part> = (0..6)
            .map(|k| {
                slice(
                    k as f64 * 0.3,
                    (k + 1) as f64 * 0.3,
                    [r, r],
                    [0.0; 2],
                    [0.0, TAU],
                )
            })
            .collect();
        let whole = [slice(0.0, 1.8, [r, r], [0.0; 2], [0.0, TAU])];
        let camera = camera(dice.roll(-180.0, 180.0), dice.roll(-89.0, 89.0), 40.0);
        let (a, b) = (
            faces(120, 90, camera, &stack, &[]),
            faces(120, 90, camera, &whole, &[]),
        );
        let (mut gaps, mut covered) = (0, 0);
        for (x, y) in a.iter().zip(&b) {
            covered += (*y != 0xff00_0000) as usize;
            gaps += (*y != 0xff00_0000 && *x == 0xff00_0000) as usize;
        }
        assert!(
            gaps * 2000 <= covered.max(1),
            "{gaps} gaps in {covered} pixels"
        );
    }
}

/// The painted picture is the same as an exact ray cast, pixel by pixel, away from edges.
#[test]
fn the_painter_agrees_with_a_ray_for_every_pixel() {
    let mut dice = Dice(3);
    let (mut compared, mut wrong) = (0usize, 0usize);
    for _ in 0..40 {
        let mut parts: Vec<Part> = Vec::new();
        let mut x = dice.roll(-3.0, -1.0);
        for _ in 0..(dice.roll(1.0, 6.0) as usize) {
            let w = dice.roll(0.2, 1.2);
            let radius = [dice.roll(0.2, 1.8); 2];
            let hole = if dice.roll(0.0, 1.0) < 0.3 {
                [radius[0] * 0.5; 2]
            } else {
                [0.0; 2]
            };
            let turn = if dice.roll(0.0, 1.0) < 0.4 {
                [dice.roll(0.0, 3.0), dice.roll(3.5, 7.0)]
            } else {
                [0.0, TAU]
            };
            parts.push(slice(x, x + w, radius, hole, turn));
            x += w + dice.pick(&[0.0, 0.0, 0.2]);
        }
        let yaw = dice.roll(-180.0, 180.0);
        let free = dice.roll(-85.0, 85.0);
        let pitch = dice.pick(&[free, 0.0, 90.0, 45.0]);
        let cam = camera(yaw, pitch, 40.0);
        let (w, h) = (120usize, 90usize);
        let picture = faces(w, h, cam, &parts, &[]);
        let flat: Vec<f64> = parts.iter().flatten().copied().collect();
        let view = View::new(w, h, &cam);
        let stacks = parts::parse(&view, &flat, &[], [-0.4, 0.7, 0.5]);
        for j in 0..h {
            for i in 0..w {
                // A ray through every item of every stack, the nearest hit wins.
                let mut best = (f32::INFINITY, 0u32);
                for stack in &stacks {
                    let o = stack.origin(i as f32 + 0.5, j as f32 + 0.5);
                    for item in &stack.items {
                        if let parts::Shape::Slice(s) = &item.shape {
                            let (t, face) = s.hit(&stack.dir, o);
                            if face != 0 && t < best.0 {
                                best = (t, (item.part + 1) << 8 | face as u32);
                            }
                        }
                    }
                }
                // An edge that lies just outside the picture cannot be seen from inside it.
                if i == 0 || j == 0 || i == w - 1 || j == h - 1 {
                    continue;
                }
                let mine = picture[j * w + i] & 0xff_ffff;
                let near_edge = [(-1i32, 0i32), (1, 0), (0, -1), (0, 1)]
                    .iter()
                    .any(|&(dx, dy)| {
                        let (x, y) = (i as i32 + dx, j as i32 + dy);
                        x >= 0
                            && y >= 0
                            && x < w as i32
                            && y < h as i32
                            && picture[y as usize * w + x as usize] & 0xff_ffff != mine
                    });
                compared += 1;
                if best.1 != mine && !near_edge {
                    wrong += 1;
                }
            }
        }
    }
    assert!(
        wrong * 20000 <= compared,
        "{wrong} of {compared} pixels differ"
    );
}

/// A ring of the ball with tau 1 lies on the tube. It must look the same with or without glass around it.
#[test]
fn a_solid_wins_over_glass_that_lies_on_it() {
    let ring = part(&[
        (0, SKIN),
        (4, 119.0),
        (5, 87.0),
        (6, 250.0),
        (7, 1.0),
        (10, 0.0),
        (11, 2.0),
        (14, 0.0),
        (15, TAU),
        (22, 0.35),
    ]);
    let profile = [-0.5, 1.0, 0.0, 1.0, 0.5, 1.0, 0.0, 1.0];
    let tube = part(&[
        (0, TUBE),
        (4, 220.0),
        (5, 215.0),
        (6, 250.0),
        (7, 0.2),
        (8, -0.5),
        (9, 0.5),
        (10, 1.0),
        (11, 0.5),
    ]);
    let cam = camera(40.0, 25.0, 60.0);
    let (bare, glass) = (
        paint(160, 120, cam, &[ring], &profile),
        paint(160, 120, cam, &[ring, tube], &profile),
    );
    let shape = faces(160, 120, cam, &[ring], &profile);
    // Wherever the ring is, with its neighbors, the glass makes no difference.
    let mut inside = 0;
    for j in 1..119 {
        for i in 1..159 {
            let all = [
                (0, 0),
                (-1, 0),
                (1, 0),
                (0, -1),
                (0, 1),
                (-1, -1),
                (1, 1),
                (-1, 1),
                (1, -1),
            ]
            .iter()
            .all(|&(dx, dy)| {
                shape[((j as i32 + dy) as usize) * 160 + (i as i32 + dx) as usize] != 0xff00_0000
            });
            if all {
                inside += 1;
                let (a, b) = (rgb(bare[j * 160 + i]), rgb(glass[j * 160 + i]));
                assert!(
                    (0..3).all(|c| (a[c] - b[c]).abs() <= 1.0),
                    "glass over the ring at {i}, {j}: {a:?} {b:?}"
                );
            }
        }
    }
    assert!(inside > 2000, "{inside}");
}

/// Glass in front tints what is behind it by its alpha.
#[test]
fn glass_in_front_tints_what_is_behind() {
    let ball = [part(&[
        (0, BALL),
        (4, 119.0),
        (5, 87.0),
        (6, 250.0),
        (7, 1.0),
        (11, 1.0),
    ])];
    let pane = part(&[
        (0, PANE),
        (4, 8.0),
        (5, 181.0),
        (6, 161.0),
        (7, 0.25),
        (8, 0.0),
        (9, 0.0),
        (10, 3.0),
        (11, 3.0),
        (15, 3.0),
    ]);
    let cam = camera(0.0, 0.0, 30.0);
    let (bare, tinted) = (
        paint(90, 90, cam, &ball, &[]),
        paint(90, 90, cam, &[ball[0], pane], &[]),
    );
    let (a, b) = (rgb(bare[45 * 90 + 45]), rgb(tinted[45 * 90 + 45]));
    for (c, glass) in [8.0, 181.0, 161.0].iter().enumerate() {
        let expected = a[c] + (glass - a[c]) * 0.25;
        assert!(
            (b[c] - expected).abs() < 1.6,
            "channel {c}: {} against {expected}",
            b[c]
        );
    }
}

/// Grid lines of the table lie on whole numbers.
#[test]
fn the_grid_lines_sit_on_whole_numbers() {
    let table = part(&[
        (0, TABLE),
        (4, 220.0),
        (5, 215.0),
        (6, 250.0),
        (7, 0.45),
        (8, 0.0),
        (9, -4.0),
        (10, 4.0),
        (11, -4.0),
        (12, 4.0),
        (13, 1.0),
        (15, 1.0),
    ]);
    // From straight above: x to the right, z down the picture. The middle of the picture is (0, 0).
    let cam = camera(0.0, 90.0, 40.0);
    let picture = paint(320, 320, cam, &[table], &[]);
    let row = 100;
    let level = |i: usize| rgb(picture[row * 320 + i])[0];
    // x = 1 is at column 160 + 40 = 200, x = 1.5 is at 220.
    assert!(
        level(200) < level(210) - 6.0,
        "{} against {}",
        level(200),
        level(210)
    );
    assert!(level(240) < level(230) - 6.0);
    assert!((level(210) - level(222)).abs() < 1.0);
}

/// Where the light is blocked the table is darker.
#[test]
fn a_solid_throws_a_shadow_on_the_table() {
    let table = |shadow: f64| {
        part(&[
            (0, TABLE),
            (4, 220.0),
            (5, 215.0),
            (6, 250.0),
            (7, 0.45),
            (8, -1.0),
            (9, -8.0),
            (10, 8.0),
            (11, -8.0),
            (12, 8.0),
            (13, 0.0),
            (14, shadow),
        ])
    };
    let ball = part(&[
        (0, BALL),
        (4, 119.0),
        (5, 87.0),
        (6, 250.0),
        (7, 1.0),
        (11, 1.0),
    ]);
    let cam = camera(20.0, 35.0, 30.0);
    let (with, without) = (
        paint(300, 220, cam, &[table(1.0), ball], &[]),
        paint(300, 220, cam, &[table(0.0), ball], &[]),
    );
    let (mut darker, mut lighter) = (0, 0);
    for (a, b) in with.iter().zip(&without) {
        let (a, b) = (rgb(*a), rgb(*b));
        darker += (a[0] < b[0] - 2.0) as usize;
        lighter += (a[0] > b[0] + 0.5) as usize;
    }
    assert!(darker > 2000, "only {darker} darker pixels");
    assert_eq!(lighter, 0);
}

/// A sheet at curvature zero is flat, and tiny curvatures change nothing.
#[test]
fn the_sheet_is_stable_when_it_unrolls() {
    let sheet = |kappa: f64| {
        part(&[
            (0, SHEET),
            (3, 0.0),
            (2, -1.0),
            (4, 119.0),
            (5, 87.0),
            (6, 250.0),
            (7, 1.0),
            (8, -1.0),
            (9, 1.0),
            (10, 1.0),
            (11, kappa),
            (21, 0.6),
            (22, 0.35),
        ])
    };
    let cam = camera(30.0, 50.0, 40.0);
    let flat = paint(200, 160, cam, &[sheet(0.0)], &[]);
    for kappa in [1e-30, 1e-12, 1e-8, 1e-5] {
        let almost = paint(200, 160, cam, &[sheet(kappa)], &[]);
        let different = flat.iter().zip(&almost).filter(|(a, b)| a != b).count();
        assert!(different < 30, "kappa {kappa}: {different} pixels differ");
    }
    // And a full tube seen from the side is as wide as the tube is high.
    let tube = faces(200, 200, camera(0.0, 0.0, 40.0), &[sheet(1.0)], &[]);
    let covered = tube.iter().filter(|&&p| p != 0xff00_0000).count() as f64;
    assert!(
        (covered / (2.0 * 2.0 * 1600.0) - 1.0).abs() < 0.02,
        "{covered}"
    );
}

/// Numbers that make no sense must not stop the painter.
#[test]
fn odd_numbers_never_stop_the_painter() {
    let odd = [
        f64::NAN,
        f64::INFINITY,
        f64::NEG_INFINITY,
        -1e300,
        1e300,
        0.0,
        -0.0,
        1e-300,
        90.0,
        180.0,
        -1.0,
    ];
    let scene = [
        slice(-1.0, 1.0, [1.0, 1.0], [0.3, 0.3], [0.5, 4.0]),
        part(&[
            (0, SKIN),
            (4, 100.0),
            (7, 1.0),
            (10, 0.0),
            (11, 3.0),
            (15, TAU),
        ]),
        part(&[
            (0, SHEET),
            (4, 100.0),
            (7, 1.0),
            (8, -1.0),
            (9, 1.0),
            (10, 1.0),
            (11, 1.0),
        ]),
        part(&[(0, BALL), (7, 0.1), (11, 1.0)]),
        part(&[(0, TUBE), (7, 0.1), (8, -1.0), (9, 1.0), (10, 1.0)]),
        part(&[(0, PANE), (7, 0.2), (11, 1.0), (15, 1.0)]),
        part(&[
            (0, TABLE),
            (7, 0.4),
            (8, -1.0),
            (9, -3.0),
            (10, 3.0),
            (11, -3.0),
            (12, 3.0),
            (13, 1.0),
            (14, 1.0),
        ]),
    ];
    let profiles = [-1.0, 1.0, 0.0, 1.0, 1.0, 1.0, 0.0, 1.0];
    for &bad in &odd {
        // In the camera.
        for spot in 0..7 {
            let mut cam = camera(30.0, 25.0, 40.0);
            cam[spot] = bad;
            let pixels = paint(32, 24, cam, &scene, &profiles);
            assert!(pixels.iter().all(|p| p >> 24 == 255));
        }
    }
    // In the numbers of the parts: many tries, each with a few numbers of any part spoiled.
    let mut dice = Dice(77);
    for _ in 0..240 {
        let mut parts = scene;
        for _ in 0..(1.0 + dice.roll(0.0, 2.99)) as usize {
            let (number, spot) = (
                dice.roll(0.0, 6.99) as usize,
                dice.roll(1.0, 22.99) as usize,
            );
            parts[number][spot] = dice.pick(&odd);
        }
        let pixels = paint(24, 18, camera(30.0, 25.0, 40.0), &parts, &profiles);
        assert!(pixels.iter().all(|p| p >> 24 == 255));
    }
    // Strange shapes of the picture, and a list that is cut short.
    for (w, h) in [(0, 0), (1, 1), (1, 40), (40, 1), (3, 3)] {
        paint(w, h, camera(0.0, 0.0, 40.0), &scene, &profiles);
    }
    let _ = pack;
    for (yaw, pitch) in [
        (0.0, 0.0),
        (90.0, 0.0),
        (0.0, 90.0),
        (90.0, 90.0),
        (180.0, -90.0),
        (-90.0, 0.0),
    ] {
        paint(64, 48, camera(yaw, pitch, 40.0), &scene, &profiles);
    }
    // No slices, from after to before, no thickness, no radius.
    for (from, to, r) in [
        (1.0, -1.0, 1.0),
        (0.0, 0.0, 1.0),
        (-1.0, 1.0, 0.0),
        (0.0, 0.0, 0.0),
    ] {
        paint(
            40,
            30,
            camera(30.0, 20.0, 40.0),
            &[slice(from, to, [r, r], [0.0; 2], [0.0, TAU])],
            &profiles,
        );
    }
    paint(40, 30, camera(30.0, 20.0, 40.0), &[], &[]);
}

/// Pictures that move by tiny steps change by tiny steps.
#[test]
fn a_tiny_turn_changes_the_picture_a_little() {
    let parts: Vec<Part> = (0..8)
        .map(|k| {
            slice(
                -1.0 + k as f64 * 0.25,
                -0.75 + k as f64 * 0.25,
                [0.9, 0.9],
                [0.0; 2],
                [1.2, TAU],
            )
        })
        .collect();
    let a = paint(200, 150, camera(30.0, 20.0, 60.0), &parts, &[]);
    let b = paint(200, 150, camera(30.05, 20.0, 60.0), &parts, &[]);
    let big = a
        .iter()
        .zip(&b)
        .filter(|(x, y)| (rgb(**x)[0] - rgb(**y)[0]).abs() > 40.0)
        .count();
    // Only the pixels at which an edge moved by a pixel can change a lot.
    assert!(big < 300, "{big} pixels jump");
}

/// The same painter paints pictures of every size, one after the other.
#[test]
fn pictures_of_different_sizes_can_follow_each_other() {
    let scene: Vec<Part> = vec![
        slice(-1.0, 1.0, [1.0, 1.0], [0.0; 2], [0.5, 5.0]),
        part(&[(0, BALL), (7, 0.1), (11, 1.0)]),
        part(&[
            (0, TABLE),
            (4, 220.0),
            (7, 0.4),
            (8, -1.0),
            (9, -3.0),
            (10, 3.0),
            (11, -3.0),
            (12, 3.0),
            (13, 1.0),
            (14, 1.0),
        ]),
    ];
    let flat: Vec<f64> = scene.iter().flatten().copied().collect();
    let mut work = Work::default();
    let mut first = Vec::new();
    for (round, (w, h)) in [(300, 200), (30, 20), (1, 1), (77, 5), (400, 3), (30, 20)]
        .into_iter()
        .enumerate()
    {
        let solids = Solids::new(w, h, &camera(30.0, 20.0, 40.0), &flat, &[]);
        let mut pixels = vec![0; w * h];
        solids.paint(&mut work, false, &mut pixels);
        assert!(pixels.iter().all(|p| p >> 24 == 255));
        // The same picture is the same, whatever came before.
        if round == 1 {
            first = pixels.clone();
        }
        if round == 5 {
            assert_eq!(first, pixels);
        }
    }
}

/// A solid that fades lets the picture behind it show, and the shadow fades along.
#[test]
fn a_fading_solid_shows_what_is_behind_it() {
    let solid = |alpha: f64| {
        let mut r = slice(-1.0, 1.0, [1.0, 1.0], [0.0; 2], [0.0, TAU]);
        r[7] = alpha;
        r
    };
    let table = |shadow: f64| {
        part(&[
            (0, TABLE),
            (4, 220.0),
            (5, 215.0),
            (6, 250.0),
            (7, 0.45),
            (8, -1.0),
            (9, -6.0),
            (10, 6.0),
            (11, -6.0),
            (12, 6.0),
            (13, 0.0),
            (14, shadow),
        ])
    };
    let cam = camera(20.0, 35.0, 30.0);
    let middle = 110 * 300 + 150;
    // Without a shadow the middle picture is halfway between the two others.
    let [full, half, gone] =
        [1.0, 0.5, 0.0].map(|a| paint(300, 220, cam, &[table(0.0), solid(a)], &[]));
    let (a, b, c) = (rgb(full[middle]), rgb(half[middle]), rgb(gone[middle]));
    for k in 0..3 {
        assert!(
            (b[k] - (a[k] + c[k]) / 2.0).abs() < 1.6,
            "channel {k}: {} {} {}",
            a[k],
            b[k],
            c[k]
        );
    }
    // With nothing left of it, the solid throws no shadow either.
    let shadowless = paint(300, 220, cam, &[table(1.0), solid(0.0)], &[]);
    assert_eq!(shadowless, paint(300, 220, cam, &[table(0.0)], &[]));
    // And at half strength it throws a lighter one, which is easy to see where the solid does not cover it.
    let free: Vec<bool> = faces(300, 220, cam, &[solid(1.0)], &[])
        .iter()
        .map(|&p| p == 0xff00_0000)
        .collect();
    let dark = |alpha: f64| {
        let p = paint(300, 220, cam, &[table(1.0), solid(alpha)], &[]);
        let base = paint(300, 220, cam, &[table(0.0), solid(alpha)], &[]);
        (0..p.len())
            .filter(|&k| free[k])
            .map(|k| (rgb(base[k])[0] - rgb(p[k])[0]).max(0.0))
            .sum::<f32>()
    };
    let (strong, light) = (dark(1.0), dark(0.5));
    assert!(
        strong > 1000.0 && (light / strong - 0.5).abs() < 0.03,
        "{light} against {strong}"
    );
}

/// A list that is far too long is painted in part, and quickly.
#[test]
fn a_huge_list_does_not_keep_the_painter_busy() {
    let mut skin = part(&[
        (0, SKIN),
        (4, 100.0),
        (7, 1.0),
        (10, 0.0),
        (11, 1e6),
        (15, TAU),
    ]);
    skin[11] = 1e6;
    let profiles: Vec<f64> = (0..400_000)
        .flat_map(|k| [(k % 977) as f64 * 0.001, 1.0, 0.0, 1.0])
        .collect();
    let many: Vec<Part> = (0..3000)
        .map(|k| {
            slice(
                k as f64 * 0.01,
                k as f64 * 0.01 + 0.5,
                [1.0, 1.0],
                [0.0; 2],
                [0.0, TAU],
            )
        })
        .collect();
    let started = std::time::Instant::now();
    paint(40, 30, camera(30.0, 20.0, 40.0), &[skin], &profiles);
    paint(40, 30, camera(30.0, 20.0, 40.0), &many, &[]);
    assert!(started.elapsed().as_secs() < 20, "{:?}", started.elapsed());
}

/// A turn of almost a whole turn is made of three convex pieces on the screen, and none of them may go missing.
#[test]
fn a_turn_of_almost_a_whole_turn_has_no_hole() {
    for missing in [0.02, 0.05, 0.3] {
        let disc = slice(-1.0, 1.0, [1.0, 1.0], [0.0; 2], [0.0, TAU - missing]);
        let ids = faces(100, 100, camera(-90.0, 0.0, 40.0), &[disc], &[]);
        let painted = ids.iter().filter(|&&p| p != 0xff00_0000).count() as f64;
        let exact = PI * 1600.0 * (1.0 - missing / TAU);
        assert!(
            (painted - exact).abs() < 0.03 * exact,
            "{missing} missing: {painted} pixels of {exact}"
        );
    }
}

/// A sheet that is almost flat is as wide as it is long, however close to 1 the cosine of its bend is.
#[test]
fn a_nearly_flat_sheet_is_as_wide_as_it_is_long() {
    for kappa in [0.0, 1e-5, 1e-3, 0.004, 0.01] {
        let sheet = part(&[
            (0, SHEET),
            (2, -1.0),
            (7, 1.0),
            (8, -1.0),
            (9, 1.0),
            (10, 1.0),
            (11, kappa),
            (21, 0.6),
            (22, 0.35),
        ]);
        // From above, the strip runs 2 pi wide down the picture.
        let ids = faces(100, 400, camera(0.0, 90.0, 40.0), &[sheet], &[]);
        let down = (0..400)
            .filter(|&j| ids[j * 100 + 50] != 0xff00_0000)
            .count() as f64;
        assert!(
            (down - TAU * 40.0).abs() < 3.0,
            "kappa {kappa}: {down} pixels"
        );
        // And what is seen from above is the inside of the circle, everywhere on it.
        assert!(
            ids.iter().all(|&p| p == 0xff00_0000 || p & 15 == 2),
            "kappa {kappa}: the far side shows"
        );
    }
}

/// A gap that is narrower than a pixel between two strips, one of them further away, would only make dots that
/// come and go as the picture turns.
#[test]
fn a_gap_narrower_than_a_pixel_stays_closed() {
    let row = |gap: f64| {
        let strip = |from: f64, to: f64, depth: f64, color: [f64; 3]| {
            let mut s = slice(from, to, [1.0, 1.0], [0.0; 2], [0.0, 0.0]);
            s[3] = depth;
            s[4..7].copy_from_slice(&color);
            s[21] = 0.0;
            s
        };
        let strips = [
            strip(-2.0, -gap / 2.0, 0.0, [119.0, 87.0, 250.0]),
            strip(gap / 2.0, 2.0, -0.5, [163.0, 141.0, 251.0]),
        ];
        let pixels = paint(160, 80, camera(0.0, 0.0, 40.0), &strips, &[]);
        (30..130)
            .map(|i| rgb(pixels[20 * 160 + i])[1])
            .collect::<Vec<_>>()
    };
    // The green of the two colors is 87 and 141, and nothing may be lighter than the lighter one: that would be paper.
    let closed = row(0.01);
    let top = closed.iter().fold(0.0f32, |h, &g| h.max(g));
    let low = closed.iter().fold(255.0f32, |l, &g| l.min(g));
    assert!(top < 142.0 && low > 86.0, "{low} to {top}");
    // A gap of several pixels is a gap: paper shows through.
    assert!(row(0.2).iter().any(|&g| g > 250.0));
}
