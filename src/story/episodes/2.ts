import type { Episode } from '../script';
import { SPOTS as S } from './spots';

export const EPISODE_2: Episode = {
  title: ['Birinchi ulush', 'Первый взнос', 'The first instalment'],
  about: ['Kechgacha 30 000 soʻm yigʻish kerak. Birinchi yoʻlovchilar, birinchi raqib va orqa oʻrindiqda qolgan telefon.', 'До вечера нужно собрать 30 000 сумов. Первые пассажиры, первый соперник и телефон, забытый на заднем сиденье.', 'Thirty thousand soʻm by evening. The first passengers, the first rival, and a phone left on the back seat.'],
  time: 'day', start: S.gogol,
  steps: [
    { do: 'talk', lines: [
      ['normat', 'Allo, Jahongir! Birinchi kuning qutlugʻ boʻlsin. Amakingning bitta qoidasi bor edi, eslab qol.', 'Алло, Жахонгир! С первым рабочим днём. У дяди было одно правило, запомни.', 'Hello, Jahongir! Good luck on your first day. Your uncle had one rule, so remember it.'],
      ['normat', '“Yoʻlovchi pulni yoʻl uchun emas, xotirjamlik uchun toʻlaydi.” Keskin haydasang, tushib ketadi.', '«Пассажир платит не за дорогу, а за спокойствие». Будешь дёргать, он выйдет.', '“A passenger doesn’t pay for the road, but for peace of mind.” Drive roughly, and they’ll get out.'],
      ['jahongir', 'Tushundim, usta. Oloy bozorida bir opa qoʻl koʻtarib turibdi, ketdim!', 'Понял, мастер. У Алайского какая-то женщина голосует, я поехал!', 'Got it, master. There’s a lady waving at Alay Bazaar. I’m off!'],
    ] },
    { do: 'ride', who: 'hamida', from: S.bazaar, to: S.library, wish: 'smooth', fare: 9000, chat: [
      ['hamida', 'Milliy kutubxonaga, iltimos. Sekinroq, tizzamda tuxum bor.', 'В Национальную библиотеку, пожалуйста. И потише, у меня яйца на коленях.', 'The National Library, please. Gently, I have eggs on my lap.'],
      ['hamida', 'Bu mashinani taniyman. Rustam aka oʻgʻlimni har kuni maktabga olib borardi.', 'Я знаю эту машину. Рустам-ака каждый день возил моего сына в школу.', 'I know this car. Rustam aka used to drive my son to school every day.'],
      ['jahongir', 'Men uning jiyaniman, opa.', 'Я его племянник.', 'I’m his nephew.'],
      ['hamida', 'Unda oʻtirgan joyim toʻgʻri ekan. Odamlar uni hali ham eslaydi.', 'Значит, я села куда надо. Люди его до сих пор помнят.', 'Then I’m in the right car. People still remember him.'],
    ] },
    { do: 'talk', with: 'hamida', lines: [
      ['hamida', 'Bittasi ham sinmabdi! Mana haqing, 9 000. Raqamingni ber, tanishlarimga aytaman.', 'Ни одно не разбилось! Вот твои 9 000. Дай номер, я знакомым скажу.', 'Not one broken! Here’s your 9,000. Give me your number, and I’ll tell my friends.'],
      ['jahongir', 'Rahmat, opa. Yana 21 000 qoldi…', 'Спасибо. Осталось ещё 21 000…', 'Thank you. Another 21,000 to go…'],
    ] },
    { do: 'books', till: 9000 },
    { do: 'ride', who: 'nilufar', from: S.metro, to: S.university, wish: 'hurry', fare: 10_000, chat: [
      ['nilufar', 'Yuridik universitetga! Imtihonim boshlanib qolyapti, iltimos, tezroq!', 'В юридический! У меня экзамен вот-вот начнётся, пожалуйста, быстрее!', 'The University of Law! My exam is about to start. Please hurry!'],
      ['nilufar', 'Ilovadagi taksi kelmadi. “Uchqur” haydovchisi oxirgi daqiqada bekor qildi.', 'Такси из приложения не приехало. Водитель «Учкура» отменил в последнюю минуту.', 'The taxi I’d booked never came. The Uchqur driver cancelled at the last minute.'],
      ['jahongir', 'Ulguramiz. Kamaringizni taqib oling.', 'Успеем. Пристегнитесь.', 'We’ll make it. Buckle up.'],
      ['nilufar', 'Shartnoma huquqidan topshiraman. Kim kimga nima qarz ekanini bilish foydali narsa.', 'Сдаю договорное право. Полезно знать, кто кому и что должен.', 'It’s contract law. Useful to know who owes what to whom.'],
    ] },
    { do: 'talk', with: 'nilufar', lines: [
      ['nilufar', 'Ulgurdik! Mana 10 000. Siz qaysi parkdansiz?', 'Успели! Вот 10 000. Вы из какого парка?', 'We made it! Here’s 10,000. Which fleet are you with?'],
      ['jahongir', 'Hech qaysi. Bitta mashina, bitta haydovchi.', 'Ни из какого. Одна машина, один водитель.', 'None. One car, one driver.'],
      ['nilufar', 'Qiziq… Qarz yoki shartnoma bilan boshingiz qotsa, qoʻngʻiroq qiling.', 'Интересно… Если запутаетесь с долгами или договорами, звоните.', 'Interesting… If debts or contracts ever give you a headache, call me.'],
    ] },
    { do: 'books', till: 10_000 },
    { do: 'talk', lines: [
      ['shuhrat', 'Hoy, eski Volida! Teatr oldidagi yoʻlovchi meniki. Bu yer “Uchqur”ning koʻchasi.', 'Эй, старая Волида! Пассажир у театра мой. Это улица «Учкура».', 'Hey, old Volida! The passenger by the theatre is mine. This is Uchqur’s street.'],
      ['jahongir', 'Koʻcha hammaniki. Kim birinchi borsa, oʻsha olib ketadi.', 'Улица общая. Кто первый приедет, тот и повезёт.', 'The street belongs to everyone. Whoever gets there first takes the fare.'],
      ['shuhrat', 'Shu matohdami? Koʻramiz!', 'На этой развалюхе? Посмотрим!', 'In that old thing? We’ll see!'],
    ] },
    { do: 'drive', to: S.theatre, task: ['Navoiy teatriga Shuhratdan oldin yeting', 'Приезжайте к театру Навои раньше Шухрата', 'Get to the Navoi Theatre before Shuhrat'], hurry: true },
    { do: 'talk', with: 'ergash', lines: [
      ['ergash', 'Oʻgʻlim, anavi qizil koʻylakli yigit ham shoshib kelyapti. Lekin men Volidaga oʻtiraman.', 'Сынок, вон тот парень в красном тоже спешит. Но я сяду в Волиду.', 'Son, that lad in red is rushing over too. But I’ll take the Volida.'],
      ['ergash', 'Qirq yil shunaqasini haydaganman. Sanʼat muzeyiga olib bor, faqat qoidani buzma.', 'Сорок лет на такой проездил. Вези в Музей искусств, только правил не нарушай.', 'I drove one of these for forty years. Take me to the Museum of Arts, and mind the rules.'],
    ] },
    { do: 'ride', who: 'ergash', from: S.theatre, to: S.museum, wish: 'lawful', fare: 12_000, chat: [
      ['ergash', 'Orqadan kelayotgan yigit Shuhrat. Yomon bola emas, Qodir uni kunlik rejaga bogʻlab qoʻygan.', 'Тот парень сзади, Шухрат. Он неплохой, просто Кадыр держит его на дневном плане.', 'That lad behind us is Shuhrat. He’s not a bad boy. Qodir has him chained to a daily quota.'],
      ['jahongir', 'Siz Qodir Salimovichni taniysizmi?', 'Вы знаете Кадыра Салимовича?', 'Do you know Qodir Salimovich?'],
      ['ergash', 'Taniganda qandoq! U ham bir paytlar bitta mashina bilan boshlagan. Keyin odamlarni emas, mashinalarni sanaydigan boʻldi.', 'Ещё бы! Он тоже когда-то начинал с одной машины. А потом стал считать машины, а не людей.', 'Do I! He started with a single car too, once. Then he began counting cars instead of people.'],
      ['ergash', 'Hovlimda bitta eski Damdor chirib yotibdi. Haydaydigan odam yoʻq, attang.', 'А у меня во дворе старый Дамдор гниёт. Жаль, ездить некому.', 'I have an old Damdor rusting in my yard. A pity there’s nobody to drive it.'],
    ] },
    { do: 'books', till: 12_000 },
    { do: 'talk', lines: [
      ['jahongir', '31 000! Ulushga yetdi. Ie… orqa oʻrindiqda otaning telefoni qolibdi!', '31 000! На взнос хватает. Ой… старик забыл телефон на заднем сиденье!', '31,000! That covers the instalment. Wait… the old man left his phone on the back seat!'],
    ] },
    { do: 'walk', to: S.museum, who: 'ergash', off: 34, seconds: 60, task: ['Ergash otaga yetib oling va telefonini bering', 'Догоните Эргаша-ота и верните телефон', 'Catch up with Ergash ota and return his phone'] },
    { do: 'talk', with: 'ergash', lines: [
      ['ergash', 'Voy, barakalla! Bu telefonda nevaralarimning rasmlari bor edi.', 'Ох, молодец! В этом телефоне фотографии моих внуков.', 'Oh, bless you! This phone has all the pictures of my grandchildren.'],
      ['ergash', 'Amaking ham shunaqa edi. Raqamimni yozib ol, bir kun asqotib qolarman.', 'Дядя твой был такой же. Запиши мой номер, глядишь, и пригожусь.', 'Your uncle was just the same. Write down my number. I may come in useful one day.'],
    ] },
    { do: 'drive', to: S.uchqur, task: ['Birinchi ulushni “Uchqur” idorasiga eltib bering', 'Отвезите первый взнос в контору «Учкура»', 'Take the first instalment to the Uchqur office'] },
    { do: 'talk', with: 'qodir', lines: [
      ['jahongir', 'Mana, 30 000. Sanab oling.', 'Вот, 30 000. Пересчитайте.', 'Here, 30,000. Count it.'],
      ['qodir', 'Hmm. Bir kunda? Rustam ham oʻjar edi.', 'Хм. За один день? Рустам тоже был упрямый.', 'Hm. In one day? Rustam was stubborn too.'],
      ['jahongir', 'Tilxat yozib bering.', 'Напишите расписку.', 'I’d like a receipt.'],
      ['qodir', 'Tilxat? Kim oʻrgatdi senga? Mayli, ol. Qolgani 90 000. Lekin bitta mashina bilan uzoqqa bormaysan, bola.', 'Расписку? Кто тебя научил? Ладно, держи. Осталось 90 000. Но на одной машине ты далеко не уедешь, парень.', 'A receipt? Who taught you that? Fine, take it. 90,000 left. But you won’t get far with one car, boy.'],
    ] },
    { do: 'books', till: -30_000, debt: -30_000 },
  ],
  reward: { money: 15_000, xp: 100 },
};
