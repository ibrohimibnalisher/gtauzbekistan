import type { Episode } from '../script';
import { SPOTS as S } from './spots';

export const EPISODE_3: Episode = {
  title: ['Ikkinchi mashina', 'Вторая машина', 'The second car'],
  about: ['Bitta mashina bilan qarzdan chiqish qiyin. Ergash otaning hovlisida chirib yotgan Damdor “Rustam taksi” parkining boshlanishi boʻladi.', 'С одной машиной из долгов не выбраться. Дамдор, ржавеющий во дворе Эргаша-ота, станет началом парка «Рустам такси».', 'One car is not enough to climb out of debt. The Damdor rusting in Ergash ota’s yard becomes the beginning of the Rustam Taxi fleet.'],
  time: 'morning', start: S.home,
  steps: [
    { do: 'books', till: 44_000, debt: -30_000 },
    { do: 'talk', lines: [
      [null, 'Uch hafta oʻtdi. Ikkinchi ulush ham toʻlandi. Qarz: 60 000 soʻm. Kassada: 45 000 soʻm.', 'Прошло три недели. Второй взнос тоже выплачен. Долг: 60 000 сумов. В кассе: 45 000 сумов.', 'Three weeks went by. The second instalment is paid as well. Debt: 60,000 soʻm. In the till: 45,000 soʻm.'],
      ['ergash', 'Allo, oʻgʻlim! Telefonimni qaytargan Jahongirmisan? Anavi Damdor hali ham turibdi. Kelib koʻr.', 'Алло, сынок! Это Жахонгир, который телефон вернул? Дамдор всё ещё стоит. Приезжай, посмотри.', 'Hello, son! Is that Jahongir, who brought my phone back? That Damdor is still here. Come and have a look.'],
      ['jahongir', 'Hozir boraman, ota!', 'Сейчас приеду!', 'I’m on my way!'],
    ] },
    { do: 'drive', to: S.yard, task: ['Ergash otaning hovlisiga boring', 'Поезжайте во двор Эргаша-ота', 'Drive to Ergash ota’s yard'] },
    { do: 'talk', with: 'ergash', lines: [
      ['ergash', 'Mana u. Bozorda 75 000 turadi, senga 40 000 ga beraman. Telefon uchun emas, halolliging uchun.', 'Вот он. На рынке стоит 75 000, тебе отдам за 40 000. Не за телефон, а за честность.', 'There it is. It’s worth 75,000 at the market. For you, 40,000. Not for the phone, but for your honesty.'],
      ['jahongir', 'Rahmat, ota. Lekin old oynasi yoʻq-ku?', 'Спасибо. Только у него лобового стекла нет?', 'Thank you. But it has no windscreen, does it?'],
      ['ergash', 'Bolalar toʻp bilan sindirgan. Normat Oloy bozorida turibdi, oyna topib qoʻydim dedi.', 'Дети мячом разбили. Нормат сейчас на Алайском, говорит, нашёл стекло.', 'The children broke it with a ball. Normat is at Alay Bazaar and says he’s found a new one.'],
    ] },
    { do: 'books', till: -40_000 },
    { do: 'drive', to: S.bazaar, task: ['Old oynani olish uchun Oloy bozoriga boring', 'Поезжайте на Алайский базар за стеклом', 'Go to Alay Bazaar for the windscreen'] },
    { do: 'talk', with: 'normat', lines: [
      ['normat', 'Mana oyna. Bozorda bitta qolgan ekan, orqa oʻrindiqqa joyladik.', 'Вот стекло. Последнее на базаре, уложили на заднее сиденье.', 'Here’s the glass. The last one at the bazaar. It’s on your back seat.'],
      ['normat', 'Chuqurlardan va keskin tormozdan ehtiyot boʻl. Sinsa, boshqasi yoʻq.', 'Берегись ям и резких торможений. Разобьётся, другого нет.', 'No bumps and no hard braking. If it breaks, there isn’t another.'],
      ['jahongir', 'Tuxum tashiganman, oynani ham eltaman.', 'Яйца возил, довезу и стекло.', 'I’ve driven eggs. I can drive glass.'],
    ] },
    { do: 'drive', to: S.yard, task: ['Oynani sindirmay olib boring', 'Довезите стекло целым', 'Get the windscreen there in one piece'], care: ['Oyna', 'Стекло', 'Windscreen'] },
    { do: 'talk', with: 'ergash', lines: [
      ['ergash', 'Butun yetib kelibdi! Mana, oʻrnatdik. Kalitni bur-chi… Eshityapsanmi? Yuragi urib ketdi!', 'Целёхонькое! Вот, вставили. Ну-ка, поверни ключ… Слышишь? Забилось сердце!', 'Not a scratch! There, it’s in. Turn the key… Hear that? Her heart is beating again!'],
      ['jahongir', 'Endi unga ish topish kerak. Bitta tanishim bor, qogʻoz ishlariga usta.', 'Теперь ему нужна работа. Есть у меня знакомая, мастер по бумагам.', 'Now it needs work. I know someone who’s good with paperwork.'],
    ] },
    { do: 'drive', to: S.university, car: 'damdor', task: ['Damdorni sinab, Nilufarning oldiga boring', 'Обкатайте Дамдор: поезжайте к Нилуфар', 'Try out the Damdor: drive to Nilufar'] },
    { do: 'talk', with: 'nilufar', lines: [
      ['nilufar', 'Imtihondan aʼlo oldim! Demak, ikkita mashina, bitta haydovchi. Sizga dispetcher kerak ekan.', 'Экзамен на отлично! Итак, две машины, один водитель. Вам нужен диспетчер.', 'I got top marks! So, two cars and one driver. You need a dispatcher.'],
      ['jahongir', 'Hozircha katta maosh toʻlay olmayman.', 'Большую зарплату пока платить не могу.', 'I can’t pay much yet.'],
      ['nilufar', 'Tushumdan ulush olaman, shartnomasini oʻzim yozdim. Parkning nomi nima boʻladi?', 'Возьму долю с выручки, договор я уже составила. Как назовём парк?', 'I’ll take a share of the income. I’ve already written the contract. What shall we call the fleet?'],
      ['jahongir', '“Rustam taksi”. Amakimning ismi bilan.', '«Рустам такси». В честь дяди.', 'Rustam Taxi. After my uncle.'],
      ['nilufar', 'Yozdim. Mana, birinchi buyurtma ham keldi: Hamida opa, teatrga.', 'Записала. А вот и первый заказ: Хамида-опа, в театр.', 'Done. And here’s our first order: Hamida opa, to the theatre.'],
    ] },
    { do: 'ride', who: 'hamida', from: S.library, to: S.theatre, wish: 'smooth', fare: 8000, car: 'damdor', chat: [
      ['hamida', 'Ie, Volida qani? Yoʻq, bu ham yaxshi ekan, orqasi keng.', 'А где Волида? Хотя и эта хороша, сзади просторно.', 'Oh, where’s the Volida? No, this one is nice too. Plenty of room.'],
      ['jahongir', 'Endi parkimiz bor, opa. Siz birinchi mijozsiz.', 'Теперь у нас парк. Вы первый клиент.', 'We’re a fleet now. You’re our very first customer.'],
      ['hamida', 'Unda oʻquvchilarim va hamkasblarimga ham aytaman. Shanba kuni butun maktab teatrga boradi!', 'Тогда расскажу ученикам и коллегам. В субботу вся школа идёт в театр!', 'Then I’ll tell my pupils and colleagues. The whole school is going to the theatre on Saturday!'],
    ] },
    { do: 'books', till: 8000 },
    { do: 'talk', lines: [
      ['nilufar', 'Jahongir aka, tezroq uyga keling. Darvoza oldida qizil koʻylakli bir yigit turibdi. Ishim bor deyapti.', 'Жахонгир-ака, скорее езжайте домой. У ворот стоит парень в красном. Говорит, есть дело.', 'Jahongir aka, come home quickly. There’s a lad in red at the gate. He says he needs to talk.'],
    ] },
    { do: 'drive', to: S.home, car: 'damdor', task: ['Damdorni uyga olib boring', 'Отгоните Дамдор домой', 'Drive the Damdor home'] },
    { do: 'talk', with: 'shuhrat', lines: [
      ['shuhrat', 'Urishgani kelmadim. Qodir meni haydab yubordi. Rejani bir kun bajarmadim, onam kasal edi.', 'Я не ругаться пришёл. Кадыр меня выгнал. Один день не выполнил план, мама болела.', 'I’m not here to fight. Qodir threw me out. I missed the quota for one day because my mother was ill.'],
      ['jahongir', 'Teatr oldida yaxshi haydagan eding.', 'У театра ты хорошо ехал.', 'You drove well that day by the theatre.'],
      ['shuhrat', 'Sen esa menga gina qilmading. Haydovchi kerakmi?', 'А ты на меня зла не держал. Водитель нужен?', 'And you didn’t hold it against me. Do you need a driver?'],
      ['jahongir', 'Bizda reja yoʻq, qoida bitta: yoʻlovchi xotirjam boʻlsin. Mana Damdorning kaliti.', 'Плана у нас нет, правило одно: пассажиру должно быть спокойно. Вот ключи от Дамдора.', 'We have no quotas, just one rule: the passenger’s peace of mind. Here are the keys to the Damdor.'],
      ['shuhrat', 'Rahmat. Yana bir gap… Qodirning seyfida amakingning tilxatini koʻrganman. Unda boshqa odamning ismi yozilgan.', 'Спасибо. И ещё… Я видел в сейфе Кадыра расписку твоего дяди. Там стоит чужое имя.', 'Thank you. One more thing… I’ve seen your uncle’s note in Qodir’s safe. There’s another man’s name on it.'],
    ] },
    { do: 'hire', car: 'damdor', driver: 'shuhrat' },
  ],
  reward: { money: 25_000, xp: 150 },
};
