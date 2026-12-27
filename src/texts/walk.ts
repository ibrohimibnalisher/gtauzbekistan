/** Going on foot, and the shops one can enter. Words in braces are filled in by `fill`. */
export const WALK_TEXTS = {
  kDoor: ['Mashinadan tushish, eshiklar', 'Выйти из машины, двери', 'Leave the car, doors'], kWalk: ['Piyoda yurish', 'Идти пешком', 'Walk'], kRun: ['Piyoda yugurish', 'Бежать', 'Run'],
  doLeaveCar: ['Mashinadan tushish', 'Выйти из машины', 'Get out'], doGetIn: ['Mashinaga oʻtirish', 'Сесть в машину', 'Get in'], doGoIn: ['Kirish: {place}', 'Войти: {place}', 'Enter {place}'], doGoOut: ['Tashqariga chiqish', 'Выйти на улицу', 'Go outside'],
  doGoUp: ['Liftda xonaga chiqish', 'Подняться на лифте в номер', 'Take the lift to the room'], doGoDown: ['Liftda pastga tushish', 'Спуститься на лифте', 'Take the lift down'],
  stopFirst: ['Avval mashinani toʻxtating', 'Сначала остановитесь', 'Stop the car first'], doorsBlocked: ['Eshik ochilmaydi, bu yer tor', 'Дверь не открыть, здесь тесно', 'The doors are blocked here'],
  strength: ['Kuch', 'Силы', 'Strength'], bought: ['Olindi: {what}', 'Куплено: {what}', 'Bought: {what}'], shopHint: ['Kassaga yaqinlashing', 'Подойдите к кассе', 'Walk up to the counter'], givesStrength: ['kuch beradi', 'даёт силы', 'restores strength'], newClothes: ['kiyib olasiz', 'сразу наденете', 'you put it on'],
  walkPad: ['Yurish', 'Идти', 'Walk'], runPad: ['Yugurish', 'Бежать', 'Run'],
  walkHelp: ['Mashinani toʻxtatib, eshik tugmasini bosing. Piyoda yurganda chapdagi doira bilan yurasiz, kirish mumkin boʻlgan joy oldida tugma chiqadi.', 'Остановите машину и нажмите кнопку с дверью. Пешком вы ходите кругом слева, у дверей появляется кнопка.', 'Stop the car and press the door button. On foot, walk with the circle on the left; a button appears at doors you can enter.'],
} satisfies Record<string, [string, string, string]>;
