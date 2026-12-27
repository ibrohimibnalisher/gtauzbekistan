import type { Episode } from '../script';
import { SPOTS as S } from './spots';

/** The mood in which a customer comes back. */
const HAPPY = 70;
export const EPISODE_5: Episode = {
  title: ['Boʻsh koʻchalar', 'Пустые улицы', 'Empty streets'],
  about: ['Qodir narxni ikki baravar tushirdi va mijozlar unga ketdi. Amakingizning daftarida esa besh doimiy yoʻlovchining ismi bor.', 'Кадыр вдвое сбросил цены, и клиенты ушли к нему. Но в тетради дяди записаны пять постоянных пассажиров.', 'Qodir has halved his prices, and the customers have gone to him. But your uncle’s notebook holds the names of five regulars.'],
  time: 'morning', start: S.home,
  steps: [
    { do: 'talk', lines: [
      ['nilufar', 'Uch kundan beri bitta ham buyurtma yoʻq. “Uchqur” narxni ikki baravar tushiribdi.', 'Третий день ни одного заказа. «Учкур» вдвое сбросил цены.', 'Three days without a single order. Uchqur has halved its prices.'],
      ['shuhrat', 'Bu narxga benzin ham chiqmaydi. Qodir zararga ishlayapti, bizni boʻgʻish uchun.', 'По такой цене и бензин не окупить. Кадыр работает в убыток, чтобы нас задушить.', 'That doesn’t even cover the petrol. Qodir is running at a loss just to choke us.'],
      ['zulfiya', 'Bolam, amakingning daftarini topdim. Qarz daftari emas, boshqasi. Besh kishining ismi yozilgan: “Bularni oʻzim olib boraman”.', 'Сынок, я нашла дядину тетрадь. Не долговую, другую. Там пять имён: «Этих вожу сам».', 'Son, I’ve found your uncle’s notebook. Not the debts, another one. Five names: “These I drive myself.”'],
      ['jahongir', 'Narxda yutolmaymiz. Lekin amakim narx bilan yutmagan ekan-ku. Birma-bir oʻzim boraman.', 'Ценой нам не взять. Но ведь и дядя брал не ценой. Объеду их сам, одного за другим.', 'We can’t beat him on price. But price isn’t how my uncle won them. I’ll go to them myself, one by one.'],
      ['zulfiya', 'Daftarning ostiga yozib qoʻygan: “Yaxshi kayfiyat bilan tushgan odam qaytib keladi”.', 'Внизу он приписал: «Кто вышел в хорошем настроении, тот вернётся».', 'At the bottom he wrote: “Whoever gets out in a good mood comes back.”'],
    ] },
    { do: 'ride', who: 'sanobar', from: S.kosmonavtlar, to: S.clinic, wish: 'smooth', fare: 4000, least: HAPPY, chat: [
      ['sanobar', 'Shifoxonaga. Tungi navbatchilikdan keyin yana chaqirishdi. Koʻzimni yumib olsam maylimi?', 'В больницу. После ночного дежурства снова вызвали. Можно я глаза прикрою?', 'The hospital. They’ve called me back after a night shift. Do you mind if I close my eyes?'],
      ['jahongir', 'Bemalol, opa. Uygʻonmaysiz ham.', 'Конечно. Даже не проснётесь.', 'Please do. You won’t even wake up.'],
      ['sanobar', 'Rustam aka ham shunday derdi. Navbatchilikdan har safar uning mashinasida uxlab qaytardim.', 'Рустам-ака так же говорил. Я всегда засыпала в его машине после дежурства.', 'Rustam aka used to say that. I always fell asleep in his car after a shift.'],
    ] },
    { do: 'talk', with: 'sanobar', lines: [
      ['sanobar', 'Ie, yetib keldikmi? Rostdan ham uxlab qolibman. “Uchqur”da har burilishda boshim oynaga urilardi.', 'Ой, приехали? И правда уснула. В «Учкуре» я на каждом повороте билась головой о стекло.', 'Oh, are we here? I really did fall asleep. With Uchqur, I hit my head on the window at every turn.'],
      ['jahongir', 'Istasangiz, har navbatchilikdan keyin kelaman.', 'Хотите, буду забирать вас после каждого дежурства.', 'I could pick you up after every shift, if you like.'],
      ['sanobar', 'Yozib qoʻying: seshanba va juma, soat yettida.', 'Записывайте: вторник и пятница, в семь.', 'Write it down: Tuesdays and Fridays, seven o’clock.'],
    ] },
    { do: 'books', till: 4000 },
    { do: 'ride', who: 'kamola', from: S.drama, to: S.turkiston, wish: 'hurry', fare: 5000, least: HAPPY, chat: [
      ['kamola', 'Turkiston saroyiga! Repetitsiya boshlanyapti, dirijyor esa kechikkanni sahnaga chiqarmaydi.', 'Во дворец «Туркистон»! Репетиция начинается, а дирижёр опоздавших на сцену не пускает.', 'Turkiston Palace! Rehearsal is starting, and the conductor won’t let latecomers on stage.'],
      ['kamola', 'Birinchi konsertimga Rustam aka olib borgan. Yigʻlab oʻtirgandim, yoʻl boʻyi latifa aytgan.', 'На первый концерт меня вёз Рустам-ака. Я ревела, а он всю дорогу рассказывал анекдоты.', 'Rustam aka drove me to my first concert. I was in tears, and he told jokes all the way.'],
      ['jahongir', 'Latifa bilmayman, lekin yoʻlni bilaman.', 'Анекдотов не знаю, зато знаю дорогу.', 'I don’t know any jokes, but I do know the way.'],
      ['kamola', 'Hozir shunisi kerakroq!', 'Сейчас это важнее!', 'That’s what I need right now!'],
    ] },
    { do: 'talk', with: 'kamola', lines: [
      ['kamola', 'Hali ikki daqiqa bor! Skripkam ham sozini yoʻqotmabdi. Orkestrimizda qirq kishi bor, hammasi taksi kutadi.', 'Ещё две минуты в запасе! И скрипка не расстроилась. У нас в оркестре сорок человек, и всем нужно такси.', 'Two minutes to spare! And my violin is still in tune. There are forty of us in the orchestra, all waiting for taxis.'],
      ['jahongir', 'Hozircha ikkita mashinamiz bor. Lekin navbat bilan ulguramiz.', 'Пока у нас две машины. Но по очереди успеем.', 'We only have two cars for now. But we’ll manage in turns.'],
    ] },
    { do: 'books', till: 5000 },
    { do: 'talk', lines: [
      ['qodir', 'Eshitdim, uyma-uy yuribsan ekan. Rustam ham shunday qilardi. Bitta mashinadan nariga oʻtolmadi.', 'Слышал, ты по домам ездишь. Рустам тоже так делал. Дальше одной машины не ушёл.', 'I hear you’re going door to door. Rustam did that too. He never got past one car.'],
      ['jahongir', 'Uning mijozlari hali ham ismini eslashadi. Siznikilar-chi?', 'Его клиенты до сих пор помнят его имя. А ваши?', 'His customers still remember his name. Do yours?'],
      ['qodir', 'Meniki narxni eslaydi. Oy oxiri yaqin, bola. 60 000. Unutma.', 'Мои помнят цену. Конец месяца близко, парень. 60 000. Не забудь.', 'Mine remember the price. The end of the month is close, boy. 60,000. Don’t forget.'],
    ] },
    { do: 'ride', who: 'hamida', from: S.turkiston, to: S.bazaar, wish: 'smooth', fare: 6000, least: HAPPY, chat: [
      ['hamida', 'Jahongir! Bozorga. Oʻquvchilarimning rasmini koʻrgazmadan oldim, ramkasi bor, oynasi ham.', 'Жахонгир! На базар. Забрала с выставки рисунок моих учеников, в раме, со стеклом.', 'Jahongir! To the bazaar. I’ve just collected my pupils’ painting from the exhibition. It’s framed, with glass.'],
      ['jahongir', 'Tuxum, oyna… Siz bilan imtihon topshiryapman, opa.', 'Яйца, стекло… С вами каждый раз экзамен.', 'Eggs, glass… Every ride with you is an exam.'],
      ['hamida', 'Oʻqituvchi boʻlgandan keyin shunaqa. Shanba kuni mashina topib berasanmi? Teatr esingda-ku?', 'На то я и учитель. А в субботу машины найдёшь? Про театр помнишь?', 'I’m a teacher, what do you expect? Will you find me cars for Saturday? You remember the theatre?'],
      ['jahongir', 'Esimda, opa. Albatta topaman.', 'Помню. Обязательно найду.', 'I remember. I’ll find some, I promise.'],
    ] },
    { do: 'talk', with: 'hamida', lines: [
      ['hamida', 'Ramka butun, kayfiyat ham. Baho: besh.', 'Рама цела, настроение тоже. Оценка: пять.', 'The frame is in one piece, and so is my mood. Top marks.'],
    ] },
    { do: 'books', till: 6000 },
    { do: 'ride', who: 'olim', from: S.bakery, to: S.hotel, wish: 'hurry', fare: 6000, least: HAPPY, chat: [
      ['olim', 'Mehmonxonaga oltmishta issiq non! Sovisa, qaytarib yuborishadi. Hidini sezyapsizmi?', 'В гостиницу, шестьдесят горячих лепёшек! Остынут, вернут назад. Чувствуете запах?', 'Sixty hot loaves for the hotel! If they go cold, they’ll send them back. Can you smell them?'],
      ['jahongir', 'Sezyapman. Nonushta qilmaganman.', 'Чувствую. А я не завтракал.', 'I can. And I haven’t had breakfast.'],
      ['olim', 'Rustam aka uchun har kuni bittasini alohida yopardim. Mana, oling. Rulni qoʻyib yubormang faqat!', 'Для Рустама-ака я каждый день пёк одну отдельно. Вот, держите. Только руль не бросайте!', 'I used to bake one just for Rustam aka every day. Here, take it. Only don’t let go of the wheel!'],
    ] },
    { do: 'talk', with: 'olim', lines: [
      ['olim', 'Issiqligicha yetdi! Har kuni ertalab oltida kelsangiz, bitta non sizdan emas, mendan.', 'Доехали горячими! Приезжайте каждое утро в шесть, и одна лепёшка всегда за мой счёт.', 'Still hot! Come every morning at six, and there’ll always be a loaf on the house.'],
    ] },
    { do: 'books', till: 6000 },
    { do: 'ride', who: 'ergash', from: S.chimes, to: S.mingorik, wish: 'lawful', fare: 6000, least: HAPPY, chat: [
      ['ergash', 'Daftarda beshinchi ism meniki ekan-da? Rustam meni ham yozib qoʻygan ekan…', 'Так пятое имя в тетради моё? Рустам и меня записал…', 'So the fifth name in the notebook is mine? Rustam wrote me down too…'],
      ['ergash', 'Bilasanmi, Qodir ham bir vaqtlar shunaqa daftar tutgan. Keyin uni kompyuterga almashtirdi. Ismlar oʻrniga raqamlar.', 'Знаешь, Кадыр тоже когда-то вёл такую тетрадь. Потом сменил её на компьютер. Вместо имён номера.', 'You know, Qodir kept a notebook like that once. Then he swapped it for a computer. Numbers instead of names.'],
      ['jahongir', 'Rustam amakim bilan Qodir birga ishlaganmi?', 'Дядя Рустам и Кадыр работали вместе?', 'Did my uncle and Qodir work together?'],
      ['ergash', 'Uchtasi: Rustam, Qodir va yana bir yigit. Ismi… qarilik qursin, esimdan chiqibdi.', 'Втроём: Рустам, Кадыр и ещё один парень. Звали его… Старость не радость, забыл.', 'There were three of them: Rustam, Qodir and another lad. His name was… Old age, eh? It’s gone.'],
    ] },
    { do: 'talk', with: 'ergash', lines: [
      ['ergash', 'Bitta ham qoida buzmading. Uyda oʻtirib zerikdim, oʻgʻlim. Eski Oltinchim ham garajda. Haydovchi kerak boʻlsa, ayt.', 'Ни одного нарушения. Скучно мне дома, сынок. И моя старая Олтинчи в гараже стоит. Нужен будет водитель, скажи.', 'You didn’t break a single rule. I’m bored at home, son. And my old Oltinchi is sitting in the garage. If you need a driver, say so.'],
    ] },
    { do: 'books', till: 6000 },
    { do: 'talk', lines: [
      ['nilufar', 'Telefon tinmayapti! Orkestr, shifoxona, mehmonxona… Hammasi “Rustam akaning mashinasi”ni soʻrayapti!', 'Телефон не умолкает! Оркестр, больница, гостиница… Все просят «машину Рустама-ака»!', 'The phone won’t stop ringing! The orchestra, the hospital, the hotel… They all want “Rustam aka’s car”!'],
      ['jahongir', 'Besh kishi. Shu yetarli ekan.', 'Пять человек. Этого хватило.', 'Five people. That was all it took.'],
      ['nilufar', 'Yana bir gap. Daftarda amakingizni topdim. Lekin u qarzdorlar ustunida emas, “kafil” ustunida turibdi.', 'И ещё. Я нашла в книге вашего дядю. Только он не в графе должников, а в графе «поручитель».', 'One more thing. I found your uncle in the ledger. But he isn’t listed as a debtor. He’s in the column for guarantors.'],
    ] },
  ],
  reward: { money: 30_000, xp: 200 },
};
