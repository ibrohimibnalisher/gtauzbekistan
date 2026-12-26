/** Money, level and record. Uzbek, Russian, English, like every text in the game. */
export const CAREER_TEXTS = {
  money: ['Pul', 'Деньги', 'Money'], sum: ['soʻm', 'сум', 'soʻm'], level: ['Daraja', 'Уровень', 'Level'], penaltyPoints: ['Jarima bali', 'Штрафные баллы', 'Penalty points'],
  notOwned: ['Bu mashina hali sizniki emas', 'Этой машины у вас пока нет', 'You do not own this car yet'], locked: ['Qulflangan', 'Закрыто', 'Locked'],
  speeding: ['Tezlik uchun jarima', 'Штраф за скорость', 'Speeding fine'], redLight: ['Qizil chiroq uchun jarima', 'Штраф за красный свет', 'Red light fine'], allowed: ['ruxsat etilgani', 'разрешено', 'limit'], ranRed: ['Qizil chiroqda oʻtdingiz', 'Вы проехали на красный', 'You drove through a red light'],
  camera: ['Kamera', 'Камера', 'Camera'], radar: ['Radar', 'Радар', 'Speed radar'],
  licenceTaken: ['Guvohnomangiz olib qoʻyildi', 'Вас лишили прав', 'Your licence was taken'], licenceReturned: ['Guvohnomangiz qaytarildi', 'Вам вернули права', 'Your licence is back'],
  cleanKm: ['Qoidaga rioya qilib yurdingiz', 'Езда без нарушений', 'Clean driving'], salary: ['Kunlik maosh', 'Зарплата за день', 'Daily salary'], levelUp: ['Yangi daraja', 'Новый уровень', 'New level'], outOfFuel: ['Yoqilgʻi tugadi', 'Топливо закончилось', 'Out of fuel'],
  saveUnreadable: ['Saqlangan natija ochilmadi', 'Сохранение не открылось', 'Your saved game could not be opened'], saveUnreadableMore: ['Oʻyin boshidan boshlandi. Eski natija nusxasi brauzerda qoladi.', 'Игра началась заново. Копия старого сохранения останется в браузере.', 'You start over. A copy of the old save stays in the browser.'],
  saveFails: ['Natija saqlanmayapti', 'Игра не сохраняется', 'Your progress is not being saved'], saveFailsMore: ['Brauzer xotirasi yopiq yoki toʻlgan. Sahifani yopsangiz, yangi natija yoʻqoladi.', 'Память браузера закрыта или заполнена. Если закрыть страницу, новый прогресс пропадёт.', 'Browser storage is blocked or full. Closing the page loses your new progress.'], saveWorks: ['Natija yana saqlanmoqda', 'Игра снова сохраняется', 'Your progress is being saved again'],
} satisfies Record<string, [string, string, string]>;
