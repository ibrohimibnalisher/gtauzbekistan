import type { Look } from '../person';
import type { Text } from './script';

export type CastId = 'jahongir' | 'zulfiya' | 'normat' | 'qodir' | 'nilufar' | 'hamida' | 'ergash' | 'shuhrat'
  | 'stranger' | 'sanobar' | 'kamola' | 'olim' | 'latif' | 'mavluda' | 'neighbour' | 'doniyor' | 'malika' | 'anvar' | 'behzod';
/** Everybody in the story. All of them are made up. */
export const CAST: Record<CastId, { name: Text; role: Text; look: Look }> = {
  jahongir: { name: ['Jahongir', 'Жахонгир', 'Jahongir'], role: ['Siz', 'Вы', 'You'], look: { body: 'hero', coat: 0x566446, legs: 0x2a3138, hair: 0x1c1512, head: 'hair', woman: false } },
  zulfiya: { name: ['Zulfiya kelinoyi', 'Зульфия', 'Zulfiya'], role: ['Amakingizning bevasi', 'Вдова вашего дяди', 'Your uncle’s widow'], look: { body: 'scarf', coat: 0x5a3f6e, legs: 0x2d2f3a, hair: 0x3a2417, head: 'scarf', woman: true } },
  normat: { name: ['Normat usta', 'Мастер Нормат', 'Master Normat'], role: ['Mashina ustasi', 'Автомеханик', 'Mechanic'], look: { body: 'vest', coat: 0x2f5f9a, legs: 0x274b78, hair: 0x5d5a55, head: 'hair', woman: false } },
  qodir: { name: ['Qodir Salimovich', 'Кадыр Салимович', 'Qodir Salimovich'], role: ['“Uchqur” taksi parki egasi', 'Хозяин таксопарка «Учкур»', 'Owner of the Uchqur taxi fleet'], look: { body: 'suit', coat: 0x1c1f24, legs: 0x1c1f24, hair: 0x2a2624, head: 'hair', woman: false } },
  nilufar: { name: ['Nilufar', 'Нилуфар', 'Nilufar'], role: ['Talaba', 'Студентка', 'Student'], look: { body: 'blazer', coat: 0xd1663a, legs: 0x2c3a55, hair: 0x2b1b12, head: 'long', woman: true } },
  hamida: { name: ['Hamida opa', 'Хамида-опа', 'Hamida opa'], role: ['Adabiyot oʻqituvchisi', 'Учитель литературы', 'Literature teacher'], look: { body: 'teacher', coat: 0x2f7a68, legs: 0x33302e, hair: 0x7a7671, head: 'long', woman: true } },
  ergash: { name: ['Ergash ota', 'Эргаш-ота', 'Ergash ota'], role: ['Nafaqadagi haydovchi', 'Водитель на пенсии', 'Retired driver'], look: { body: 'elder', coat: 0x6b5a3e, legs: 0x3a332a, hair: 0xd9d6cf, head: 'doppi', woman: false } },
  shuhrat: { name: ['Shuhrat', 'Шухрат', 'Shuhrat'], role: ['Haydovchi', 'Водитель', 'Driver'], look: { body: 'track', coat: 0xa8322a, legs: 0x20262b, hair: 0x1c1512, head: 'hair', woman: false } },
  stranger: { name: ['Notanish kishi', 'Незнакомец', 'The stranger'], role: ['Tungi buyurtmachi', 'Ночной заказчик', 'A customer at night'], look: { body: 'elder', coat: 0x4a4f57, legs: 0x23262b, hair: 0x6e6a66, head: 'hair', woman: false } },
  sanobar: { name: ['Sanobar opa', 'Санобар-опа', 'Sanobar opa'], role: ['Shifokor', 'Врач', 'Doctor'], look: { body: 'doctor', coat: 0xe6e9ea, legs: 0xe6e9ea, hair: 0x2b1b12, head: 'long', woman: true } },
  kamola: { name: ['Kamola', 'Камола', 'Kamola'], role: ['Skripkachi', 'Скрипачка', 'Violinist'], look: { body: 'blouse', coat: 0x7b2d4b, legs: 0x1f1c22, hair: 0x4a2c18, head: 'long', woman: true } },
  olim: { name: ['Olim aka', 'Олим-ака', 'Olim aka'], role: ['Novvoy', 'Пекарь', 'Baker'], look: { body: 'clerk', coat: 0xd8cfb8, legs: 0x5a5348, hair: 0x1c1512, head: 'doppi', woman: false } },
  latif: { name: ['Latif aka', 'Латиф-ака', 'Latif aka'], role: ['Arxiv xodimi', 'Сотрудник архива', 'Archivist'], look: { body: 'clerk', coat: 0x59664a, legs: 0x33352e, hair: 0x8d8984, head: 'hair', woman: false } },
  mavluda: { name: ['Mavluda Karimovna', 'Мавлуда Каримовна', 'Mavluda Karimovna'], role: ['Notarius', 'Нотариус', 'Notary'], look: { body: 'teacher', coat: 0x27364f, legs: 0x27364f, hair: 0x5a4636, head: 'long', woman: true } },
  neighbour: { name: ['Xosiyat xola', 'Хосият-хола', 'Xosiyat xola'], role: ['Anvarning eski qoʻshnisi', 'Бывшая соседка Анвара', 'Anvar’s old neighbour'], look: { body: 'scarf', coat: 0x8a5a2f, legs: 0x3a332a, hair: 0x9a958e, head: 'scarf', woman: true } },
  doniyor: { name: ['Doniyor', 'Дониёр', 'Doniyor'], role: ['Oʻninchi sinf oʻquvchisi', 'Десятиклассник', 'Tenth-year pupil'], look: { body: 'shirt', coat: 0x2f6fa8, legs: 0x1f2a3a, hair: 0x1c1512, head: 'hair', woman: false } },
  malika: { name: ['Malika', 'Малика', 'Malika'], role: ['Oʻninchi sinf oʻquvchisi', 'Десятиклассница', 'Tenth-year pupil'], look: { body: 'tee', coat: 0xd9a531, legs: 0x2a3550, hair: 0x2b1b12, head: 'long', woman: true } },
  anvar: { name: ['Anvar', 'Анвар', 'Anvar'], role: ['Amakingizning eski shogirdi', 'Ученик вашего дяди', 'Your uncle’s old apprentice'], look: { body: 'hoodie', coat: 0x4d6a3c, legs: 0x3a3f45, hair: 0x3b352f, head: 'hair', woman: false } },
  behzod: { name: ['Behzod', 'Бехзод', 'Behzod'], role: ['Denovdan kelgan yigit', 'Парень из Денау', 'A lad from Denov'], look: { body: 'sweater', coat: 0xb9782f, legs: 0x2a3138, hair: 0x1c1512, head: 'hair', woman: false } },
};
