/** The weather and where it comes from. */
export const WEATHER_TEXTS = {
  weather: ['Ob-havo', 'Погода', 'Weather'], realWeather: ['Haqiqiy', 'Реальная', 'Real'], clear: ['Ochiq', 'Ясно', 'Clear'], cloudy: ['Bulutli', 'Облачно', 'Cloudy'], rain: ['Yomgʻir', 'Дождь', 'Rain'], snow: ['Qor', 'Снег', 'Snow'], fog: ['Tuman', 'Туман', 'Fog'],
  weatherNow: ['Toshkentda hozir: {is}', 'Сейчас в Ташкенте: {is}', 'In Tashkent now: {is}'], weatherAsked: ['Toshkent ob-havosi soʻralmoqda', 'Узнаём погоду в Ташкенте', 'Asking for the weather in Tashkent'], weatherMissing: ['Toshkent ob-havosi olinmadi, hozircha havo ochiq', 'Погоду в Ташкенте узнать не удалось, пока ясно', 'The weather in Tashkent could not be had, so it is clear for now'],
  weatherGrip: ['Yoʻl sirpanchiq, masofani uzoqroq saqlang.', 'Дорога скользкая, держите дистанцию.', 'The road is slippery, keep your distance.'], weatherBy: ['Ob-havo maʼlumoti:', 'Данные о погоде:', 'Weather data by'],
} satisfies Record<string, [string, string, string]>;
