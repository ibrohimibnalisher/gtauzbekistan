import type { Episode } from '../script';
import { SPOTS as S } from './spots';

export const EPISODE_1: Episode = {
  title: ['Meros', 'Наследство', 'The inheritance'],
  about: ['Boysundan kelgan Jahongir amakisining eski taksisini va u bilan birga katta qarzini meros oladi.', 'Жахонгир приезжает из Байсуна и получает в наследство старое такси дяди, а с ним и большой долг.', 'Jahongir comes from Boysun and inherits his uncle’s old taxi, and a large debt with it.'],
  time: 'morning', start: S.station, afoot: 26,
  steps: [
    { do: 'talk', lines: [
      [null, 'Toshkent. Boysun poyezdi tongda yetib keldi.', 'Ташкент. Поезд из Байсуна пришёл на рассвете.', 'Tashkent. The train from Boysun got in at dawn.'],
      ['jahongir', 'Rustam amakim oʻttiz yil shu vokzalda yoʻlovchi kutgan. Endi meni bu yerda uning mashinasi kutyapti.', 'Дядя Рустам тридцать лет ждал пассажиров у этого вокзала. Теперь здесь меня ждёт его машина.', 'Uncle Rustam waited for passengers at this station for thirty years. Now his car is waiting here for me.'],
    ] },
    { do: 'walk', to: S.station, who: 'zulfiya', off: 0, task: ['Kelinoyingiz oldiga boring', 'Подойдите к Зульфие', 'Walk over to Zulfiya'] },
    { do: 'talk', with: 'zulfiya', lines: [
      ['zulfiya', 'Jahongir! Boʻying choʻzilib ketibdi. Yoʻlda qiynalmadingmi?', 'Жахонгир! Как ты вырос. Не устал с дороги?', 'Jahongir! Look how tall you are. Was the journey hard?'],
      ['jahongir', 'Yaxshi keldim, kelinoyi. Oʻzingiz qalaysiz?', 'Доехал хорошо. Вы-то сами как?', 'It was fine. How are you holding up?'],
      ['zulfiya', 'Uy jimjit boʻlib qoldi. Amaking har tong shu mashinani artib, keyin choy ichardi.', 'В доме стало тихо. Дядя каждое утро сперва протирал машину, а потом садился пить чай.', 'The house has gone quiet. Every morning your uncle wiped this car down first and only then had his tea.'],
      ['zulfiya', 'Mana kaliti. “Volida Jahongirniki boʻlsin, u mashinaning tilini biladi”, degan edi.', 'Вот ключи. Он говорил: «Волида пусть будет Жахонгиру, он понимает машины».', 'Here are the keys. He used to say, “The Volida goes to Jahongir. He understands cars.”'],
      ['jahongir', 'Qoʻlimdan kelgancha asrayman.', 'Буду беречь её как смогу.', 'I’ll look after her as best I can.'],
      ['zulfiya', 'Avval Normat ustaga olib bor. Mashina bir oydan beri qimirlamagan. Usta amakingning eski oʻrtogʻi.', 'Сначала съезди к мастеру Нормату. Машина месяц стояла. Он старый друг дяди.', 'Take her to Master Normat first. She hasn’t moved in a month. He’s an old friend of your uncle’s.'],
    ] },
    { do: 'drive', to: S.workshop, task: ['Volidani Normat ustaga olib boring', 'Отвезите Волиду мастеру Нормату', 'Take the Volida to Master Normat'], care: ['Mashina holati', 'Состояние машины', 'State of the car'] },
    { do: 'talk', with: 'normat', lines: [
      ['normat', 'Bu ovozni ming mashina ichidan taniyman. Rustamning Volidasi!', 'Этот звук я узнаю из тысячи. Волида Рустама!', 'I’d know that sound among a thousand. Rustam’s Volida!'],
      ['jahongir', 'Assalomu alaykum, usta. Men jiyani Jahongirman.', 'Ассалому алайкум, мастер. Я его племянник, Жахонгир.', 'Assalomu alaykum, master. I’m his nephew, Jahongir.'],
      ['normat', 'Motori sogʻlom, tormozini hozir toʻgʻrilab beraman. Lekin qoʻlqop qutisidan mana bu daftar chiqdi.', 'Мотор здоров, тормоза сейчас подтяну. А вот в бардачке нашлась эта тетрадь.', 'The engine is sound, and I’ll see to the brakes right now. But I found this notebook in the glovebox.'],
      ['jahongir', '“Qodir Salimovichga: 120 000 soʻm”. Amakim qarzdor boʻlganmi?', '«Кадыру Салимовичу: 120 000 сумов». Дядя был должен?', '“To Qodir Salimovich: 120,000 soʻm.” My uncle was in debt?'],
      ['normat', 'Nega olganini menga ham aytmagan. Qodir “Uchqur” taksi parkining egasi. Garovga shu mashina qoʻyilgan.', 'Зачем занял, он и мне не сказал. Кадыр держит таксопарк «Учкур». В залоге эта самая машина.', 'He never told me what it was for. Qodir owns the Uchqur taxi fleet, and this car is the security.'],
      ['normat', 'Muddat bugun tugaydi. Idorasi yopilguncha yetib bormasang, ertaga Volidani olib ketishadi. Tez boʻl!', 'Срок сегодня. Не успеешь до закрытия конторы, завтра Волиду заберут. Поспеши!', 'The deadline is today. If you don’t get there before his office closes, they’ll take the Volida tomorrow. Hurry!'],
    ] },
    { do: 'drive', to: S.uchqur, task: ['Yopilguncha “Uchqur” idorasiga yeting', 'Успейте в контору «Учкура» до закрытия', 'Reach the Uchqur office before it closes'], hurry: true },
    { do: 'talk', with: 'qodir', lines: [
      ['qodir', 'Rustamning jiyani? Kech qolding deb turgandim. Kalitni tashlab ketsang, qarz yopiladi.', 'Племянник Рустама? Я уж думал, опоздаешь. Оставь ключи, и долг закрыт.', 'Rustam’s nephew? I thought you’d be too late. Leave the keys, and the debt is settled.'],
      ['jahongir', 'Mashina sotilmaydi. Qarzni toʻlayman.', 'Машина не продаётся. Долг я выплачу.', 'The car is not for sale. I’ll pay the debt.'],
      ['qodir', 'Nima bilan? Choʻntagingda poyezd chiptasidan boshqa narsa yoʻq-ku.', 'Чем? У тебя в кармане один билет на поезд.', 'With what? All you have in your pocket is a train ticket.'],
      ['jahongir', 'Amakim shu mashina bilan oila boqqan. Men ham taksi haydayman.', 'Дядя кормил этой машиной семью. Я тоже буду таксовать.', 'My uncle fed a family with this car. I’ll drive a taxi too.'],
      ['qodir', 'Mayli. Birinchi ulush 30 000, ertaga kechgacha. Bir kun kechiksang, Volida meniki.', 'Ладно. Первый взнос 30 000, завтра до вечера. Опоздаешь на день, и Волида моя.', 'Fine. The first instalment is 30,000, by tomorrow evening. One day late, and the Volida is mine.'],
    ] },
    { do: 'drive', to: S.home, task: ['Amakingizning uyiga qayting', 'Возвращайтесь в дом дяди', 'Drive home to your uncle’s house'] },
    { do: 'talk', with: 'zulfiya', lines: [
      ['zulfiya', 'Keldingmi, bolam? Choy damladim. Yuzing nega oqarib ketdi?', 'Приехал, сынок? Я чай заварила. Что ж ты такой бледный?', 'You’re back, son? I’ve made tea. Why are you so pale?'],
      ['jahongir', 'Kelinoyi, amakimning qarzi haqida bilarmidingiz?', 'Вы знали о дядином долге?', 'Did you know about his debt?'],
      ['zulfiya', 'Bilmasdim… U faqat “bir odamga yordam berdim” degandi. Kimligini aytmadi.', 'Нет… Он только сказал: «Помог одному человеку». А кому, не сказал.', 'No… He only said, “I helped someone.” He never told me who.'],
      ['jahongir', 'Xavotir olmang. Ertadan boshlab bu mashina yana taksi boʻladi.', 'Не волнуйтесь. С завтрашнего дня эта машина снова такси.', 'Don’t worry. From tomorrow, this car is a taxi again.'],
    ] },
  ],
  reward: { money: 5000, xp: 50, car: 'gaz24' },
};
