//! Four numbers at a time. In the browser this is one WebAssembly instruction
//! per step. Everywhere else, which means in the tests, it is a loop over four
//! numbers that gives the same results.

#[cfg(all(target_arch = "wasm32", target_feature = "simd128"))]
mod lanes {
    use core::arch::wasm32::*;
    use std::ops::{Add, BitAnd, BitOr, Div, Mul, Neg, Not, Sub};

    #[derive(Clone, Copy)]
    pub struct F4(v128);
    #[derive(Clone, Copy)]
    pub struct M4(v128);

    impl F4 {
        #[inline(always)]
        pub fn splat(x: f32) -> F4 {
            F4(f32x4_splat(x))
        }
        #[inline(always)]
        pub fn new([a, b, c, d]: [f32; 4]) -> F4 {
            F4(f32x4(a, b, c, d))
        }
        #[inline(always)]
        pub fn array(self) -> [f32; 4] {
            [
                f32x4_extract_lane::<0>(self.0),
                f32x4_extract_lane::<1>(self.0),
                f32x4_extract_lane::<2>(self.0),
                f32x4_extract_lane::<3>(self.0),
            ]
        }
        /// Four numbers from `at` on. The slice must hold all four.
        #[inline(always)]
        pub fn load(from: &[f32]) -> F4 {
            let from: &[f32; 4] = from[..4].try_into().unwrap();
            F4(unsafe { v128_load(from.as_ptr() as *const v128) })
        }
        #[inline(always)]
        pub fn store(self, to: &mut [f32]) {
            let to: &mut [f32; 4] = (&mut to[..4]).try_into().unwrap();
            unsafe { v128_store(to.as_mut_ptr() as *mut v128, self.0) }
        }
        /// The numbers `first`, `first + 1`, `first + 2` and `first + 3`.
        #[inline(always)]
        pub fn count(first: usize) -> F4 {
            F4::splat(first as f32) + F4::new([0.0, 1.0, 2.0, 3.0])
        }
        /// Four pixels from red, green and blue in 0 to 255, with full opacity.
        /// Red is in the lowest byte, as the canvas wants it.
        #[inline(always)]
        pub fn pack(red: F4, green: F4, blue: F4, to: &mut [u32]) {
            let half = f32x4_splat(0.5);
            let whole = |c: F4| i32x4_trunc_sat_f32x4(f32x4_add(c.0, half));
            let low = v128_or(whole(red), i32x4_shl(whole(green), 8));
            let all = v128_or(
                low,
                v128_or(
                    i32x4_shl(whole(blue), 16),
                    i32x4_splat(0xff00_0000u32 as i32),
                ),
            );
            let to: &mut [u32; 4] = (&mut to[..4]).try_into().unwrap();
            unsafe { v128_store(to.as_mut_ptr() as *mut v128, all) }
        }
        #[inline(always)]
        pub fn sqrt(self) -> F4 {
            F4(f32x4_sqrt(self.0))
        }
        #[inline(always)]
        pub fn abs(self) -> F4 {
            F4(f32x4_abs(self.0))
        }
        #[inline(always)]
        pub fn floor(self) -> F4 {
            F4(f32x4_floor(self.0))
        }
        /// The smaller of two numbers, or the second one if either is not a number.
        #[inline(always)]
        pub fn min(self, other: F4) -> F4 {
            F4(f32x4_pmin(other.0, self.0))
        }
        #[inline(always)]
        pub fn max(self, other: F4) -> F4 {
            F4(f32x4_pmax(other.0, self.0))
        }
        #[inline(always)]
        pub fn lt(self, other: F4) -> M4 {
            M4(f32x4_lt(self.0, other.0))
        }
        #[inline(always)]
        pub fn le(self, other: F4) -> M4 {
            M4(f32x4_le(self.0, other.0))
        }
        #[inline(always)]
        pub fn gt(self, other: F4) -> M4 {
            M4(f32x4_gt(self.0, other.0))
        }
        #[inline(always)]
        pub fn ge(self, other: F4) -> M4 {
            M4(f32x4_ge(self.0, other.0))
        }
        #[inline(always)]
        pub fn eq(self, other: F4) -> M4 {
            M4(f32x4_eq(self.0, other.0))
        }
    }

    impl M4 {
        #[inline(always)]
        pub fn any(self) -> bool {
            v128_any_true(self.0)
        }
        #[inline(always)]
        pub fn all(self) -> bool {
            i32x4_all_true(self.0)
        }
        /// Where the mask is set, `a`, elsewhere `b`.
        #[inline(always)]
        pub fn select(self, a: F4, b: F4) -> F4 {
            F4(v128_bitselect(a.0, b.0, self.0))
        }
        #[inline(always)]
        pub fn bits(self) -> u32 {
            i32x4_bitmask(self.0) as u32
        }
    }

    macro_rules! op {
        ($tr:ident, $f:ident, $g:ident) => {
            impl $tr for F4 {
                type Output = F4;
                #[inline(always)]
                fn $f(self, o: F4) -> F4 {
                    F4($g(self.0, o.0))
                }
            }
        };
    }
    op!(Add, add, f32x4_add);
    op!(Sub, sub, f32x4_sub);
    op!(Mul, mul, f32x4_mul);
    op!(Div, div, f32x4_div);
    impl Neg for F4 {
        type Output = F4;
        #[inline(always)]
        fn neg(self) -> F4 {
            F4(f32x4_neg(self.0))
        }
    }
    impl BitAnd for M4 {
        type Output = M4;
        #[inline(always)]
        fn bitand(self, o: M4) -> M4 {
            M4(v128_and(self.0, o.0))
        }
    }
    impl BitOr for M4 {
        type Output = M4;
        #[inline(always)]
        fn bitor(self, o: M4) -> M4 {
            M4(v128_or(self.0, o.0))
        }
    }
    impl Not for M4 {
        type Output = M4;
        #[inline(always)]
        fn not(self) -> M4 {
            M4(v128_not(self.0))
        }
    }
}

#[cfg(not(all(target_arch = "wasm32", target_feature = "simd128")))]
mod lanes {
    use std::ops::{Add, BitAnd, BitOr, Div, Mul, Neg, Not, Sub};

    #[derive(Clone, Copy)]
    pub struct F4([f32; 4]);
    #[derive(Clone, Copy)]
    pub struct M4([bool; 4]);

    impl F4 {
        pub fn splat(x: f32) -> F4 {
            F4([x; 4])
        }
        pub fn new(a: [f32; 4]) -> F4 {
            F4(a)
        }
        pub fn array(self) -> [f32; 4] {
            self.0
        }
        fn each(self, f: impl Fn(f32) -> f32) -> F4 {
            F4(self.0.map(f))
        }
        fn zip(self, o: F4, f: impl Fn(f32, f32) -> f32) -> F4 {
            F4(std::array::from_fn(|k| f(self.0[k], o.0[k])))
        }
        fn cmp(self, o: F4, f: impl Fn(f32, f32) -> bool) -> M4 {
            M4(std::array::from_fn(|k| f(self.0[k], o.0[k])))
        }
        pub fn load(from: &[f32]) -> F4 {
            F4(from[..4].try_into().unwrap())
        }
        pub fn store(self, to: &mut [f32]) {
            to[..4].copy_from_slice(&self.0);
        }
        pub fn count(first: usize) -> F4 {
            F4([0.0, 1.0, 2.0, 3.0].map(|k| first as f32 + k))
        }
        pub fn pack(red: F4, green: F4, blue: F4, to: &mut [u32]) {
            for k in 0..4 {
                to[k] = 0xff00_0000
                    | ((blue.0[k] + 0.5) as u32) << 16
                    | ((green.0[k] + 0.5) as u32) << 8
                    | (red.0[k] + 0.5) as u32;
            }
        }
        pub fn sqrt(self) -> F4 {
            self.each(f32::sqrt)
        }
        pub fn abs(self) -> F4 {
            self.each(f32::abs)
        }
        pub fn floor(self) -> F4 {
            self.each(f32::floor)
        }
        pub fn min(self, o: F4) -> F4 {
            self.zip(o, |a, b| if a < b { a } else { b })
        }
        pub fn max(self, o: F4) -> F4 {
            self.zip(o, |a, b| if a > b { a } else { b })
        }
        pub fn lt(self, o: F4) -> M4 {
            self.cmp(o, |a, b| a < b)
        }
        pub fn le(self, o: F4) -> M4 {
            self.cmp(o, |a, b| a <= b)
        }
        pub fn gt(self, o: F4) -> M4 {
            self.cmp(o, |a, b| a > b)
        }
        pub fn ge(self, o: F4) -> M4 {
            self.cmp(o, |a, b| a >= b)
        }
        pub fn eq(self, o: F4) -> M4 {
            self.cmp(o, |a, b| a == b)
        }
    }

    impl M4 {
        pub fn any(self) -> bool {
            self.0.iter().any(|&b| b)
        }
        pub fn all(self) -> bool {
            self.0.iter().all(|&b| b)
        }
        pub fn select(self, a: F4, b: F4) -> F4 {
            F4(std::array::from_fn(
                |k| if self.0[k] { a.0[k] } else { b.0[k] },
            ))
        }
        pub fn bits(self) -> u32 {
            (0..4).map(|k| (self.0[k] as u32) << k).sum()
        }
    }

    macro_rules! op {
        ($tr:ident, $f:ident, $op:tt) => {
            impl $tr for F4 {
                type Output = F4;
                fn $f(self, o: F4) -> F4 {
                    self.zip(o, |a, b| a $op b)
                }
            }
        };
    }
    op!(Add, add, +);
    op!(Sub, sub, -);
    op!(Mul, mul, *);
    op!(Div, div, /);
    impl Neg for F4 {
        type Output = F4;
        fn neg(self) -> F4 {
            self.each(|a| -a)
        }
    }
    impl BitAnd for M4 {
        type Output = M4;
        fn bitand(self, o: M4) -> M4 {
            M4(std::array::from_fn(|k| self.0[k] & o.0[k]))
        }
    }
    impl BitOr for M4 {
        type Output = M4;
        fn bitor(self, o: M4) -> M4 {
            M4(std::array::from_fn(|k| self.0[k] | o.0[k]))
        }
    }
    impl Not for M4 {
        type Output = M4;
        fn not(self) -> M4 {
            M4(self.0.map(|b| !b))
        }
    }
}

pub use lanes::{F4, M4};
