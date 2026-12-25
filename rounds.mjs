// Real circles and real people for the lesson Circle, with the place where every number comes from.

// The radius is `r` in `unit`. `says` is true for the real thing, and people can check it.
export const rounds = {
  // US Mint, coin specifications: 24.26 mm wide
  quarter: { name: 'A US quarter', r: 1.213, unit: 'cm', says: 'The coin is 24.26 mm wide.' },
  // ECMA-130, 8.7: 120 mm wide
  cd: { name: 'A CD', r: 6, unit: 'cm', says: 'A CD is 12 cm wide.' },
  pizza: { name: 'A pizza', r: 15, unit: 'cm', says: 'This pizza is 30 cm wide.' },
  // NBA rule 1, section 2: 18 inches inside
  hoop: { name: 'A basketball hoop', r: 9, unit: 'in', says: 'In the NBA, the hoop is 18 inches wide.' },
  bicycle: { name: 'A bicycle wheel', r: 35, unit: 'cm', says: 'This wheel is 70 cm high.' },
  // IFAB, Laws of the Game 1.2: a radius of 9.15 m
  soccer: {
    name: 'The center circle in soccer',
    r: 9.15,
    unit: 'm',
    says: 'The rules say: a radius of 9.15 m.',
  },
  // londoneye.com, history: 120 m wide
  eye: { name: 'The London Eye', r: 60, unit: 'm', says: 'This Ferris wheel is 120 m wide.' },
  // NASA, Earth fact sheet: 6,378.137 km. The equator is 40,075 km long.
  earth: { name: 'The equator', r: 6378.137, unit: 'km', says: 'The center of the Earth is 6,378 km away.' },
}

// People who found digits of π by cutting the circle into more and more slices (MacTutor, University of St Andrews).
// `sides` finds the same digits with the method of this lesson. Nobody knows how Zu Chongzhi did it: the book is lost.
export const hunters = [
  {
    name: 'Archimedes',
    sides: 96,
    says: 'More than 2,200 years ago, Archimedes showed with 96 sides that π is between 223/71 and 22/7.',
  },
  {
    name: 'Liu Hui',
    sides: 3072,
    says: 'In the 3rd century, Liu Hui in China came to 3.14159 with 3,072 sides.',
  },
  {
    name: 'Zu Chongzhi',
    sides: 24576,
    says: 'In the 5th century, Zu Chongzhi in China knew that π is between 3.1415926 and 3.1415927.',
  },
  {
    name: 'al-Kashi',
    sides: 3 * 2 ** 28,
    says: 'In 1424, al-Kashi found 16 decimals with 805,306,368 sides.',
  },
  {
    name: 'Ludolph van Ceulen',
    sides: 2 ** 62,
    says: 'Ludolph van Ceulen found 35 decimals with up to 2⁶² sides. They were carved on the tombstone.',
  },
]
