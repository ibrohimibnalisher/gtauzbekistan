import type { VenueKind } from '../world/venues';

/** What can be bought inside. `energy` lets the player run longer, `coat` changes what the player wears. */
export interface Good { id: string; price: number; name: readonly [string, string, string]; energy?: number; coat?: number }
const FOOD: Good[] = [
  { id: 'osh', price: 35_000, name: ['Toʻy oshi', 'Плов', 'Plov'], energy: 1 }, { id: 'lavash', price: 32_000, name: ['Lavash', 'Лаваш', 'Lavash wrap'], energy: 0.8 }, { id: 'burger', price: 29_000, name: ['Burger', 'Бургер', 'Burger'], energy: 0.7 }, { id: 'shashlik', price: 18_000, name: ['Shashlik', 'Шашлык', 'Shashlik'], energy: 0.5 }, { id: 'choy', price: 5_000, name: ['Koʻk choy', 'Зелёный чай', 'Green tea'], energy: 0.2 },
], CAFE: Good[] = [
  { id: 'kapuchino', price: 25_000, name: ['Kapuchino', 'Капучино', 'Cappuccino'], energy: 0.6 }, { id: 'amerikano', price: 18_000, name: ['Amerikano', 'Американо', 'Americano'], energy: 0.5 }, { id: 'kruassan', price: 16_000, name: ['Kruassan', 'Круассан', 'Croissant'], energy: 0.4 }, { id: 'muzqaymoq', price: 12_000, name: ['Muzqaymoq', 'Мороженое', 'Ice cream'], energy: 0.3 },
], MARKET: Good[] = [
  { id: 'suv', price: 4_000, name: ['Suv, 0,5 l', 'Вода, 0,5 л', 'Water, 0.5 l'], energy: 0.2 }, { id: 'non', price: 5_000, name: ['Issiq non', 'Горячая лепёшка', 'Warm flatbread'], energy: 0.4 }, { id: 'somsa', price: 9_000, name: ['Somsa', 'Самса', 'Samsa'], energy: 0.5 }, { id: 'shokolad', price: 14_000, name: ['Shokolad', 'Шоколад', 'Chocolate'], energy: 0.4 }, { id: 'quvvat', price: 17_000, name: ['Quvvat ichimligi', 'Энергетик', 'Energy drink'], energy: 1 },
], PHARMACY: Good[] = [
  { id: 'vitamin', price: 28_000, name: ['Vitaminlar', 'Витамины', 'Vitamins'], energy: 0.8 }, { id: 'gematogen', price: 6_000, name: ['Gematogen', 'Гематоген', 'Hematogen bar'], energy: 0.3 },
], CLOTHES: Good[] = [
  { id: 'koylakKok', price: 180_000, name: ['Koʻk kurtka', 'Синяя куртка', 'Blue jacket'], coat: 0x24548f }, { id: 'koylakQizil', price: 180_000, name: ['Qizil kurtka', 'Красная куртка', 'Red jacket'], coat: 0xa8322a }, { id: 'koylakYashil', price: 210_000, name: ['Yashil kurtka', 'Зелёная куртка', 'Green jacket'], coat: 0x3d6b45 }, { id: 'koylakQora', price: 240_000, name: ['Qora palto', 'Чёрное пальто', 'Black coat'], coat: 0x1c1f24 }, { id: 'koylakOq', price: 160_000, name: ['Oq koʻylak', 'Белая рубашка', 'White shirt'], coat: 0xe9e6dd },
];
/** A place without goods can still be entered. */
export const GOODS: Partial<Record<VenueKind, readonly Good[]>> = { food: FOOD, cafe: CAFE, market: MARKET, pharmacy: PHARMACY, clothes: CLOTHES, mall: [...CAFE.slice(0, 2), ...CLOTHES.slice(0, 3)], hotel: CAFE.slice(0, 2), gym: MARKET.filter((g) => g.id === 'suv' || g.id === 'quvvat'), goods: MARKET.slice(0, 1) };
