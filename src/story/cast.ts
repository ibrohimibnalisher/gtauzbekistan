import type { Look } from '../person';
import type { Text } from './script';

export type CastId = 'jahongir' | 'zulfiya' | 'normat' | 'qodir' | 'nilufar' | 'hamida' | 'ergash' | 'shuhrat';
/** Everybody in the story. All of them are made up. */
export const CAST: Record<CastId, { name: Text; role: Text; look: Look }> = {
  jahongir: { name: ['Jahongir', 'Жахонгир', 'Jahongir'], role: ['Siz', 'Вы', 'You'], look: { coat: 0x3f5d6b, legs: 0x2a3138, hair: 0x1c1512, head: 'hair', woman: false } },
  zulfiya: { name: ['Zulfiya kelinoyi', 'Зульфия', 'Zulfiya'], role: ['Amakingizning bevasi', 'Вдова вашего дяди', 'Your uncle’s widow'], look: { coat: 0x5a3f6e, legs: 0x2d2f3a, hair: 0x3a2417, head: 'scarf', woman: true } },
  normat: { name: ['Normat usta', 'Мастер Нормат', 'Master Normat'], role: ['Mashina ustasi', 'Автомеханик', 'Mechanic'], look: { coat: 0x2f5f9a, legs: 0x274b78, hair: 0x5d5a55, head: 'hair', woman: false } },
  qodir: { name: ['Qodir Salimovich', 'Кадыр Салимович', 'Qodir Salimovich'], role: ['“Uchqur” taksi parki egasi', 'Хозяин таксопарка «Учкур»', 'Owner of the Uchqur taxi fleet'], look: { coat: 0x1c1f24, legs: 0x1c1f24, hair: 0x2a2624, head: 'hair', woman: false } },
  nilufar: { name: ['Nilufar', 'Нилуфар', 'Nilufar'], role: ['Talaba', 'Студентка', 'Student'], look: { coat: 0xd1663a, legs: 0x2c3a55, hair: 0x2b1b12, head: 'long', woman: true } },
  hamida: { name: ['Hamida opa', 'Хамида-опа', 'Hamida opa'], role: ['Adabiyot oʻqituvchisi', 'Учитель литературы', 'Literature teacher'], look: { coat: 0x2f7a68, legs: 0x33302e, hair: 0x7a7671, head: 'long', woman: true } },
  ergash: { name: ['Ergash ota', 'Эргаш-ота', 'Ergash ota'], role: ['Nafaqadagi haydovchi', 'Водитель на пенсии', 'Retired driver'], look: { coat: 0x6b5a3e, legs: 0x3a332a, hair: 0xd9d6cf, head: 'doppi', woman: false } },
  shuhrat: { name: ['Shuhrat', 'Шухрат', 'Shuhrat'], role: ['“Uchqur” haydovchisi', 'Водитель «Учкура»', 'Uchqur driver'], look: { coat: 0xa8322a, legs: 0x20262b, hair: 0x1c1512, head: 'hair', woman: false } },
};
