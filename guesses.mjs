// Questions for the Limits lesson with answers to choose from. Every wrong answer comes from a typical
// mistake, and it knows what to say about that. `true` marks the right one.

// Where do the heights head for, close to a place? By the text of the example.
export const near = {
  '(x² − 1)/(x − 1)': [
    ['0', '0 ÷ 0 is not 0. At x = 0.9 the height is 1.9, and at x = 1.1 the height is 2.1.'],
    ['2', 'Next to 1, this is the line x + 1. So it heads for 2, although it has a hole at 1.', true],
    ['∞', 'The bottom gets tiny, but so does the top: 0.21 ÷ 0.1 = 2.1 at x = 1.1.'],
    ['no limit', 'f(1) has no value. But a limit only asks about the heights next to 1.'],
  ],
  'sin(x)/x': [
    ['0', 'The top gets tiny, but so does the bottom. At x = 0.1 the height is 0.9983.'],
    ['1', 'For a tiny x, sin(x) is almost the same as x. So one divided by the other is almost 1.', true],
    ['∞', 'The bottom gets tiny, but so does the top. At x = 0.1 the height is 0.9983.'],
    ['no limit', 'f(0) has no value. But next to 0, the heights head for the same number from both sides.'],
  ],
  '(1 − cos(x))/x²': [
    ['0', 'The top gets tiny, but so does the bottom. At x = 0.1 the height is 0.4996.'],
    ['1/2', 'At x = 0.1 the height is 0.4996. The closer x comes, the closer that is to one half.', true],
    ['1', 'That is the limit of sin(x)/x. But 0 ÷ 0 can end anywhere. At x = 0.1 the height is 0.4996.'],
    ['no limit', 'f(0) has no value. But next to 0, the heights head for the same number from both sides.'],
  ],
  '(√(x + 4) − 2)/x': [
    ['0', 'The top gets tiny, but so does the bottom. At x = 0.1 the height is 0.2485.'],
    [
      '1/4',
      'Multiply the top and the bottom by √(x + 4) + 2. That leaves 1 ÷ (√(x + 4) + 2), or 1 ÷ 4.',
      true,
    ],
    [
      '1/2',
      'Almost there. The fraction is the same as 1 ÷ (√(x + 4) + 2). Its bottom heads for 2 + 2, not for 2.',
    ],
    ['no limit', 'f(0) has no value. But next to 0, the heights head for the same number from both sides.'],
  ],
  '(e^x − 1)/x': [
    ['0', 'The top gets tiny, but so does the bottom. At x = 0.1 the height is 1.0517.'],
    ['1', 'This is the slope of eˣ at 0. Only for the number e, that slope is exactly 1.', true],
    ['e', 'e is the height of eˣ at 1. But here x heads for 0, and at x = 0.1 the height is 1.0517.'],
    ['no limit', 'f(0) has no value. But next to 0, the heights head for the same number from both sides.'],
  ],
  '(1 + x)^(1/x)': [
    ['1', '1 + x heads for 1, but the power grows without end. At x = 0.1 the height is 2.5937.'],
    ['e', 'At x = 0.001 the height is 2.7169. That is how people found the number e = 2.71828…', true],
    ['∞', 'The power grows without end, but 1 + x is almost 1. At x = 0.001 the height is 2.7169.'],
    ['no limit', 'f(0) has no value. But next to 0, the heights head for the same number from both sides.'],
  ],
  'x + 2step(x − 1)': [
    ['1', 'Only from the left. From the right, the heights head for 3, and both sides have to agree.'],
    ['2', 'A limit is not the middle of two heights. Next to 1, no height is close to 2.'],
    ['3', 'Only from the right. From the left, the heights head for 1, and both sides have to agree.'],
    ['no limit', '1 from the left and 3 from the right. A limit has to be one number for both sides.', true],
  ],
  '|x|/x': [
    ['−1', 'Only from the left. From the right, all heights are 1, and both sides have to agree.'],
    ['0', 'A limit is not the middle of two heights. This curve is never close to 0.'],
    ['1', 'Only from the right. From the left, all heights are −1, and both sides have to agree.'],
    ['no limit', '−1 from the left and 1 from the right. A limit has to be one number for both sides.', true],
  ],
  '1/x²': [
    ['0', 'That happens when x gets large. But here x is tiny: at x = 0.1 the height is 100.'],
    [
      '∞',
      'At x = 0.1 the height is 100, and at x = 0.01 it is 10,000. ∞ is no number, only a direction.',
      true,
    ],
    ['−∞', 'x² is never negative, so 1/x² is not either. At x = −0.1 the height is 100.'],
  ],
  '1/x': [
    ['0', 'That happens when x gets large. But here x is tiny: at x = 0.1 the height is 10.'],
    ['∞', 'Only from the right. From the left, the heights fall: at x = −0.1 the height is −10.'],
    ['−∞', 'Only from the left. From the right, the heights grow: at x = 0.1 the height is 10.'],
    ['no limit', 'From the left, the heights fall without end. From the right, they grow without end.', true],
  ],
  'sin(1/x)': [
    ['0', 'The curve crosses 0 again and again, but it never stays there.'],
    ['1', 'The curve reaches 1 again and again. But in between, it goes all the way down to −1.'],
    ['no limit', 'However close x comes to 0, the heights still go up to 1 and down to −1.', true],
  ],
  'x²': [
    ['0', 'That is the height at x = 0. But here x heads for 1, and at x = 0.9 the height is 0.81.'],
    ['1', 'There is no hole and no jump. So the limit is simply the height that is there: f(1) = 1.', true],
    ['2', 'That is the slope at 1. A limit asks about the height, and at x = 1.1 the height is 1.21.'],
    ['no limit', 'Nothing is missing here. From both sides, the heights head for the same number.'],
  ],
  'x·sin(1/x)': [
    ['0', 'The waves stay between −|x| and |x|, and both head for 0. This is the squeeze theorem.', true],
    ['1', 'sin(1/x) goes up to 1, but x makes it small. Closer than 0.1, no height is above 0.1.'],
    [
      'no limit',
      'The waves never end, but they get flatter and flatter: no height is farther from 0 than x.',
    ],
  ],
  '√x': [
    ['0', 'At x = 0.01 the height is 0.1, and at x = 0.0001 it is 0.01. Slowly, but all the way to 0.', true],
    ['1', 'That is the height at x = 1. But here x heads for 0, and at x = 0.01 the height is 0.1.'],
    ['∞', 'The curve gets steeper without end, but not higher. At x = 0.01 the height is 0.1.'],
    ['no limit', 'There is nothing on the left. But the question only asks about the right side.'],
  ],
  'x·ln(x)': [
    ['0', 'ln(x) falls without end, but x shrinks much faster. At x = 0.001 the height is −0.0069.', true],
    ['1', 'x is almost 0, not almost 1. At x = 0.01 the height is −0.0461.'],
    ['−∞', 'ln(x) falls without end, but x makes it tiny. At x = 0.001 the height is −0.0069.'],
    ['no limit', 'There is nothing on the left. But the question only asks about the right side.'],
  ],
  'sin(a·x)/(b·x)': [
    ['0', 'The top gets tiny, but so does the bottom. At x = 0.1 the height is 1.4776.'],
    ['1', 'That is the limit of sin(x)/x. Here, the top is almost 3x and the bottom is 2x.'],
    ['2/3', 'Upside down: for a tiny x, the top is almost 3x and the bottom is 2x.'],
    ['3/2', 'For a tiny x, sin(3x) is almost 3x. And 3x ÷ 2x is 3/2.', true],
  ],
}

// Where the rules say nothing: what does the result head for? By the name of the example.
export const laws = {
  '0 ÷ 0: 3x ÷ x': [
    ['0', '0 ÷ 0 is not 0. At x = 0.1 it is 0.3 ÷ 0.1 = 3.'],
    ['1', 'Both get tiny, but they are not equal: 3x is always three times as large as x.'],
    ['3', 'However tiny both get, 3x is always three times as large as x.', true],
    ['no limit', '0 ÷ 0 is no number. But next to 0, the quotient is always 3.'],
  ],
  '0 ÷ 0: x² ÷ x': [
    ['0', 'x² shrinks much faster than x. At x = 0.01 it is 0.0001 ÷ 0.01 = 0.01.', true],
    ['1', 'Both get tiny, but not equally fast: at x = 0.1 it is 0.01 ÷ 0.1 = 0.1.'],
    ['∞', 'The bottom gets tiny, but the top is even smaller: 0.01 ÷ 0.1 = 0.1 at x = 0.1.'],
    ['no limit', '0 ÷ 0 is no number. But next to 0, x² ÷ x is the same as x, and that heads for 0.'],
  ],
  '0 ÷ 0: x ÷ x²': [
    ['0', 'The top gets tiny, but the bottom is even smaller: 0.1 ÷ 0.01 = 10 at x = 0.1.'],
    ['1', 'Both get tiny, but not equally fast: at x = 0.1 it is 0.1 ÷ 0.01 = 10.'],
    ['no limit', 'x² shrinks much faster than x. So it is 100 at x = 0.01, and −100 at x = −0.01.', true],
  ],
  '0 ÷ 0: (x² − 1) ÷ (x − 1)': [
    ['0', '0 ÷ 0 is not 0. At x = 0.9 it is −0.19 ÷ (−0.1) = 1.9.'],
    ['1', '0 ÷ 0 is not 1. At x = 0.9 it is −0.19 ÷ (−0.1) = 1.9.'],
    ['2', 'x² − 1 is (x − 1)(x + 1). Next to 1, that leaves x + 1, and x + 1 heads for 2.', true],
    ['no limit', '0 ÷ 0 is no number. But next to 1, the quotient is the same as x + 1.'],
  ],
  '0 ÷ 0: sin(x) ÷ x': [
    ['0', '0 ÷ 0 is not 0. At x = 0.1 it is 0.0998 ÷ 0.1 = 0.998.'],
    ['1', 'For a tiny x, sin(x) is almost the same as x. So the quotient is almost 1.', true],
    ['∞', 'The bottom gets tiny, but so does the top. At x = 0.1 it is 0.998.'],
    ['no limit', '0 ÷ 0 is no number. But next to 0, the quotient settles from both sides.'],
  ],
  '5 ÷ 0: (x + 5) ÷ x': [
    ['0', '5 ÷ 0 is not 0. At x = 0.1 it is 5.1 ÷ 0.1 = 51.'],
    ['5', 'That is f alone. But the base gets thinner and thinner: 5.1 ÷ 0.1 = 51.'],
    ['∞', 'Only from the right. From the left it falls without end: 4.9 ÷ (−0.1) = −49.'],
    ['no limit', 'The area stays about 5, but its base shrinks to nothing. So the height runs away.', true],
  ],
  'Jump: |x|/x + x': [
    ['−1', 'Only from the left. From the right, it heads for 1, and both sides have to agree.'],
    ['0', 'A limit is not the middle of two heights. Next to 0, no height is close to 0.'],
    ['1', 'Only from the right. From the left, it heads for −1, and both sides have to agree.'],
    ['no limit', 'x heads for 0 and changes nothing. So the jump of |x|/x is still there.', true],
  ],
  'Without limits: 1/x + (−1/x)': [
    ['0', 'Both run away, but their sum is 0 for every x. A silent rule does not mean “no limit”.', true],
    ['∞', '∞ − ∞ is no number. At x = 0.1 the sum is 10 − 10 = 0.'],
    ['no limit', 'The rule says nothing, but look at the numbers: at x = 0.1 the sum is 10 − 10 = 0.'],
  ],
}

// The same for x walking away without end. The keys are the texts of the examples. A function with
// another answer at the left end has a key of its own, with −∞ at the end.
export const far = {
  '(3x² + 2x + 1)/(x² − 5)': [
    ['0', 'The bottom grows too. At x = 1,000 the height is 3.002, and it does not shrink.'],
    ['1', '∞ ÷ ∞ is not 1. The top grows 3 times as fast. At x = 1,000 the height is 3.002.'],
    ['3', 'For big x, 3x² ÷ x² = 3. The other terms turn to dust: at x = 1,000 the height is 3.002.', true],
    ['∞', 'The top grows, but so does the bottom. At x = 1,000 the height is 3.002.'],
  ],
  '(5x + 1)/(x² + 3)': [
    ['0', 'The bottom grows faster: x² beats 5x. At x = 1,000 the height is 0.005.', true],
    ['1/3', 'That is f(0). But x does not go to 0 here, it goes to ∞. At x = 1,000 the height is 0.005.'],
    ['5', '5 is only the number in front of x. The bottom grows faster: at x = 1,000 the height is 0.005.'],
    ['∞', 'The top grows, but x² grows faster. At x = 1,000 the height is 0.005.'],
  ],
  'x/√(x² + 1)': [
    ['0', 'The bottom grows too, almost like x. At x = 100 the height is 0.99995.'],
    [
      '1',
      'The root is almost x, so top and bottom are almost the same. At x = 100 the height is 0.99995.',
      true,
    ],
    ['∞', 'The top grows, but so does the bottom. At x = 100 the height is 0.99995.'],
    [
      'no limit',
      'The heights do settle. At x = 100 the height is 0.99995, and on the left it is the same, but negative.',
    ],
  ],
  'x/√(x² + 1) −∞': [
    [
      '−1',
      'For negative x, the root is about |x|, so f is about −1. At x = −100 the height is −0.99995.',
      true,
    ],
    ['0', 'The bottom grows too. At x = −100 the height is −0.99995, far from 0.'],
    ['1', '√(x²) is |x|, not x. For negative x, f is negative: at x = −100 the height is −0.99995.'],
    ['no limit', 'On the right it heads for 1, on the left for −1. This question asks only about the left.'],
  ],
  '√(x² + x) − x': [
    ['0', '∞ − ∞ is not 0. The root is a bit bigger than x: at x = 100 the height is 0.4988.'],
    [
      '1/2',
      'Multiply by √(x² + x) + x on the top and the bottom. That leaves x ÷ (√(x² + x) + x), about 1/2.',
      true,
    ],
    ['1', 'At x = 100 the height is 0.4988, not 1. The root is about x + 1/2.'],
    ['∞', '∞ − ∞ is not ∞. The two runaways nearly cancel: at x = 100 the height is 0.4988.'],
  ],
  '(1 + 1/x)^x': [
    ['1', 'The base heads for 1, but the power grows with it. At x = 1,000 the height is 2.7169.'],
    ['e', 'At x = 1,000 the height is 2.7169. That is how people found e = 2.71828…', true],
    ['∞', 'The base heads for 1, so this is not like 2ˣ. At x = 1,000 the height is 2.7169.'],
  ],
  'x^10/2^x': [
    ['0', 'In the end 2ˣ wins. At x = 10 the height is 9,765,625, but at x = 100 it is below 0.001.', true],
    [
      '1',
      '∞ ÷ ∞ is not 1. One of the two wins. At x = 10 the height is 9,765,625, but 2ˣ doubles every step.',
    ],
    [
      '∞',
      'x¹⁰ is huge: at x = 10 the height is 9,765,625. But 2ˣ doubles every step, and wins from x = 59 on.',
    ],
  ],
  'x²/(x + 1)': [
    ['0', 'The bottom grows, but the top grows faster. At x = 100 the height is 99.01.'],
    ['1', '∞ ÷ ∞ is not 1. The top has the higher power. At x = 100 the height is 99.01.'],
    ['∞', 'x² beats x + 1, so f is about x. At x = 100 the height is 99.01, and it keeps growing.', true],
  ],
  'x³/(x² + 1) −∞': [
    ['0', 'The bottom grows, but the top grows faster. At x = −100 the height is −99.99.'],
    ['∞', 'For negative x, x³ is negative. At x = −100 the height is −99.99: it runs down.'],
    ['−∞', 'f is about x, so on the left it runs down: at x = −100 the height is −99.99.', true],
  ],
  'e^x/x²': [
    ['0', 'x² is big, but eˣ is bigger. At x = 10 the height is 220.26, and it explodes from there.'],
    ['1', '∞ ÷ ∞ is not 1. eˣ outgrows x² by far: at x = 10 the height is 220.26.'],
    ['∞', 'Exponentials beat powers. At x = 10 the height is 220.26, and it explodes from there.', true],
  ],
  'ln(x)': [
    ['0', 'ln(x) is not small. At x = 1,000 the height is 6.9078, and it only goes up.'],
    ['10', 'It flattens, but it passes 10 at x = 22,027 and goes on. At x = 10,000 the height is 9.2103.'],
    ['∞', 'Slowly, but without end: ln(x) reaches every height. At x = 1,000 the height is 6.9078.', true],
  ],
  'sin(x)': [
    ['0', 'It crosses 0 again and again, but never stays. At x = 1,000 the height is 0.8269.'],
    ['1', 'It reaches 1 again and again, but then it comes back down. At x = 1,000 the height is 0.8269.'],
    ['no limit', 'However far x goes, the heights still go up to 1 and down to −1.', true],
  ],
  'sin(x)/x': [
    ['0', 'The waves are squeezed between −1/x and 1/x. At x = 1,000 the height is 0.00083.', true],
    ['1', 'That is sin(x)/x for x → 0, not for x → ∞. At x = 1,000 the height is 0.00083.'],
    ['no limit', 'It swings, but the swings shrink: no height is farther from 0 than 1/x.'],
  ],
  '(a·x² + x)/(b·x² + 1)': [
    [
      '2/3',
      'That is turned around: for big x, the top is almost 3x², and the bottom 2x². At x = 1,000 it is 1.5005.',
    ],
    ['3/2', 'For big x, 3x² ÷ 2x² = 3/2. At x = 1,000 the height is 1.5005.', true],
    ['3', 'That is only the top. The bottom 2x² counts too. At x = 1,000 the height is 1.5005.'],
    ['∞', 'The top grows, but so does the bottom. At x = 1,000 the height is 1.5005.'],
  ],
  'a/(1 + b·e^(−k·x))': [
    ['0', 'The bottom heads for 1, not for 0. At x = 10 the height is 3.9995.'],
    ['1', 'That is f(0) = 4 ÷ (1 + 3). Here x runs off to ∞, and at x = 10 the height is 3.9995.'],
    [
      '4',
      'e^(−x) shrinks to 0, the bottom heads for 1, and f heads for a = 4. At x = 10 the height is 3.9995.',
      true,
    ],
    ['∞', 'e^(−x) shrinks, it does not grow. At x = 10 the height is 3.9995.'],
  ],
}

// Which move helps first? By the name of the example. A move is only a wrong answer if it cannot help
// there, never if it would work as well.
const zero = ['Plug in', 'Both are 0 at the place: 0/0 says nothing. Something has to come first.'],
  highest = ['Divide by the highest power', 'That helps far out. Here, x stays close to the place.'],
  noRoot = ['Conjugate', 'There is no root here, so there is no conjugate.'],
  noLimit = ['Known limit', 'The known limits are about sin, eˣ and ln. There are none here.'],
  noDifference = [
    'Conjugate',
    'There is no difference with a root here, so there is nothing to multiply with.',
  ]
export const steps = {
  '(x² − 1)/(x − 1)': [
    zero,
    ['Factor', 'Both are 0 at x = 1, so x − 1 is a factor of both. Then it can cancel.', true],
    noRoot,
    highest,
  ],
  '(x² + 1)/(x + 3)': [
    ['Plug in', 'The bottom is 2 + 3 = 5, not 0. So plugging in just works: (4 + 1)/5 = 1.', true],
    ['Factor', 'x² + 1 has no real factors, and nothing here needs one.'],
    noLimit,
    ["L'Hospital's rule", 'It is for 0/0 or ∞/∞. Here, plugging in gives a number.'],
  ],
  '(x³ − 8)/(x − 2)': [
    ['Plug in', '2³ − 8 = 0 and 2 − 2 = 0. That is 0/0, which says nothing.'],
    noRoot,
    ['Factor', 'Both are 0 at x = 2, so x − 2 is a factor of both: x³ − 8 = (x − 2)(x² + 2x + 4).', true],
  ],
  '(x² − 5x + 6)/(x² − 4)': [
    ['Plug in', 'At x = 2 the top is 0 and so is the bottom. 0/0 says nothing.'],
    highest,
    ['Factor', 'Both are 0 at x = 2, so x − 2 is a factor of both. Then it cancels.', true],
  ],
  '(√(x + 4) − 2)/x': [
    ['Plug in', '√4 − 2 = 0 and the bottom is 0. That is 0/0, which says nothing.'],
    ['Factor', '√(x + 4) − 2 is no polynomial, so there is nothing to factor.'],
    ['Conjugate', 'Multiply the top and the bottom by √(x + 4) + 2. Then the root is gone.', true],
    highest,
  ],
  '1/(x − 1) − 2/(x² − 1)': [
    ['Plug in', '1/0 − 2/0 is ∞ − ∞, which says nothing.'],
    noRoot,
    ['Factor', 'Factor the bottoms first: x² − 1 = (x − 1)(x + 1). Then the common part shows.', true],
    noLimit,
  ],
  'sin(3x)/x': [
    ['Plug in', 'sin(0)/0 is 0/0, which says nothing.'],
    ['Factor', 'sin(3x) is no polynomial, so there is nothing to factor.'],
    ['Known limit', 'sin(u)/u heads for 1 when u heads for 0. Write it as 3 · sin(3x)/(3x).', true],
    noRoot,
  ],
  'sin(5x)/sin(3x)': [
    ['Plug in', 'Both sines are 0 at x = 0. That is 0/0, which says nothing.'],
    highest,
    ['Known limit', 'Give each sine its own part: sin(5x)/(5x) and 3x/sin(3x) both head for 1.', true],
  ],
  '(1 − cos(x))/x': [
    ['Plug in', '1 − cos(0) = 0 and the bottom is 0. That is 0/0, which says nothing.'],
    ['Factor', '1 − cos(x) is no polynomial, so there is nothing to factor.'],
    ['Known limit', '(1 − cos u)/u² heads for 1/2. Write it as (1 − cos(x))/x² · x.', true],
    noRoot,
  ],
  'x·sin(1/x)': [
    ['Plug in', '1/0 has no value, so sin(1/0) has none either.'],
    [
      'Known limit',
      'sin(u)/u needs a u under the sine. Here sin(1/x) keeps swinging, so no known limit fits.',
    ],
    ['Squeeze', 'sin(1/x) stays between −1 and 1, so x·sin(1/x) is trapped between −|x| and |x|.', true],
    noRoot,
  ],
  '(1 + 2x)^(1/x)': [
    ['Plug in', '1 + 0 = 1 and 1/0 has no value. That is 1^∞, which says nothing.'],
    ['Factor', 'There is nothing to factor. The x is in the exponent.'],
    ['Known limit', '(1 + w)^(1/w) heads for e when w heads for 0. Here w = 2x.', true],
    noRoot,
  ],
  '(sin(x) − x)/x³': [
    ['Plug in', 'sin(0) − 0 = 0 and 0³ = 0. That is 0/0, which says nothing.'],
    ['Factor', 'sin(x) − x is no polynomial, so there is nothing to factor.'],
    [
      "L'Hospital's rule",
      'Nothing simpler fits. Differentiate the top and the bottom, each on its own.',
      true,
    ],
    noRoot,
  ],
  '1/x': [
    ['Plug in', '1/0 is no number. Plugging in gives nothing.'],
    noRoot,
    [
      'Look at each side',
      'x is tiny and negative on the left, and tiny and positive on the right. Compare the signs.',
      true,
    ],
    noLimit,
  ],
  '|x|/x': [
    ['Plug in', '|0|/0 is 0/0, which says nothing.'],
    [
      'Look at each side',
      '|x| is −x on the left and x on the right. So each side is a limit of its own.',
      true,
    ],
    noRoot,
    noLimit,
  ],
  '1/(x − 2)²': [
    ['Plug in', '(2 − 2)² is 0, and 1/0 is no number.'],
    noRoot,
    [
      'Look at each side',
      'Plugging in gives 1/0. So look at each side: the bottom is a square, so it is positive on both.',
      true,
    ],
    noLimit,
  ],
  'x + 2step(x − 1)': [
    ['Plug in', 'The jump is at x = 1. The height there is not what the heights next to it head for.'],
    noRoot,
    [
      'Look at each side',
      'step(x − 1) is 0 on the left and 1 on the right, so each side plugs in on its own.',
      true,
    ],
    noLimit,
  ],
  '(3x² + 2x)/(5x² − 1)': [
    ['Plug in', '∞ is no number that you can put in for x. ∞/∞ says nothing.'],
    noRoot,
    [
      'Divide by the highest power',
      'Far out, only the highest power counts. Divide the top and the bottom by x².',
      true,
    ],
  ],
  '√(x² + x) − x': [
    ['Plug in', '∞ − ∞ says nothing. The two parts fight each other.'],
    noLimit,
    ['Conjugate', 'Multiply and divide by √(x² + x) + x. Then ∞ − ∞ becomes a fraction.', true],
  ],
  '√(x² + 1)/x': [
    ['Plug in', '∞/∞ says nothing.'],
    noDifference,
    [
      'Divide by the highest power',
      'The highest power is x. Divide by it, and remember that x is negative at −∞.',
      true,
    ],
  ],
  'ln(x)/x': [
    ['Plug in', 'ln(∞)/∞ is ∞/∞, which says nothing.'],
    noDifference,
    ['Known limit', 'Powers beat logarithms: ln(x)/x heads for 0 far out.', true],
  ],
}

// Functions, Move a graph: what does g look like, and which of the four numbers does it? Every example
// has a question about one change, with `ask` as the numbers that the film then plays. The points that
// the answers name are points of f, and every answer says where they land.
export const move = {
  'x³ − 3x': {
    says: 'Where does the graph of f(x − 3) stand?',
    ask: { tc: 3 },
    chips: [
      [
        '3 left',
        'The minus tempts people to go left. But g(3) = f(3 − 3) = f(0), so (0, 0) of f lands on (3, 0).',
      ],
      [
        '3 right',
        'g needs x = 3 to see what f sees at 0. So (−1, 2) lands on (2, 2): every point moves right.',
        true,
      ],
      [
        '3 up',
        'Up is the y-axis, but only x changes here: the point (−1, 2) lands on (2, 2), at the same height.',
      ],
      [
        '3 down',
        'Down is the y-axis, but only x changes here: the point (−1, 2) lands on (2, 2), not on (−1, −1).',
      ],
    ],
  },
  'x²': {
    says: 'Which way does the graph of −f(x) open?',
    ask: { ta: -1 },
    chips: [
      ['Up', '−f(x) is −x², not (−x)². The point (2, 4) of f lands on (2, −4), below the axis.'],
      ['Down', 'Every height changes its sign: (2, 4) lands on (2, −4), and (1, 1) lands on (1, −1).', true],
      [
        'Left',
        'Left and right belong to x, and x stays. Only the heights turn over: (2, 4) lands on (2, −4).',
      ],
      [
        'Right',
        'Left and right belong to x, and x stays. Only the heights turn over: (1, 1) lands on (1, −1).',
      ],
    ],
  },
  '|x|': {
    says: 'Where does the graph of f(−x) stand?',
    ask: { tb: -1 },
    chips: [
      ['Left', '−x moves nothing. The points (2, 2) and (−2, 2) only trade places: (2, 2) lands on (−2, 2).'],
      [
        'Upside down',
        'Upside down is −f(x). Here (2, 2) lands on (−2, 2), at the same height, not on (2, −2).',
      ],
      [
        'The same',
        '(2, 2) lands on (−2, 2) and (−2, 2) lands on (2, 2). |x| is even, so the two sides swap.',
        true,
      ],
      ['Down', 'Nothing changes a height here: (1, 1) lands on (−1, 1), at the same height.'],
    ],
  },
  '√x': {
    says: 'Where does the graph of f(−x) lie?',
    ask: { tb: -1 },
    chips: [
      [
        'Left',
        'g(−4) = f(4) = 2, so the point (4, 2) of f lands on (−4, 2). The graph is a mirror image.',
        true,
      ],
      ['Right', 'g(4) = √(−4) is no number, but g(−4) = √4 = 2. So (4, 2) lands on (−4, 2).'],
      ['Below', 'Below is −f(x). With f(−x) only x changes: (4, 2) lands on (−4, 2), still above the axis.'],
      ['Nowhere', '√(−x) has a value for every x ≤ 0: g(−4) = 2, so the point (4, 2) lands on (−4, 2).'],
    ],
  },
  '1/x': {
    says: 'Far to the right, f(x) + 1 comes close to which line?',
    ask: { td: 1 },
    chips: [
      ['y = 0', 'That is the line of f. But g(100) = 1/100 + 1 = 1.01, so g stays 1 above it.'],
      [
        'y = 1',
        'g(100) = 1/100 + 1 = 1.01. Every height is 1 more, so the line y = 0 of f moves up to y = 1.',
        true,
      ],
      ['y = 2', 'g(100) = 1/100 + 1 = 1.01, not close to 2. Adding 1 moves the line y = 0 up by 1 only.'],
      [
        'x = 1',
        'Adding to the heights moves nothing sideways. g(100) = 1/100 + 1 = 1.01: the graph is flat far out.',
      ],
    ],
  },
  'sin(x)': {
    says: 'How long is one wave of the graph of f(2x)?',
    ask: { tb: 2 },
    chips: [
      [
        'π/2',
        'That is half a wave: g(π/4) = sin(π/2) = 1 is a top, and g(3π/4) = sin(3π/2) = −1 is a trough.',
      ],
      ['π', 'The top g(π/4) = sin(π/2) = 1 comes again at g(5π/4) = sin(5π/2) = 1, which is π later.', true],
      ['2π', 'That is the wave of f. g has tops at π/4 and 5π/4, only π apart: g(π/4) = 1 and g(5π/4) = 1.'],
      ['4π', 'b = 2 makes it narrower, not wider. The tops g(π/4) = 1 and g(5π/4) = 1 are π apart.'],
    ],
  },
  'e^x': {
    says: 'At which height does the graph of 2f(x) cross the y-axis?',
    ask: { ta: 2 },
    chips: [
      [
        '0.5',
        '2f(x) multiplies and does not divide: g(0) = 2 · 1 = 2. The point (0, 1) of f lands on (0, 2).',
      ],
      ['1', 'That is where f crosses. g(0) = 2 · f(0) = 2 · 1 = 2: every height doubles, also at x = 0.'],
      ['2', 'g(0) = 2 · f(0) = 2 · 1 = 2. The point (0, 1) of f lands on (0, 2).', true],
      ['e', 'e is f(1), the height one step to the right. At x = 0, g(0) = 2 · 1 = 2.'],
    ],
  },
  'ln(x)': {
    says: 'Which line does the graph of f(x − 3) come close to?',
    ask: { tc: 3 },
    chips: [
      ['x = −3', 'The 3 moves f to the right. g(−2) = ln(−5) has no value: g lives where x − 3 is positive.'],
      [
        'x = 0',
        'That is the line of f. g(0.5) = ln(−2.5) has no value: g starts later, where x − 3 is positive.',
      ],
      [
        'x = 1',
        'That is where f is 0. g(1) = ln(−2) has no value. g reaches 0 at x = 4, because g(4) = ln(1) = 0.',
      ],
      [
        'x = 3',
        'g(4) = ln(1) = 0 and g(3.01) = ln(0.01) ≈ −4.6: it sinks along x = 3, but never touches it.',
        true,
      ],
    ],
  },
  'e^(−x²)': {
    says: 'Is the bell of f(2x) wider or narrower than f?',
    ask: { tb: 2 },
    chips: [
      [
        'Wider',
        'b = 2 squeezes the graph. g(1) = e^(−4) ≈ 0.02, but f(1) = e^(−1) ≈ 0.37: g is already low at x = 1.',
      ],
      [
        'Narrower',
        'g(1) = f(2) = e^(−4) ≈ 0.02, while f(1) ≈ 0.37. So g falls faster: it is squeezed toward the y-axis.',
        true,
      ],
      [
        'Taller',
        'The top stays: g(0) = f(0) = 1. Only x is changed, so every height is still a height of f.',
      ],
      ['Shorter', 'The top stays: g(0) = f(0) = 1, and no new height appears. Only the width changes.'],
    ],
  },
}

// For a function that has no question of its own: f(x + 2). The answers name the point `A` of f that is
// closest to x = 0. `pair` and `nice` write numbers for people, and `is` gives = or ≈.
export const plain = (A, { pair, nice, is }) => {
  const [x, y] = A,
    to = [x - 2, y],
    land = `${pair(A)} of f lands on ${pair(to)}`,
    value = `g(${nice(x - 2)}) = f(${nice(x)}) ${is(y)} ${nice(y)}`
  return {
    says: 'Where does the graph of f(x + 2) stand?',
    ask: { tc: -2 },
    chips: [
      ['2 left', `${value}: the point ${land}.`, true],
      ['2 right', `The plus misleads. ${value}, so ${pair(A)} lands on ${pair(to)}: left.`],
      ['2 up', `No height changes, only x: ${pair(A)} lands on ${pair(to)}.`],
      ['2 down', `The heights stay: the point ${land}, at the same height.`],
    ],
  }
}
// f(2x − 6) is f(2(x − 3)): 3 to the right, and not 6. `A` is the point of f at x = 0.
export const bracket = (A, { pair, nice }) => {
  const land = `${pair(A)} lands on (3, ${nice(A[1])})`
  return {
    says: 'How far to the right does the graph of f(2x − 6) move?',
    ask: { tb: 2, tc: 3 },
    chips: [
      ['−3', `2x − 6 = 2(x − 3). g(3) = f(2 · 3 − 6) = f(0), so ${land}: to the right.`],
      ['3', `2x − 6 = 2(x − 3), so ${land}: 3 to the right, and squeezed by 2.`, true],
      ['6', `6 is what 2x − 6 subtracts, but 2x − 6 = 2(x − 3). ${land}, not on (6, ${nice(A[1])}).`],
      ['12', `g(3) = f(2 · 3 − 6) = f(0), so ${land}. Nothing is multiplied by 6 or 2 there.`],
    ],
  }
}

// Answers to choose from for the lesson Circle, a bank for each tab, so that several people can add to them at the
// same time. A question looks its answers up by its own name.
export const unroll = {
  // How many times does the width of a circle fit around it?
  guess: [
    ['2', 'Across the middle and back is 2 widths. The rim bends away from that line, so it is longer.'],
    ['3', 'Six slices have straight edges of 1/2 each, 3 in all. The rim is longer than those shortcuts.'],
    [
      'a bit more than 3',
      'The hexagon inside gives 3, the square around gives 4. The film finds 3.14…, a bit more than 3.',
      true,
    ],
    ['4', 'The square around the circle has a way around of 4. The circle fits inside it, so it is shorter.'],
  ],
  // Archimedes found π < 22/7 with 96 slices: 3.1410 < π < 3.1428.
  seven: [
    ['Yes', '22/7 = 3.142857…, but 96 slices show that π is less than 3.1428. So 22/7 is not π.'],
    [
      'No, π is a bit smaller',
      '22/7 = 3.142857… is more than 3.1428, and 96 slices show π is less than 3.1428.',
      true,
    ],
    ['No, π is a bit larger', '22/7 = 3.142857…, and π is less than 3.1428. So π is the smaller one.'],
    ['Nobody knows', 'The slices decide it: π is less than 3.1428, and 22/7 = 3.142857…, so they differ.'],
  ],
}

// Around: 2πr
export const around = {
  twice: [
    ['the same', 'A wheel twice as wide has a rim twice as long. The small one rolls only half as far.'],
    ['2 times', 'Twice as wide, twice as long around: every length of a picture grows alike.', true],
    ['3 times', 'About 3 widths fit around, and each width is 2 times longer: 2 times as far.'],
    ['4 times', 'That is the area: twice as wide covers 4 times the ground. A length only doubles.'],
  ],
}

// Inside: πr². The answers say what is true about a real shape that the picture can show.
export const inside = {
  // How many squares with the side r hold as much as the circle?
  guess: [
    ['2', 'The square that stands tilted inside the circle is exactly 2 r². The circle is larger than that.'],
    ['3', 'The shape with 12 sides inside the circle is exactly 3 r². The circle is a bit larger than that.'],
    [
      'a bit more than 3',
      'More than the shape inside (3 r²), and less than the square around (4 r²). The film shows how much.',
      true,
    ],
    ['4', 'The square around the circle is exactly 4 r², but the circle leaves out its four corners.'],
  ],
  // One pizza that is 30 cm wide, or two that are 20 cm wide?
  pizza: [
    ['the two small ones', 'Two small pizzas have 2 · π · 10² ≈ 628 cm². The big one has π · 15² ≈ 707 cm².'],
    [
      'the big one',
      'π · 15² ≈ 707 cm² is more than 2 · π · 10² ≈ 628 cm². The area grows with r², not with r.',
      true,
    ],
    [
      'the same',
      'The two small ones have 2 · π · 10² ≈ 628 cm², the big one π · 15² ≈ 707 cm². Not the same.',
    ],
  ],
  // Do 3 rings fit into a rectangle as well as 100?
  rings: [
    [
      'only with many rings',
      'That is true for slices, where the edges are wavy. Strips of rings fit exactly.',
    ],
    [
      'yes, exactly',
      'Strips of 3 rings fit like those of 100. More rings only bring each strip closer to its ring.',
      true,
    ],
    ['no, there is a gap', 'Look at the corners: 3 steps fit into 3 steps. Nothing is left over.'],
  ],
}

// Answers to choose from for the lesson Sphere, a bank for each tab, so that two people can add to them at
// the same time. A question looks its answers up by its own name. An answer is [label, what to say about
// it, true if it is right], as above.
export const volume = {
  first: [
    ['πr³', 'That is a can as wide as the ball, but only half as high. The ball holds more than that.'],
    ['4πr²', 'That is the skin of the ball. A volume needs r three times.'],
    [
      '4/3 πr³',
      'Yes. The coins add up to π ∫ (r² − x²) dx, and the 1/3 comes from the integral of x².',
      true,
    ],
    ['4πr³', 'Almost. The factor is 4/3, not 4: the 3 comes from the integral of x². The film shows it.'],
  ],
  liters: [
    ['0.56 L', 'That is 560 cm³, a ball with a radius of about 5 cm. A soccer ball has a radius of 11 cm.'],
    [
      '5.6 L',
      'Yes. 4/3 π · 11³ is about 5,575 cm³, and a liter is 1,000 cm³. A real ball has a wall, so it holds a bit less.',
      true,
    ],
    ['56 L', 'That is a ball almost 50 cm wide, like a big beach ball. A soccer ball is 22 cm wide.'],
    ['560 L', 'That is a ball 1 meter wide, as tall as a small child. A soccer ball is 22 cm wide.'],
  ],
}
export const skin = {
  // How many flat discs, as wide as the ball, together have as much area as its skin?
  discs: [
    [
      '2',
      'Two discs would be the front and the back of the ball. But the skin bulges, so there is more of it.',
    ],
    ['3', 'Half of the skin, a bowl, is as big as two discs. The other half is a second bowl.'],
    [
      '4',
      'Yes. The film rolls the skin out into a label, cuts it up and curls it into four discs: 4πr².',
      true,
    ],
    [
      'π',
      'π is in the area of every disc, but it does not count them. Each disc has πr², and the skin has 4πr².',
    ],
  ],
  // How much of the Earth lies between the tropics? sin 23.44° = 0.398
  tropics: [
    [
      '20 %',
      'The band looks thin on a globe. But its height, 2r · sin 23.44°, is a good part of the 2r of the ball.',
    ],
    ['26 %', '23.44° is 26 % of 90°. But the skin is spread evenly over the height, not over the angle.'],
    [
      '40 %',
      'The zone is 2r · sin 23.44° high, so it has the share sin 23.44° = 0.398 of the skin, about 40 %.',
      true,
    ],
    [
      '50 %',
      'Half of the skin lies between 30° north and 30° south, since sin 30° = 1/2. The tropics are closer in.',
    ],
  ],
}

// Motion: a car on a straight road. A question for each example, with its numbers. The film shows the answer.
export const motion = {
  cubic: {
    says: 'When does the car turn around?',
    chips: [
      ['t = 1', 'It turns again at t = 3: v = 3(t − 1)(t − 3) changes sign there, and s falls from 4 to 0.'],
      [
        't = 1 and 3',
        'v = 3(t − 1)(t − 3) changes sign at both. s climbs to 4, falls back to 0, and then climbs again.',
        true,
      ],
      [
        't = 0 and 3',
        's = 0 at both, so the car is on the start line there. But v(0) = 9, so it does not turn.',
      ],
      ['never', 'From t = 1 to t = 3, s falls from 4 to 0: the car drives backwards for a while.'],
    ],
  },
  sine: {
    says: 'How far does the car drive in all?',
    chips: [
      ['0 m', 'That is the displacement: s(2π) − s(0) = 0. The car is back home, but it drove 4 + 8 + 4 m.'],
      ['8 m', '8 m is one leg, from s = 4 down to s = −4. The car also drives 4 m out and 4 m home.'],
      ['16 m', 'It drives 4 m up, 8 m down and 4 m back, since v = 4cos(t) is 0 at t = π/2 and 3π/2.', true],
      ['25 m', '4 · 2π ≈ 25 would need 4 m/s all the time. But v = 4cos(t) is 0 at both turns.'],
    ],
  },
  parabola: {
    says: 'How far does the car drive in 5 seconds?',
    chips: [
      [
        '5 m',
        'That is s(5) − s(0), how far it is from the start. It drives 4 m backwards and then 9 m forwards.',
      ],
      [
        '9 m',
        '9 m is the last leg, from s = −4 to s = 5. Before it, the car drives 4 m backwards, until t = 2.',
      ],
      [
        '13 m',
        'v = 2t − 4 is 0 at t = 2. The car drives 4 m backwards, and then 9 m forwards: 4 + 9 = 13 m.',
        true,
      ],
      ['4 m', 'That is only the way back, until t = 2 where s = −4. Then the car turns and drives on.'],
    ],
  },
  decay: {
    says: 'Does the car ever drive backwards?',
    chips: [
      ['never', 's stays above 0, but v is negative after t = 1: s falls from 0.37 to 0.01.'],
      [
        'after t = 1',
        'v = (1 − t)·e^(−t) is positive until t = 1 and negative after it: s falls from 0.37 to 0.01.',
        true,
      ],
      ['at the start', 'v(0) = 1 is positive, so the car first drives forwards. It turns around at t = 1.'],
      ['only slows', 'After t = 1, v is negative: v(2) = −0.14. That is backwards, not just slower.'],
    ],
  },
  throw: {
    says: 'When does the car turn around?',
    chips: [
      ['t = 0', 's(0) = 0 is the start line, and v(0) = 6: the car sets off forwards, so it does not turn.'],
      [
        't = 3',
        'v = −2t + 6 is 0 at t = 3. There s = 9 is the farthest that the car gets, and then it comes back.',
        true,
      ],
      ['t = 6', 's(6) = 0, so the car is back at the start. But v(6) = −6: it is still driving backwards.'],
      ['never', 'v = −2t + 6 is positive before t = 3 and negative after it: forwards, and then backwards.'],
    ],
  },
  corner: {
    says: 'What is the velocity at t = 2?',
    chips: [
      ['0 m/s', 'The car turns around, but v jumps from −1 to 1. On the way it never takes the value 0.'],
      ['1 m/s', 'That is v after t = 2. Before t = 2, v = −1: the two sides disagree.'],
      ['−1 m/s', 'That is v before t = 2. After t = 2, v = 1: the two sides disagree.'],
      [
        'does not exist',
        's = |t − 2| has a corner at t = 2: the slope is −1 on the left and 1 on the right.',
        true,
      ],
    ],
  },
  still: {
    says: 'How far does the car drive in 4 seconds?',
    chips: [
      [
        '3 m',
        'The car is 3 m from the zero mark all the time, but it never moves. Position is not distance.',
      ],
      [
        '0 m',
        's = 3 never changes, so v = 0 all the time. The car stands still, 3 m from the zero mark.',
        true,
      ],
      ['4 m', 'The drive lasts 4 s, but a car with v = 0 does not get any farther by waiting longer.'],
      ['12 m', '3 · 4 = 12 would be 3 m/s for 4 s. Here 3 is the position, and the velocity is s′ = 0.'],
    ],
  },
  area: {
    says: 'Where is the car after 4 seconds?',
    chips: [
      ['2 m', 'That is where it starts. The area under v is 4/3 − 4/3 + 4/3 = 4/3, so s(4) = 2 + 4/3.'],
      ['4/3 m', '4/3 is only the area under v. The car starts at s(0) = 2, so s(4) = 2 + 4/3.'],
      ['10/3 m', 's(4) = s(0) + the area = 2 + 4/3 = 10/3 ≈ 3.33 m. The pieces are 4/3, −4/3 and 4/3.', true],
      ['4 m', '4 m is the distance driven, 3 pieces of 4/3. But one piece is backwards, so s(4) = 10/3.'],
    ],
  },
  back: {
    says: 'Where is the car after 6 seconds?',
    chips: [
      ['9 m', 'The car is at 9 m after 3 s, where v = 0. Then v is negative, and it drives 9 m back.'],
      [
        '0 m',
        'The area above the axis (9) and below it (−9) cancel: s(6) = 0 + 9 − 9 = 0. The car is home.',
        true,
      ],
      ['18 m', '9 + 9 = 18 m is how far it drives, but half of it is backwards: s(6) = 9 − 9 = 0.'],
      [
        '36 m',
        '6 · 6 = 36 would be 6 m/s all the time. But v = 6 − 2t falls to −6 and changes sign at t = 3.',
      ],
    ],
  },
}

// Spin a curve: a question for each solid of the examples, and one about the radius for every other curve. The film
// shows the answer. `secret` marks the questions about the volume itself, so that the panel keeps its numbers back.
export const spin = {
  double: {
    says: 'Every coin gets twice the radius and keeps its thickness. How does the volume change?',
    chips: [
      [
        '2 times',
        'A coin has the area πR². With 2R it is π(2R)² = 4πR²: the radius is squared, so it counts twice.',
      ],
      [
        '4 times',
        'Yes. π(2R)² = 4πR², so every coin is 4 times as big, and so is the sum, whatever the curve is.',
        true,
      ],
      [
        '8 times',
        'That is when the length doubles as well, like a ball with twice the radius. Here only R changes.',
      ],
      ['it depends', 'Not on the curve. Every coin is π R² Δx, so every coin gets 4 times as much volume.'],
    ],
  },
  cone: {
    says: 'The line y = x spins from 0 to 2 into a cone. Which part of the can around it does the cone fill?',
    chips: [
      [
        '1/2',
        'That is the triangle in its rectangle. A cone is made of discs: π ∫ x² dx = 8π/3, and the can holds 8π.',
      ],
      [
        '1/3',
        'Yes. π ∫ x² dx = 8π/3 is one third of the can, π · 2² · 2 = 8π. The third comes from x³/3.',
        true,
      ],
      [
        '2/3',
        'That is a ball in its can. The cone is slimmer: its coins at the left are tiny, so it fills 8π/3 of 8π.',
      ],
    ],
  },
  ball: {
    says: 'The curve √(4 − x²) spins into a ball. How many times as much does it hold when its radius is 4 and not 2?',
    chips: [
      [
        '2 times',
        'The radius doubles, but so does the length of the stack, and every coin gets 4 times the area.',
      ],
      ['4 times', 'That is only the area of the coins. The stack is also twice as long, so 4 · 2 = 8 times.'],
      ['8 times', 'Yes. V = 4/3 πr³, and 2³ = 8: 32π/3 ≈ 33.5 becomes 256π/3 ≈ 268.1.', true],
      [
        '16 times',
        'That is 2⁴. A volume has the radius three times, r · r · r, so its number grows 2³ = 8 times.',
      ],
    ],
  },
  lemon: {
    secret: true,
    says: 'The lemon sin(x) is π long and 2 wide. Which part of the can around it, with the volume π², does it fill?',
    chips: [
      [
        '1/3',
        'That is a cone, which is slim all the way. The lemon is round in the middle: π ∫ sin²(x) dx = π²/2.',
      ],
      [
        '1/2',
        'Yes. sin²(x) is 1/2 on average, so π ∫ sin²(x) dx = π · π/2, half of the can π · 1² · π = π².',
        true,
      ],
      [
        '2/3',
        'That is a ball in its can. The lemon ends in two points, so it is slimmer: π²/2 of π² is 1/2.',
      ],
      [
        '3/4',
        'The middle is almost as wide as the can, but the coins near the points are tiny: π²/2 is half of π².',
      ],
    ],
  },
  pipe: {
    secret: true,
    says: 'A pipe is 4 long, with the outer radius 3 and the inner radius 2. What is its volume?',
    chips: [
      ['4π', 'That is π (3 − 2)² · 4. Square first, then subtract: π (3² − 2²) · 4. A washer is R² − r².'],
      [
        '20π',
        'Yes. Every washer is π (3² − 2²) = 5π thick by 1, and 4 of them make π (9 − 4) · 4 = 20π.',
        true,
      ],
      ['36π', 'That is the outer cylinder, π · 3² · 4. The hole takes away π · 2² · 4 = 16π.'],
      ['52π', 'The hole is taken away, not added: π (9 − 4) · 4 = 20π, and not π (9 + 4) · 4 = 52π.'],
    ],
  },
  donut: {
    secret: true,
    says: 'A circle with the radius 1 spins around a line 2 below its middle. What is the volume of the donut?',
    chips: [
      [
        '4π',
        'That is the way of the middle, 2π · 2. Multiply it by the area of the circle, π: 4π · π = 4π².',
      ],
      [
        '4π²',
        'Yes. The washers are π (R² − r²) = 8π√(1 − x²), and they add up to 4π². Also: area π times way 4π.',
        true,
      ],
      [
        '16π/3',
        'That is π ∫ (R − r)² dx = π ∫ 4(1 − x²) dx. Square first: R² − r² = 8√(1 − x²), not (R − r)².',
      ],
      [
        '8π²',
        'The middle of the circle goes around a circle of length 2π · 2 = 4π, not 8π, so π · 4π = 4π².',
      ],
    ],
  },
}

// Growth. Every wrong answer is a typical mistake, and what it says can be checked with a calculator. `second` is
// about a bank that pays every second (31,536,000 times in a year), `squeeze` about the squeezed axis, and `halves` about
// a medicine that halves every hour.
export const growth = {
  second: [
    [
      '$2',
      'That is once a year. Every payment also earns interest on the payments before it, so $2 is too little.',
    ],
    [
      '$2.72',
      'Every month gives $2.61 and every day $2.71. Every second gives $2.71828, and it never passes e = 2.718…',
      true,
    ],
    [
      '$3',
      'Every day gives $2.71, every second $2.71828. It settles near 2.718 and never passes it, so $3 is too much.',
    ],
    [
      'no limit',
      'Each of the 31,536,000 payments is only 0.0000032% of the balance. Together they stop at $2.718…',
    ],
  ],
  squeeze: [
    ['steeper', 'Squeezing pulls the tall part in: the dot at height 64 comes down to 5.16 when p = 0.'],
    [
      'a line',
      'At p = 0 the dots sit at 1, 1.69, 2.39, 3.08 … Each step adds the same 0.69, which is ln 2.',
      true,
    ],
    ['bends down', 'That needs steps that get smaller. Here every step adds the same 0.69 at p = 0.'],
    ['upside down', 'Squeezing never turns a height around: 64 stays above 32, and the curve still climbs.'],
  ],
  halves: [
    ['3', 'After 3 hours 1/8 = 12.5% is left. That is still more than 10%, so one more halving is needed.'],
    [
      '4',
      '1/16 = 6.25% is less than 10%. It is exactly 10% after log₂ 10 ≈ 3.32 halvings, so 4 whole hours.',
      true,
    ],
    [
      '9',
      'That takes 10% as the loss every hour. A halving takes half, so after 9 hours only 1/512 is left.',
    ],
    [
      '10',
      '10 is the percent, not the hours. After 10 hours only 1/1024 is left. Less than 10% needs only 4.',
    ],
  ],
}

// Complete the square. Every wrong answer is one of the slips that everybody makes. `corner` is about x² + 6x, a square x
// by x and two strips 3 by x. `perfect`, `forgot`, `none` and `times` have their numbers in the question. The lowest point has its own
// answers, made from the numbers on the page, in square.mjs.
export const square = {
  corner: [
    ['3', 'That is b/2, a side of the corner, not its area. The corner is a square 3 by 3.'],
    ['6', 'That is b, both strips together. The missing corner is only one square, 3 by 3.'],
    ['9', '3 · 3 = 9. The corner is a square with the side b/2 = 3, so its area is (b/2)².', true],
    ['18', 'That is two corners. The two strips leave one corner open, so only one is missing.'],
  ],
  perfect: [
    ['x² + 6x + 3', 'The 3 is b/2, a side. The corner is 3 · 3 = 9, so x² + 6x + 3 is not a square.'],
    ['x² + 6x + 6', 'The 6 is b. A square needs the corner (b/2)² = 9, so x² + 6x + 6 is not a square.'],
    ['x² + 6x + 9', 'Yes. 9 = 3 · 3 is the corner, so x² + 6x + 9 is (x + 3)². Check x = 1: 16 = 4².', true],
    ['x² + 3x + 9', 'With 3x, each strip is 3/2 wide. Its corner is (3/2)² = 9/4, not 9.'],
  ],
  forgot: [
    ['Nothing', 'At x = 2, x² + 6x is 16, but (x + 3)² is 25. They are not the same.'],
    [
      'To take 9 out',
      'The corner 9 was added to fill the square, so it has to be taken out: x² + 6x = (x + 3)² − 9.',
      true,
    ],
    ['To take 3 out', 'That takes out b/2. (x + 3)² − 3 is x² + 6x + 6, which is 6 too much. It must be 9.'],
    ['To add 9', 'The square already has its corner. Adding 9 again gives x² + 6x + 18, not x² + 6x.'],
  ],
  none: [
    [
      'It stays above 0',
      '(x + 1)² + 4 is never below 4, because a square is never below 0. So y is never 0.',
      true,
    ],
    ['It opens down', 'a = 1 is positive, so it opens upward. That is why the lowest point matters.'],
    [
      'It is left of 0',
      'Left or right does not matter. The height of the lowest point does: it is 4, above the axis.',
    ],
    [
      'Roots are far away',
      'The lowest point is at height 4, so the parabola never comes down to the axis, however far you look.',
    ],
  ],
  // 2x² + 12x + 5 = 2(x + 3)² − 13: the corner 9 counts 2 times
  times: [
    [
      '−13',
      'The corner 9 counts 2 times: 2(x + 3)² is 2x² + 12x + 18. So 18 comes out, and 5 − 18 = −13.',
      true,
    ],
    [
      '−4',
      'That is the answer for x² + 6x + 5. With 2x² the corner 9 counts 2 times, so 18 comes out, not 9.',
    ],
    ['14', 'That adds the corner. It was added to fill the square, so it comes out: 2 · 9 = 18, not +9.'],
    ['5', '2(x + 3)² is 18 more than 2x² + 12x. That 18 has to come out, so the end is 5 − 18.'],
  ],
}

// Spot the cheat. A cheat that has been found is a good place to learn what a proof must show, so every wrong answer
// says what is true about its idea, with a number that can be checked. `where` is about the pieces of the square of 8
// (12, 20, 12 and 20 small squares), `circle` and `area` and `step` about the staircase round a circle of diameter 1.
export const cheat = {
  where: [
    [
      'a piece grows',
      'No piece changes: the triangles keep the legs 8 and 3, and the trapezoids keep 3, 5 and 5.',
    ],
    ['counted twice', 'No square lies twice: the pieces hold 12 + 12 + 20 + 20 = 64.'],
    [
      'a thin gap',
      'Yes. A gap of exactly 1 square runs from corner to corner. It is about 0.117 squares wide.',
      true,
    ],
    [
      'sizes differ',
      'The same four pieces: 12 + 12 + 20 + 20 = 64, in the square and in the rectangle. Only 65 is new.',
    ],
  ],
  proof: [
    [
      'a good drawing',
      'A drawing is only a picture. A thick line can hide a gap, as it does here, so it proves nothing.',
    ],
    [
      '8 × 8 = 64',
      'True, but the square is not the trouble. It says nothing about how the pieces lie in the rectangle.',
    ],
    [
      '3 ÷ 8 ≠ 2 ÷ 5',
      'Yes: 3 ÷ 8 = 0.375 and 2 ÷ 5 = 0.4. Two slopes bend the line, so the pieces cannot touch along it.',
      true,
    ],
    [
      '13 × 5 = 65',
      'True, and that is the puzzle: 65 is not 64. But it is about the areas, not about the edges.',
    ],
  ],
  circle: [
    [
      '3',
      'A hexagon with its corners on the circle is exactly 3 long. The circle is longer than any convex shape inside.',
    ],
    [
      'π',
      'The circle is 1 wide, so it is π ≈ 3.1416 around. The staircase is longer: its steps go across and down.',
      true,
    ],
    [
      '3.5',
      'The polygon with 8 sides round the circle is 3.3137 long, and the circle is shorter than any shape round it.',
    ],
    [
      '4',
      'That is the staircase. A polygon with 8 sides round the circle is only 3.3137 long, and it is outside as well.',
    ],
  ],
  area: [
    ['on 1', 'It is 0.9142 after one fold and 0.7884 after seven. It keeps coming down, so it is not 1.'],
    [
      'on π/4',
      'Yes: 0.8087 after four folds, 0.7884 after seven, and π/4 ≈ 0.7854. Areas can be trusted, lengths not.',
      true,
    ],
    [
      'on 0.9',
      'It is below 0.9 from the second fold on, and 0.7884 after seven. It settles on π/4 ≈ 0.7854.',
    ],
    ['nowhere', 'It never goes below the area of the circle, π/4 ≈ 0.7854, and it keeps coming down to it.'],
  ],
  step: [
    ['the same', 'Across 1 and down 1 is 2, but the straight way is only √2 ≈ 1.4142. That is not the same.'],
    [
      '√2 times',
      'Yes: 2 ÷ √2 = √2 ≈ 1.4142. Close in, a stair is about 41% longer than its curve: they do not lie along it.',
      true,
    ],
    [
      '2 times',
      'The stairs are 2 long, but the straight way is √2 ≈ 1.4142, not 1. So it is 2 ÷ √2 = √2 ≈ 1.4142 times.',
    ],
    [
      '4 ÷ π times',
      'That is the whole staircase over the whole circle, 4 ÷ π ≈ 1.2732. At 45° it is √2 ≈ 1.4142, the most.',
    ],
  ],
}

// Count π. Every wrong answer is a typical idea, and what it says can be checked with the film. `hits` is about 100 kg against 1 kg,
// `equal` about two blocks of 1 kg, `heavy` about 10,000 kg, `same` is about what a hit leaves as it is, and `fast` about a big block
// that comes in twice as fast (its answers are shares of the true number, in the order of their buttons: 2, 1, 1/2, 4).
export const blocks = {
  hits: [
    [
      '3',
      'Equal blocks make 3 hits. A block that is 100 times heavier pushes the small one back again and again.',
    ],
    ['10', '10 is the square root of 100, the right size. The hits are about π times that: π × 10 ≈ 31.4.'],
    ['31', 'Yes: π ÷ α ≈ 31.5, and the first point is not a hit. The angle α ≈ 0.0997 is almost 1/10.', true],
    ['100', '100 is how much heavier it is. The hits grow only like the square root of the mass.'],
  ],
  equal: [
    ['2', 'The small block still comes back from the wall and hits the big one. That is a third hit.'],
    ['3', 'Yes: big hits small, small hits the wall, small hits big. Then the big block moves away.', true],
    ['4', '4 is π ÷ α, the points on the circle. The first point is the start, not a hit: 3 hits.'],
    ['5', '5 hits are for 3 kg against 1 kg. Equal blocks stop after the third hit.'],
  ],
  heavy: [
    [
      '31',
      '31 was for 100 kg. 100 times the mass makes α about ten times smaller, so about ten times as many hops.',
    ],
    ['100', '100 is how much heavier it is. The hits grow like the square root of that: ten times as many.'],
    [
      '314',
      'Yes: α is about ten times smaller, near 0.01, and π ÷ α ≈ 314.2. Round up, and take the start away.',
      true,
    ],
    ['10,000', '10,000 is the mass. The hits are about π times its square root, which is 100: about 314.'],
  ],
  same: [
    ['big block', 'The big block slows at the first hit. The wall does not change it.'],
    ['small block', 'The small block rests at first, and the first hit gives it speed.'],
    ['energy', 'Yes. No hit loses energy, and that is why the point stays on the circle.', true],
    ['mass × speed', 'A hit with the wall pushes the small block back: the total changes.'],
  ],
  fast: [
    ['twice', 'The circle gets twice as big, but the mirrors keep their angle α. The count does not change.'],
    [
      'the same',
      'Yes: more speed only makes the circle bigger. The angle α, and so the count, stay the same.',
      true,
    ],
    [
      'half',
      'Faster does not make fewer hits. The hits come faster, and the mirrors still give the same count.',
    ],
    ['four times', 'The energy is four times as large, but α depends only on the two masses. Same count.'],
  ],
}

// Growing box. An answer is [label, why, right, what it stands for in the drawing]: a place on the bars of the card. `rule` is about
// f = x² and g = x at x = 2, `cube` about x³ at x = 2, and `pattern` about x · x³ at x = 2, where the box shows the slope of x⁴ as
// its two strips. The answers about the growth of a square follow its numbers, and are made in box.mjs.
export const box = {
  rule: [
    [
      '4',
      'f′ · g′ = 4 · 1 = 4. But f · g = x³ has the slope 3x² = 12: the strips are f · g′ and g · f′.',
      false,
      4,
    ],
    ['12', 'f · g′ + g · f′ = 4 · 1 + 2 · 4 = 12, and f · g = x³ has the slope 3x² = 12 at x = 2.', true, 12],
    [
      '8',
      'g · f′ = 2 · 4 = 8 is one strip. The other, f · g′ = 4 · 1 = 4, grows as well: 8 + 4 = 12.',
      false,
      8,
    ],
    ['5', 'f′ + g′ = 4 + 1 adds slopes. The strips are areas: f · g′ + g · f′ = 4 + 8 = 12.', false, 5],
  ],
  cube: [
    [
      '6',
      'A slab is x · x · h = 4h, not x · h. Three slabs make 12h, so the slope is 12, not 3x = 6.',
      false,
      6,
    ],
    ['8', '8 is the volume x³ at x = 2. Its slope is 3 slabs of 4h each, divided by h: 12.', false, 8],
    [
      '12',
      'Three slabs of x · x · h = 4h make 12h. Divided by h that is 12 = 3x². Bars and corner fade.',
      true,
      12,
    ],
    [
      '24',
      '3x³ = 24 counts a slab as x · x · x. A slab is x · x · h, which is 4h, so three make 12h.',
      false,
      24,
    ],
  ],
  pattern: [
    [
      '4x³',
      'x² gives 2x and x³ gives 3x²: x⁴ gives 4x³ = 32 at x = 2, and the strips here add up to it.',
      true,
      32,
    ],
    ['4x²', 'The power drops by one: x³ gives 3x², so x⁴ gives 4x³ = 32 at x = 2, not 4x² = 16.', false, 16],
    [
      '3x³',
      'The number in front is the old power, 4: x⁴ gives 4x³ = 32. The strip f · g′ is 3x³ = 24 alone.',
      false,
      24,
    ],
    ['4x', 'That drops three powers. x³ gives 3x², one less, so x⁴ gives 4x³ = 32, not 8.', false, 8],
  ],
}
