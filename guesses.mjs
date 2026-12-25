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
    ['1/2', 'Almost! The fraction is the same as 1 ÷ (√(x + 4) + 2). Its bottom heads for 2 + 2, not for 2.'],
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
    ['2/3', 'Upside down! For a tiny x, the top is almost 3x and the bottom is 2x.'],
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
