/** Being stopped by a patrol. Words in braces are filled in by `fill`. */
export const PATROL_TEXTS = {
  patrol: ['Patrul', 'Патруль', 'Patrol'],
  pullOver: ['Patrul sizni toʻxtatmoqda', 'Вас останавливает патруль', 'A patrol is stopping you'],
  pullOverHow: ['Oʻngga, yoʻl chetiga oʻting va toʻxtang', 'Прижмитесь к правому краю и остановитесь', 'Pull over to the right and stop'],
  waitForPatrol: ['Joyingizda turing, patrul kelmoqda', 'Стойте на месте, патруль подъезжает', 'Stay where you are, the patrol is on its way'],
  beingWritten: ['Joyingizda turing, jarima yozilmoqda', 'Стойте на месте, выписывают штраф', 'Stay where you are, the fine is being written'],
  patrolDone: ['Yoʻlingizda davom etishingiz mumkin', 'Можете ехать дальше', 'You may drive on'],
  ignoredStop: ['Toʻxtamaganlik uchun jarima', 'Штраф за отказ остановиться', 'Fine for not stopping'],
  kindIgnoredStop: ['Patrul talabiga koʻra toʻxtamagan', 'Отказ остановиться по требованию патруля', 'Did not stop for a patrol'],
  droveOn: ['Patrul toʻxtatganda toʻxtamadingiz', 'Вы не остановились по сигналу патруля', 'You did not stop when a patrol signalled'],
} satisfies Record<string, [string, string, string]>;
