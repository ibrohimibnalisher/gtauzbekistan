import { CAREER_TEXTS } from './texts/career';
import { CREDIT_TEXTS } from './texts/credits';
import { EXAM_TEXTS } from './texts/exam';
import { FINE_TEXTS } from './texts/fines';
import { FRIENDS_TEXTS } from './texts/friends';
import { FUEL_TEXTS } from './texts/fuel';
import { INCOME_TEXTS } from './texts/income';
import { PAINT_TEXTS } from './texts/paint';
import { PATROL_TEXTS } from './texts/patrol';
import { RACE_TEXTS } from './texts/race';
import { REPAIR_TEXTS } from './texts/repair';
import { SHOWROOM_TEXTS } from './texts/showroom';
import { STORY_TEXTS } from './texts/story';
import { TAXI_TEXTS } from './texts/taxi';
import { TOUCH_TEXTS } from './texts/touch';
import { RENT_TEXTS } from './texts/rent';
import { WALK_TEXTS } from './texts/walk';
import { WEATHER_TEXTS } from './texts/weather';

export type Lang = 'uz' | 'ru' | 'en';
/** Texts of the shell. Each feature keeps its own in src/texts/ and joins here. */
export const T = {
  ...CAREER_TEXTS, ...CREDIT_TEXTS, ...EXAM_TEXTS, ...FINE_TEXTS, ...FRIENDS_TEXTS, ...FUEL_TEXTS, ...INCOME_TEXTS, ...PAINT_TEXTS, ...PATROL_TEXTS, ...RACE_TEXTS, ...REPAIR_TEXTS, ...SHOWROOM_TEXTS, ...STORY_TEXTS, ...TAXI_TEXTS, ...TOUCH_TEXTS, ...RENT_TEXTS, ...WALK_TEXTS, ...WEATHER_TEXTS,
  tagline: ['Butun Toshkent boʻylab haydang, taksida ishlang yoki piyoda yuring', 'Катайтесь по всему Ташкенту, работайте в такси или гуляйте пешком', 'Drive all over Tashkent, work as a taxi or go on foot'],
  start: ['Haydash', 'Поехали', 'Drive'], resume: ['Davom etish', 'Продолжить', 'Resume'], menu: ['Bosh menyu', 'Главное меню', 'Main menu'], pause: ['Pauza', 'Пауза', 'Paused'],
  car: ['Mashina', 'Машина', 'Car'], color: ['Rang', 'Цвет', 'Paint'], from: ['Qayerdan', 'Откуда', 'Start at'], time: ['Vaqt', 'Время', 'Time of day'], traffic: ['Tirbandlik', 'Движение', 'Traffic'],
  now: ['Hozir', 'Сейчас', 'Now'], morning: ['Tong', 'Утро', 'Morning'], day: ['Kunduz', 'День', 'Day'], evening: ['Shom', 'Закат', 'Sunset'], night: ['Tun', 'Ночь', 'Night'],
  none: ['Yoʻq', 'Нет', 'None'], light: ['Kam', 'Мало', 'Light'], normal: ['Oʻrtacha', 'Средне', 'Normal'], heavy: ['Koʻp', 'Много', 'Heavy'],
  quality: ['Grafika', 'Графика', 'Graphics'], eco: ['Yengil', 'Эконом', 'Economy'], auto: ['Avto', 'Авто', 'Auto'], ultra: ['Yuqori', 'Ультра', 'Ultra'], sound: ['Ovoz', 'Звук', 'Sound'], on: ['Yoniq', 'Вкл', 'On'], off: ['Oʻchiq', 'Выкл', 'Off'],
  power: ['Quvvat', 'Мощность', 'Power'], accel: ['0–100 km/soat', '0–100 км/ч', '0–100 km/h'], top: ['Eng yuqori tezlik', 'Макс. скорость', 'Top speed'], hp: ['o.k.', 'л.с.', 'hp'], sec: ['s', 'с', 's'], kmh: ['km/soat', 'км/ч', 'km/h'],
  map: ['Xarita', 'Карта', 'Map'], where: ['Qayerga boramiz?', 'Куда едем?', 'Where to?'], search: ['Joy yoki koʻcha nomi', 'Место или улица', 'Place or street'], setRoute: ['Yoʻl koʻrsat', 'Проложить путь', 'Set route'], clearRoute: ['Yoʻlni oʻchir', 'Убрать путь', 'Clear route'], goHere: ['Shu yerdan boshla', 'Начать отсюда', 'Start from here'], pick: ['Xaritadan nuqta tanlang yoki roʻyxatdan joy toping.', 'Выберите точку на карте или место из списка.', 'Pick a point on the map or a place from the list.'], point: ['Tanlangan nuqta', 'Выбранная точка', 'Selected point'], noRoute: ['Bu nuqtaga yoʻl topilmadi. Koʻchaga yaqinroq joy tanlang.', 'Путь не найден. Выберите точку ближе к дороге.', 'No way there. Pick a point closer to a street.'], nothing: ['Hech narsa topilmadi', 'Ничего не найдено', 'Nothing found'],
  left: ['chapga', 'налево', 'left'], right: ['oʻngga', 'направо', 'right'], straight: ['toʻgʻriga', 'прямо', 'straight on'], uturn: ['ortga qayting', 'развернитесь', 'turn round'], arrived: ['Yetib keldingiz', 'Вы приехали', 'You have arrived'], rerouted: ['Yoʻl qayta hisoblandi', 'Путь перестроен', 'Route updated'],
  toGo: ['Manzilgacha', 'До места', 'To go'],
  back: ['Yoʻlga qaytdingiz', 'Вы снова на дороге', 'Back on the road'], cruise: ['Kruiz', 'Круиз', 'Cruise'], loading: ['Shahar qurilmoqda', 'Строим город', 'Building the city'], keys: ['Tugmalar', 'Управление', 'Controls'], failed: ['Oʻyin ochilmadi. Brauzerda 3D (WebGL 2) yoqilganini tekshiring va sahifani yangilang.', 'Игра не запустилась. Проверьте, включён ли в браузере 3D (WebGL 2), и обновите страницу.', 'The game could not start. Check that 3D (WebGL 2) is on in your browser and reload.'],
  kDrive: ['Haydash', 'Езда', 'Drive'], kHand: ['Qoʻl tormozi', 'Ручник', 'Handbrake'], kNitro: ['Nitro', 'Нитро', 'Nitro'], kCam: ['Kamera', 'Камера', 'Camera'], kCabin: ['Kabina', 'Салон', 'Cabin'], kBack: ['Orqaga qarash', 'Взгляд назад', 'Look back'], kSignals: ['Burilish chiroqlari', 'Поворотники', 'Indicators'], kHazard: ['Avariya chirogʻi', 'Аварийка', 'Hazards'], kLights: ['Faralar', 'Фары', 'Lights'], kHigh: ['Uzoq fara', 'Дальний свет', 'High beam'], kHorn: ['Signal', 'Гудок', 'Horn'], kReset: ['Yoʻlga qaytish', 'Вернуться на дорогу', 'Back to the road'], kCruise: ['Kruiz', 'Круиз', 'Cruise'], kPause: ['Pauza', 'Пауза', 'Pause'],
} satisfies Record<string, [string, string, string]>;
export type Key = keyof typeof T;
export const LANGS: Lang[] = ['uz', 'ru', 'en'];
let lang: Lang = 'uz';
export const setLang = (l: Lang) => { lang = l; document.documentElement.lang = l; };
export const getLang = () => lang;
export const li = () => LANGS.indexOf(lang);
export const t = (k: Key) => T[k][li()];
/** A word on a sign that stands in the city. Tashkent's signs are in Uzbek, so they stay so whatever language the player reads. */
export const sign = (k: Key) => T[k][LANGS.indexOf('uz')].toUpperCase();
export const meters = (m: number) => { const km = ['km', 'км', 'km'][li()], u = ['m', 'м', 'm'][li()]; return m >= 1000 ? `${(m / 1000).toFixed(1)} ${km}` : `${Math.max(0, Math.round(m / 10) * 10)} ${u}`; };
/** A text with its {words} filled in. */
export const fill = (k: Key, words: Record<string, string | number>) => t(k).replace(/\{(\w+)\}/g, (_, w) => String(words[w]));
const DAYS = { uz: { other: 'oʻyin kuni' }, ru: { one: 'день', few: 'дня', other: 'дней' }, en: { one: 'day', other: 'days' } } as Record<Lang, Partial<Record<Intl.LDMLPluralRule, string>>>;
/** A whole number of days, in the form the language asks for. */
export const days = (n: number) => `${n} ${DAYS[lang][new Intl.PluralRules(lang).select(n)] ?? DAYS[lang].other}`;
/** An amount of money, digits grouped by thousands. */
export const sum = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0')}\u00a0${t('sum')}`;
