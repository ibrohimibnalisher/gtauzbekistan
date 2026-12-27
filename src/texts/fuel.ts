/** Fuel, stations and the way to a place. Words in braces are filled in by `fill`. */
export const FUEL_TEXTS = {
  fuel: ['Yoqilgʻi', 'Топливо', 'Fuel'], station: ['Yoqilgʻi shoxobchasi', 'Заправка', 'Fuel station'], workshop: ['Ustaxona', 'Автосервис', 'Workshop'], showroom: ['Avtosalon', 'Автосалон', 'Showroom'],
  petrol: ['Benzin', 'Бензин', 'Petrol'], propane: ['Propan', 'Пропан', 'Propane'], methane: ['Metan', 'Метан', 'Methane'],
  litre: ['l', 'л', 'l'], cubic: ['m³', 'м³', 'm³'], km: ['km', 'км', 'km'],
  tank: ['Bak', 'Бак', 'Tank'], range: ['Yurish masofasi', 'Запас хода', 'Range'],
  inTank: ['Bakda: {kind}, {left}, yana {km}', 'В баке: {kind}, {left}, ещё на {km}', 'In the tank: {kind}, {left}, good for {km}'],
  fillUp: ['Toʻldirish', 'Полный бак', 'Fill up'], fillFor: ['{sum} ga quyish', 'Залить на {sum}', 'Buy for {sum}'], swapBack: ['Almashtirish', 'Сменить', 'Switch'], getBack: ['{sum} qaytadi', 'Вернём {sum}', '{sum} back'],
  tankFull: ['Bak toʻla', 'Бак полон', 'Tank is full'], partly: ['Jami {left}, {km}', 'Станет {left}, {km}', 'Up to {left}, {km}'],
  swapMeaning: ['Yoqilgʻi turi almashsa, bakdagi eskisining puli hisobga olinadi.', 'При смене топлива остаток в баке засчитывается в цену.', 'When you switch fuel, what is left in the tank counts towards the price.'],
  noMoney: ['Pulingiz qolmagan. Boʻsh bakda ham sekin yurish mumkin: qoidaga rioya qilib 1 km yursangiz, {sum} olasiz.', 'Денег нет. С пустым баком можно ехать медленно: за 1 км без нарушений дадут {sum}.', 'You have no money. The car still crawls on an empty tank: 1 km of clean driving pays {sum}.'],
  stopAtStation: ['Shoxobcha yonida toʻliq toʻxtang', 'Остановитесь у заправки', 'Come to a full stop at the station'],
  lowFuel: ['Yoqilgʻi tugayapti', 'Топливо заканчивается', 'Fuel is running low'], lowFuelMore: ['Yana {km} yurasiz. Eng yaqin shoxobchaga yoʻl: G', 'Хватит на {km}. Путь к ближайшей заправке: G', 'Good for {km} more. Way to the nearest station: G'],
  emptyMore: ['Mashina sekin yuradi, lekin toʻxtab qolmaydi. Eng yaqin shoxobchaga yoʻl: G', 'Машина едет медленно, но не встанет. Путь к ближайшей заправке: G', 'The car is slow now but will not stop. Way to the nearest station: G'],
  nearestStation: ['Eng yaqin shoxobcha', 'Ближайшая заправка', 'Nearest fuel station'], nearestWorkshop: ['Eng yaqin ustaxona', 'Ближайший автосервис', 'Nearest workshop'], nearestShowroom: ['Eng yaqin avtosalon', 'Ближайший автосалон', 'Nearest showroom'],
} satisfies Record<string, [string, string, string]>;
