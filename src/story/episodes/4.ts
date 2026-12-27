import type { Episode } from '../script';
import { SPOTS as S } from './spots';

export const EPISODE_4: Episode = {
  title: ['Tungi smena', 'Ночная смена', 'The night shift'],
  about: ['Notanish kishi muhrlangan quti beradi va ichini soʻramaslikni aytadi. Tungi shaharda uni yana kimdir qidiryapti.', 'Незнакомец отдаёт запечатанную коробку и просит не спрашивать, что внутри. В ночном городе её ищет кто-то ещё.', 'A stranger hands over a sealed box and asks you not to ask what is inside. Somebody else in the city is looking for it tonight.'],
  time: 'night', start: S.home,
  steps: [
    { do: 'talk', lines: [
      [null, 'Bir hafta oʻtdi. Kunduzi Damdorda Shuhrat, kechasi Volidada Jahongir ishlaydi.', 'Прошла неделя. Днём на Дамдоре работает Шухрат, ночью на Волиде Жахонгир.', 'A week went by. Shuhrat drives the Damdor by day, and Jahongir the Volida by night.'],
      ['nilufar', 'Jahongir aka, gʻalati buyurtma tushdi. Yoʻlovchi yoʻq, faqat bitta quti. Ikki baravar toʻlayman deyapti.', 'Жахонгир-ака, странный заказ. Пассажира нет, только коробка. Обещает заплатить вдвойне.', 'Jahongir aka, I have an odd order. No passenger, just a box. He says he’ll pay double.'],
      ['jahongir', 'Kim ekan?', 'А кто он?', 'Who is it?'],
      ['nilufar', 'Ismini aytmadi. Univermag oldida kutaman, dedi. Ehtiyot boʻling, xoʻpmi?', 'Имени не назвал. Сказал, ждёт у ЦУМа. Вы там поосторожнее, ладно?', 'He wouldn’t give a name. He’s waiting by the department store. Be careful, all right?'],
    ] },
    { do: 'drive', to: S.store, task: ['Univermag oldiga, mijozning yoniga boring', 'Поезжайте к ЦУМу, к заказчику', 'Meet the customer at the department store'] },
    { do: 'talk', with: 'stranger', lines: [
      ['stranger', 'Volida… Rustamning mashinasi. Demak, adashmabman.', 'Волида… Машина Рустама. Значит, я не ошибся.', 'The Volida… Rustam’s car. Then I called the right people.'],
      ['jahongir', 'Amakimni taniysizmi?', 'Вы знали моего дядю?', 'Did you know my uncle?'],
      ['stranger', 'Savol bermang. Mana quti. Muhri buzilmasin, ezilmasin, suvga tushmasin.', 'Без вопросов. Вот коробка. Печать не ломать, не мять, не мочить.', 'No questions. Here’s the box. Don’t break the seal, don’t crush it, don’t get it wet.'],
      ['stranger', 'Hamid Olimjon metrosiga olib boring. U yerda sizni kutib olishadi. Toʻlov 10 000, mana, oldindan.', 'Отвезите к метро «Хамид Олимжон». Там вас встретят. Оплата 10 000, вот, вперёд.', 'Take it to Hamid Olimjon metro. Someone will meet you. It’s 10,000, and here it is in advance.'],
    ] },
    { do: 'books', till: 10_000 },
    { do: 'drive', to: S.olimjon, task: ['Qutini Hamid Olimjon metrosiga eltib bering', 'Отвезите коробку к метро «Хамид Олимжон»', 'Take the box to Hamid Olimjon metro'], care: ['Quti', 'Коробка', 'The box'] },
    { do: 'talk', lines: [
      ['jahongir', 'Metro yopiq, atrofda hech kim yoʻq…', 'Метро закрыто, вокруг никого…', 'The metro is closed, and there’s nobody around…'],
      ['stranger', 'Allo. Yetib keldingizmi? U yerga chiqa olmadim, meni kuzatishyapti. Abdulla Qodiriy metrosiga oʻting.', 'Алло. Вы на месте? Я не смог прийти, за мной следят. Поезжайте к метро «Абдулла Кадыри».', 'Hello. Are you there? I couldn’t come, I’m being watched. Go on to Abdulla Qodiriy metro.'],
      ['jahongir', 'Kim kuzatyapti? Bu qutida nima bor oʻzi?', 'Кто следит? Что вообще в этой коробке?', 'Who’s watching you? What is in this box, anyway?'],
      ['stranger', 'Ogʻir narsa. Kilogrammda emas, boshqa tomondan.', 'Тяжёлая вещь. Не по килограммам, по другому.', 'Something heavy. Not in kilos. In another way.'],
    ] },
    { do: 'drive', to: S.qodiriy, task: ['Abdulla Qodiriy metrosiga oʻting', 'Поезжайте к метро «Абдулла Кадыри»', 'Go on to Abdulla Qodiriy metro'], care: ['Quti', 'Коробка', 'The box'] },
    { do: 'talk', lines: [
      ['shuhrat', 'Allo, uxlamadingmi? Hozir “Uchqur”dagi oshnam qoʻngʻiroq qildi. Qodirning odamlari qora Naqshda eski Volidani qidirishyapti!', 'Алло, не спишь? Мне сейчас приятель из «Учкура» звонил. Люди Кадыра на чёрном Накше ищут старую Волиду!', 'Hello, still up? A mate from Uchqur just rang. Qodir’s men are out in a black Naqsh, looking for an old Volida!'],
      ['jahongir', 'Demak, quti Qodirniki ekan.', 'Значит, коробка Кадыра.', 'So the box is Qodir’s.'],
      ['shuhrat', 'Toʻxtama. Ularning haydovchisi oʻttiz beshdan oshirmaydi, mashina hisobda turadi. Katta koʻchada qochib ketasan.', 'Не останавливайся. Их водитель быстрее тридцати пяти не ездит, машина на учёте. На большой улице уйдёшь.', 'Don’t stop. Their driver never goes much over thirty-five, the car is on the books. You’ll lose him on a wide street.'],
      ['stranger', 'Mingoʻrik metrosiga keling. Oʻzim shu yerdaman. Orqangizda hech kim boʻlmasin.', 'Приезжайте к метро «Мингурик». Я сам там. Только без хвоста.', 'Come to Mingorik metro. I’ll be there myself. Make sure nobody is behind you.'],
    ] },
    { do: 'drive', to: S.mingorik, task: ['Qutini Mingoʻrik metrosiga olib boring', 'Отвезите коробку к метро «Мингурик»', 'Take the box to Mingorik metro'], care: ['Quti', 'Коробка', 'The box'], tail: true },
    { do: 'talk', with: 'stranger', lines: [
      ['stranger', 'Izsiz keldingizmi? Barakalla. Endi aytsam boʻladi. Ismim Komil. Oʻn bir yil Qodirning hisobchisi boʻlganman.', 'Без хвоста? Молодец. Теперь можно сказать. Меня зовут Комил. Одиннадцать лет я был бухгалтером Кадыра.', 'Nobody followed you? Well done. Now I can tell you. My name is Komil. I was Qodir’s accountant for eleven years.'],
      ['jahongir', 'Nega aynan menga berdingiz?', 'Почему вы отдали её мне?', 'Why give it to me?'],
      ['stranger', 'Rustam menga bir marta yordam bergan, pul ham olmagan. Qutida Qodirning eski hisob daftari bor. Amakingizning qarzi ham oʻsha yerda.', 'Рустам однажды мне помог и денег не взял. В коробке старая учётная книга Кадыра. Долг вашего дяди тоже там.', 'Rustam helped me once and wouldn’t take a penny. Qodir’s old ledger is in the box. Your uncle’s debt is in it too.'],
      ['stranger', 'Oʻzingiz oʻqimang, tushunmaysiz. Qonunni biladigan odamga bering. Men ertalabki poyezd bilan ketaman.', 'Сами не читайте, не разберётесь. Отдайте тому, кто знает закон. А я уезжаю утренним поездом.', 'Don’t try to read it yourself, you’ll make no sense of it. Give it to someone who knows the law. I’m leaving on the morning train.'],
      ['jahongir', 'Bunday odamni bilaman.', 'Я знаю такого человека.', 'I know just the person.'],
    ] },
    { do: 'drive', to: S.dormitory, task: ['Qutini Nilufarga yetkazing', 'Отвезите коробку Нилуфар', 'Take the box to Nilufar'], care: ['Quti', 'Коробка', 'The box'] },
    { do: 'talk', with: 'nilufar', lines: [
      ['nilufar', 'Soat uch! Yotoqxona navbatchisi meni oʻldiradi. Nima boʻldi?', 'Три часа ночи! Вахтёрша меня убьёт. Что случилось?', 'It’s three in the morning! The warden will kill me. What happened?'],
      ['jahongir', 'Mana shu. Qodirning hisob daftari.', 'Вот это. Учётная книга Кадыра.', 'This. Qodir’s ledger.'],
      ['nilufar', 'Voy… Bu yerda har bir qarz yozilgan. Ism, sana, kafil. “Kafil” degan ustun nega kerak ekan?', 'Ого… Здесь записан каждый долг. Имя, дата, поручитель. Интересно, зачем графа «поручитель»?', 'Wow… Every debt is in here. Name, date, guarantor. Now why would he need a column for guarantors?'],
      ['jahongir', 'Amakimning ismini topa olasanmi?', 'Найдёшь имя моего дяди?', 'Can you find my uncle’s name?'],
      ['nilufar', 'Topaman, lekin bu bir kechalik ish emas. Uch yuz varaq! Boring, uxlang. Topsam, birinchi sizga aytaman.', 'Найду, но это не на одну ночь. Триста листов! Езжайте спать. Найду, скажу вам первому.', 'I will, but not in one night. It’s three hundred pages! Go and get some sleep. You’ll be the first to know.'],
    ] },
  ],
  reward: { money: 25_000, xp: 200 },
};
