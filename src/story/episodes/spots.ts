import type { Spot } from '../script';

/** Places of the story, in metres from the middle of Amir Temur square. The real ones are where they are in life. */
export const SPOTS = {
  station: { x: 636, z: 2229, name: ['Toshkent vokzali', 'Ташкентский вокзал', 'Tashkent railway station'] },
  workshop: { x: 1049, z: 1069, name: ['Normat ustaning ustaxonasi', 'Мастерская Нормата', 'Normat’s workshop'] },
  uchqur: { x: -389, z: 1725, name: ['“Uchqur” idorasi', 'Контора «Учкура»', 'The Uchqur office'] },
  home: { x: -1560, z: 740, name: ['Amakingizning uyi', 'Дом дяди', 'Your uncle’s house'] },
  gogol: { x: 588, z: -549, name: ['Gogol xiyoboni', 'Аллея Гоголя', 'Gogol Alley'] },
  bazaar: { x: 417, z: -859, name: ['Oloy bozori', 'Алайский базар', 'Alay Bazaar'] },
  library: { x: -433, z: -668, name: ['Milliy kutubxona', 'Национальная библиотека', 'National Library'] },
  metro: { x: -722, z: -427, name: ['Mustaqillik maydoni metrosi', 'Метро «Мустакиллик майдони»', 'Mustaqillik Maydoni metro'] },
  university: { x: -175, z: 2, name: ['Yuridik universitet', 'Юридический университет', 'University of Law'] },
  theatre: { x: -683, z: 209, name: ['Navoiy teatri', 'Театр Навои', 'Navoi Theatre'] },
  museum: { x: -147, z: 923, name: ['Davlat sanʼat muzeyi', 'Музей искусств', 'State Museum of Arts'] },
  yard: { x: -706, z: -491, name: ['Ergash otaning hovlisi', 'Двор Эргаша-ота', 'Ergash ota’s yard'] },
} satisfies Record<string, Spot>;
