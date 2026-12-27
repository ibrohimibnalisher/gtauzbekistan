/** Damage, workshops and repair. */
export const REPAIR_TEXTS = {
  condition: ['Holati', 'Состояние', 'Condition'], grip: ['Yoʻlni tutishi', 'Сцепление', 'Grip'],
  carIntact: ['Mashina butun', 'Машина цела', 'The car is fine'], carDamaged: ['Shikast yetgan joyi: {where}', 'Повреждено: {where}', 'Damaged: {where}'],
  sideFront: ['old', 'перед', 'front'], sideRear: ['orqa', 'зад', 'rear'], sideLeft: ['chap yon', 'левый бок', 'left side'], sideRight: ['oʻng yon', 'правый бок', 'right side'],
  repairAll: ['Toʻliq taʼmirlash', 'Полный ремонт', 'Repair fully'], repairFor: ['{sum} ga taʼmirlash', 'Ремонт на {sum}', 'Repair for {sum}'], repairedTo: ['Holati {n}% boʻladi', 'Состояние станет {n}%', 'Condition will be {n}%'],
  repairMeaning: ['Shikast quvvatni kamaytiradi, tormoz yoʻlini uzaytiradi. Toʻliq taʼmirdan keyin mashina avvalgidek yuradi.', 'Повреждения отнимают мощность и удлиняют тормозной путь. После полного ремонта машина едет как прежде.', 'Damage takes power away and makes braking longer. After a full repair the car drives as before.'],
  repairFullCost: ['Toʻliq taʼmir: {sum}', 'Полный ремонт: {sum}', 'Full repair: {sum}'],
  noMoneyRepair: ['Pulingiz qolmagan. Mashina shu holida ham yuradi: qoidaga rioya qilib 1 km yursangiz, {sum} olasiz.', 'Денег нет. Машина поедет и так: за 1 км без нарушений дадут {sum}.', 'You have no money. The car still drives as it is: 1 km of clean driving pays {sum}.'],
  stopAtWorkshop: ['Ustaxona yonida toʻliq toʻxtang', 'Остановитесь у автосервиса', 'Come to a full stop at the workshop'],
  badlyDamaged: ['Mashina qattiq shikastlandi', 'Машина сильно повреждена', 'The car is badly damaged'], badlyDamagedMore: ['Quvvati kamaydi, tormozi yomonlashdi. Eng yaqin ustaxonaga yoʻl: T', 'Мощность упала, тормозит хуже. Путь к ближайшему автосервису: T', 'It has less power and brakes worse. Way to the nearest workshop: T'],
} satisfies Record<string, [string, string, string]>;
