import type { Episode } from '../script';
import { SPOTS as S } from './spots';

export const EPISODE_7: Episode = {
  title: ['Shanba', 'Суббота', 'Saturday'],
  about: ['Hamida opaning butun maktabi teatrga boradi. “Uchqur” vaʼda qilgan mashinalar esa kelmadi.', 'Вся школа Хамиды-опа едет в театр. А машины, которые обещал «Учкур», не приехали.', 'Hamida opa’s whole school is going to the theatre. And the cars that Uchqur promised never came.'],
  time: 'evening', start: S.workshop,
  steps: [
    { do: 'talk', lines: [
      ['hamida', 'Jahongir, falokat! Direktor avtobusga “Uchqur” bilan kelishgan edi. Bir soat qolganda bekor qilishdi!', 'Жахонгир, беда! Директор договорился об автобусах с «Учкуром». Отменили за час до начала!', 'Jahongir, it’s a disaster! The head had booked buses from Uchqur. They cancelled with an hour to go!'],
      ['jahongir', 'Nechta bola?', 'Сколько детей?', 'How many children?'],
      ['hamida', 'Qirq ikkita. Bir qismi maktabda, bir qismi Gogol xiyobonida rasm darsida. Parda yettida ochiladi.', 'Сорок два. Часть в школе, часть на аллее Гоголя, на уроке рисования. Занавес в семь.', 'Forty-two. Some are at school, some at an art class on Gogol Alley. The curtain goes up at seven.'],
      ['shuhrat', 'Men Damdor bilan chiqdim. Ergash ota ham Oltinchisini garajdan chiqaryapti. Lekin bu yetmaydi.', 'Я на Дамдоре уже выехал. Эргаш-ота выводит свою Олтинчи. Но этого мало.', 'I’m on my way in the Damdor. Ergash ota is getting his Oltinchi out of the garage. But it’s not enough.'],
      ['normat', 'Menda bir mikroavtobus bor. Egasi taʼmirga tashlab ketgan, kechgacha ishlatib tur dedi. Yaxshi hamki ustaxonadasan!', 'У меня стоит микроавтобус. Хозяин оставил на ремонт, до вечера разрешил взять. Хорошо, что ты как раз в мастерской!', 'I’ve got a minibus here. The owner left it for repairs and says you can have it till tonight. Good thing you’re at the workshop!'],
    ] },
    { do: 'talk', with: 'normat', lines: [
      ['normat', 'Mana Yoʻldosh. Volidadan ikki baravar uzun, burilishda kengroq ol. Tormozi ham boshqacha.', 'Вот он, Юлдош. Вдвое длиннее Волиды, поворачивай шире. И тормоза другие.', 'Here’s the Yoʻldosh. She’s far longer than the Volida, so take the turns wide. And the brakes feel different.'],
      ['jahongir', 'Bunaqasini haydamaganman.', 'Я такой ещё не водил.', 'I’ve never driven one of these.'],
      ['normat', 'Amaking ham birinchi kuni shunday degan. Bor, bolalar kutyapti.', 'Дядя твой в первый день сказал то же самое. Езжай, дети ждут.', 'That’s what your uncle said on his first day. Go on, the children are waiting.'],
    ] },
    { do: 'ride', who: 'hamida', from: S.school, to: S.theatre, car: 'sprinterpass', wish: 'smooth', fare: 0, least: 50, chat: [
      ['hamida', 'Oʻn toʻrtta, oʻn beshta… Hamma oʻtirdimi? Haydang, Jahongir, lekin ohista!', 'Четырнадцать, пятнадцать… Все сели? Поехали, Жахонгир, только плавно!', 'Fourteen, fifteen… Is everyone in? Off we go, Jahongir, but gently!'],
      ['doniyor', 'Opa, bu haqiqiy avtobusmi? Uchqurnikidan zoʻr-ku!', 'Хамида-опа, это настоящий автобус? Круче, чем у «Учкура»!', 'Miss, is this a real bus? It’s way better than Uchqur’s!'],
      ['hamida', 'Doniyor, oʻtir joyingga! Bugun “Alpomish”ni koʻramiz. Kim mazmunini aytib beradi?', 'Дониёр, сядь на место! Сегодня смотрим «Алпамыша». Кто расскажет содержание?', 'Doniyor, sit down! We’re seeing Alpomish tonight. Who can tell me the story?'],
      ['doniyor', 'Yigit yoʻlga chiqadi, hamma uni oʻldi deb oʻylaydi, u esa qaytib keladi!', 'Парень уезжает, все думают, что он погиб, а он возвращается!', 'A lad goes on a journey, everyone thinks he’s dead, and then he comes back!'],
    ] },
    { do: 'talk', with: 'hamida', lines: [
      ['hamida', 'Birinchi guruh joyida! Shuhrat ham sakkiztasini tushirib ketdi. Endi Gogol xiyobonidagilar qoldi.', 'Первая группа на месте! И Шухрат восьмерых высадил. Остались те, что на аллее Гоголя.', 'The first group is here! Shuhrat has dropped off eight as well. That leaves the ones on Gogol Alley.'],
      ['jahongir', 'Ketdim!', 'Я поехал!', 'I’m off!'],
    ] },
    { do: 'ride', who: 'malika', from: S.gogol, to: S.theatre, car: 'sprinterpass', wish: 'hurry', fare: 0, least: 50, chat: [
      ['malika', 'Bizni unutib qoʻyishdi deb oʻylagandik! Oʻn ikki kishimiz, hammamizning qoʻlimizda boʻyoq.', 'Мы думали, про нас забыли! Нас двенадцать, и у всех руки в краске.', 'We thought you’d forgotten us! There are twelve of us, and we all have paint on our hands.'],
      ['jahongir', 'Oʻrindiqqa tegmanglar, mashina omonat!', 'Сиденья не трогайте, машина чужая!', 'Don’t touch the seats, the bus is borrowed!'],
      ['malika', 'Aka, men sizni chizdim. Eski Volida bilan. Hamida opa siz haqingizda koʻp gapiradi.', 'А я вас нарисовала. Со старой Волидой. Хамида-опа много о вас рассказывает.', 'I drew you, you know. With the old Volida. Hamida opa talks about you a lot.'],
    ] },
    { do: 'talk', with: 'ergash', lines: [
      ['ergash', 'Men ham toʻrttasini olib keldim, qoida bilan. Sanadik: qirq bitta. Bittasi yetishmayapti.', 'Я тоже четверых привёз, по правилам. Посчитали: сорок один. Одного не хватает.', 'I’ve brought four too, by the book. We counted: forty-one. There’s one missing.'],
      ['jahongir', 'Kim?', 'Кого?', 'Who?'],
      ['ergash', 'Anavi shoʻx bola, Doniyor. Chiptalarni maktabda qoldirgan ekan, piyoda olishga ketibdi! Volidangni shu yerga haydab keldim, metro oldida ushlab ol.', 'Этого непоседы, Дониёра. Забыл билеты в школе и пошёл за ними пешком! Твою Волиду я сюда пригнал, перехвати его у метро.', 'That scamp Doniyor. He’d left the tickets at school and set off on foot to fetch them! I had your Volida brought here. Catch him by the metro.'],
    ] },
    { do: 'drive', to: S.metro, car: 'gaz24', task: ['Doniyorni Mustaqillik maydoni metrosi oldidan toping', 'Найдите Дониёра у метро «Мустакиллик майдони»', 'Find Doniyor by Mustaqillik Maydoni metro'], hurry: true },
    { do: 'walk', to: S.metro, who: 'doniyor', off: 30, seconds: 60, task: ['Doniyorga yetib oling', 'Догоните Дониёра', 'Catch up with Doniyor'] },
    { do: 'talk', with: 'doniyor', lines: [
      ['doniyor', 'Jahongir aka! Chiptalar mana, hammasi joyida. Kechikdikmi?', 'Жахонгир-ака! Вот билеты, все на месте. Мы опоздали?', 'Jahongir aka! Here are the tickets, every one of them. Are we too late?'],
      ['jahongir', 'Hali yoʻq. Mashinaga, tez!', 'Ещё нет. В машину, быстро!', 'Not yet. Into the car, quick!'],
    ] },
    { do: 'ride', who: 'doniyor', from: S.metro, to: S.theatre, wish: 'hurry', fare: 0, least: 50, chat: [
      ['doniyor', 'Men ham katta boʻlsam, haydovchi boʻlaman. Sizga oʻxshab.', 'Я тоже, когда вырасту, стану водителем. Как вы.', 'I’m going to be a driver when I grow up. Like you.'],
      ['jahongir', 'Avval chiptani unutmaydigan boʻl.', 'Сначала научись билеты не забывать.', 'First learn not to forget the tickets.'],
      ['doniyor', 'Unutganim yaxshi boʻldi-ku. Volidada oʻtirdim!', 'А хорошо, что забыл. Зато на Волиде прокатился!', 'I’m glad I forgot them. I got to ride in the Volida!'],
    ] },
    { do: 'talk', with: 'hamida', lines: [
      ['hamida', 'Qirq ikkita! Parda ochilishiga bir daqiqa. Jahongir, sen boʻlmaganingda…', 'Сорок два! До занавеса одна минута. Жахонгир, если бы не ты…', 'Forty-two! One minute to curtain. Jahongir, if it weren’t for you…'],
      ['jahongir', 'Men emas, opa. Hammamiz.', 'Не я. Мы все.', 'Not me. All of us.'],
      ['hamida', 'Direktor maktab uchun doimiy shartnoma tuzmoqchi. Mana bugungi haq: 12 000. Yuring, sizlarga ham joy bor!', 'Директор хочет заключить с вами постоянный договор. Вот за сегодня: 12 000. Идёмте, для вас тоже есть места!', 'The head wants a regular contract with you. Here’s today’s pay: 12,000. Come in, there are seats for you all too!'],
    ] },
    { do: 'books', till: 12_000 },
    { do: 'talk', lines: [
      ['ergash', 'Men endi uyda oʻtirmayman, oʻgʻlim. Oltinchi bilan parkka yoz meni.', 'Всё, дома я больше не сижу, сынок. Записывай меня в парк вместе с Олтинчи.', 'That’s it, I’m done sitting at home, son. Sign me up, and the Oltinchi too.'],
      ['qodir', 'Jahongir? Maktabni ham oldingmi. Yaxshi. Sen bilan boshqacha gaplashish vaqti keldi. Tez haydashni yaxshi koʻrasanmi?', 'Жахонгир? Значит, и школу забрал. Хорошо. Пора поговорить с тобой иначе. Быструю езду любишь?', 'Jahongir? So you’ve taken the school as well. Fine. It’s time you and I talked differently. Do you like driving fast?'],
    ] },
    { do: 'hire', car: 'vaz2106', driver: 'ergash' },
  ],
  reward: { money: 35_000, xp: 250 },
};
