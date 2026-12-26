/** The showroom: comparing, buying and switching cars. Words in braces are filled in by `fill`. */
export const SHOWROOM_TEXTS = {
  price: ['Narxi', 'Цена', 'Price'], consumption: ['Sarf', 'Расход', 'Fuel use'], perKm: ['l/km', 'л/км', 'l/km'], fullTank: ['1 bakda {km}', 'бак на {km}', '{km} a tank'],
  lackLevel: ['{n}-daraja kerak', 'Нужен уровень {n}', 'Needs level {n}'], lackMoney: ['Yana {sum} kerak', 'Не хватает {sum}', 'Short by {sum}'],
  buyCar: ['Sotib olish', 'Купить', 'Buy'], bought: ['{car} endi sizniki. Unga oʻtirdingiz.', '{car} теперь ваша. Вы уже за рулём.', '{car} is yours now. You are in it.'],
  inThisCar: ['Hozirgi mashinangiz', 'Вы в этой машине', 'Your current car'],
  priceIs: ['Narxi {sum}', 'Цена {sum}', 'Price {sum}'], canBuy: ['Avtosalonda sotib olishingiz mumkin', 'Можно купить в автосалоне', 'You can buy it in the showroom'], toShowroom: ['Avtosalonga', 'В автосалон', 'To the showroom'],
  measured: ['Raqamlar shikastsiz mashina va benzin uchun, sarf oʻrtacha haydashda. Pul va daraja qoidaga rioya qilib yurgan har kilometr uchun beriladi.', 'Данные для целой машины на бензине, расход при обычной езде. Деньги и уровень растут за каждый километр без нарушений.', 'Figures are for an undamaged car on petrol, fuel use for usual driving. Every clean kilometre brings money and a higher level.'],
  compareCars: ['Mashinalarni solishtirish', 'Сравнить машины', 'Compare cars'], affordable: ['Hozir olishingiz mumkin: {cars}', 'Можете купить сейчас: {cars}', 'You can buy now: {cars}'], wantedCar: ['Keyingi mashina: {car}', 'Следующая машина: {car}', 'Next car: {car}'], ownAll: ['Hamma mashinalar sizniki', 'Все машины ваши', 'You own every car'],
  wayToShowroom: ['Eng yaqin avtosalonga yoʻl: U', 'Путь к ближайшему автосалону: U', 'Way to the nearest showroom: U'],
  whereSold: ['Mashinalar avtosalonda sotiladi. U bosh menyuda ochiladi, shaharda esa yoʻlni U tugmasi koʻrsatadi.', 'Машины продаются в автосалоне. Он открывается в главном меню, а в городе путь покажет клавиша U.', 'Cars are sold in the showroom. Open it from the main menu, or press U in the city for the way there.'],
} satisfies Record<string, [string, string, string]>;
