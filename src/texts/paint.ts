/** Painting a car. Words in braces are filled in by `fill`. */
export const PAINT_TEXTS = {
  paintHint: ['Rangni bosib koʻring, boʻyash narxi {sum}', 'Нажмите на цвет, чтобы примерить. Покраска: {sum}', 'Click a colour to try it on. Painting costs {sum}'],
  paintTried: ['Koʻrib turibsiz, hali toʻlanmagan', 'Примерка, ещё не оплачено', 'A preview, not paid for yet'],
  paintCar: ['Boʻyash, {sum}', 'Покрасить, {sum}', 'Paint, {sum}'], painted: ['Mashina boʻyaldi', 'Машина покрашена', 'The car is painted'],
  colorNow: ['hozirgi rang', 'нынешний цвет', 'current paint'],
} satisfies Record<string, [string, string, string]>;
