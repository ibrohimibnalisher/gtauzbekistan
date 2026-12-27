import type { Episode } from '../script';
import { SPOTS as S } from './spots';

export const EPISODE_10: Episode = {
  title: ['Soʻnggi ulush', 'Последний взнос', 'The last instalment'],
  about: ['Oyning oxirgi kuni. Kassada pulning yarmi bor, Anvar esa uch yillik sirni aytadi.', 'Последний день месяца. В кассе половина суммы, а Анвар раскрывает тайну трёх лет.', 'The last day of the month. The till holds half the money, and Anvar tells a secret three years old.'],
  time: 'day', start: S.home,
  steps: [
    { do: 'talk', with: 'anvar', lines: [
      ['anvar', 'Uch yil oldin “Uchqur”da ishlardim. Mashinamning tormozi ishlamay qoldi. Devorga urildim.', 'Три года назад я работал в «Учкуре». У моей машины отказали тормоза. Я влетел в стену.', 'Three years ago I drove for Uchqur. The brakes on my car failed. I hit a wall.'],
      ['anvar', 'Operatsiyasiz yurolmasdim. 120 000. Qodir pulni qarzga berdi, faqat kafil bilan. Rustam aka oʻylab ham oʻtirmadi.', 'Без операции я бы не ходил. 120 000. Кадыр дал их в долг, но только с поручителем. Рустам-ака даже не раздумывал.', 'Without an operation I’d never have walked. 120,000. Qodir lent it, but only with a guarantor. Rustam aka didn’t even stop to think.'],
      ['zulfiya', 'Nega menga aytmadi?..', 'Почему он мне не сказал?..', 'Why didn’t he tell me?..'],
      ['anvar', 'Men iltimos qilganman, uyalganimdan. U esa pulimni qaytarib: “Avval onangni boq”, derdi. Endi navbat menga keldi. Mashinam bugun yuksiz.', 'Я сам попросил, стыдно было. А он возвращал мне деньги: «Сначала мать поставь на ноги». Теперь мой черёд. Моя машина сегодня без груза.', 'I begged him not to. I was ashamed. And he kept sending my money back: “Look after your mother first.” Now it’s my turn. My lorry has no load today.'],
      ['jahongir', 'Qodir tormoz buzuqligini bilarmidi?', 'Кадыр знал, что тормоза неисправны?', 'Did Qodir know the brakes were bad?'],
      ['anvar', 'Ustasi uch marta yozib bergan. Bilardi.', 'Механик трижды ему писал. Знал.', 'His mechanic reported it three times. He knew.'],
    ] },
    { do: 'talk', lines: [
      ['nilufar', 'Hamma eshitsin! Kassada 30 000. Yana 30 000 kerak. Qodirning idorasi oltida yopiladi.', 'Слушают все! В кассе 30 000. Нужно ещё 30 000. Контора Кадыра закрывается в шесть.', 'Everyone listen! There’s 30,000 in the till. We need another 30,000. Qodir’s office closes at six.'],
      ['shuhrat', 'Damdor yoʻlda!', 'Дамдор на линии!', 'Damdor on the road!'],
      ['ergash', 'Oltinchi ham. Qoida bilan, lekin tez.', 'Олтинчи тоже. По правилам, но быстро.', 'So is the Oltinchi. By the book, but quick.'],
      ['nilufar', 'Jahongir aka, sizga uchta eng yaxshi buyurtma. Sanobar opadan boshlang!', 'Жахонгир-ака, вам три лучших заказа. Начните с Санобар-опа!', 'Jahongir aka, you get the three best orders. Start with Sanobar opa!'],
    ] },
    { do: 'ride', who: 'sanobar', from: S.kosmonavtlar, to: S.clinic, wish: 'smooth', fare: 7000, least: 50, chat: [
      ['sanobar', 'Anvar Sattorov? Eslayman. Uni oʻsha kecha men qabul qilganman.', 'Анвар Саттаров? Помню. В ту ночь его принимала я.', 'Anvar Sattorov? I remember. I was the one on duty that night.'],
      ['sanobar', 'Rustam aka tonggacha yoʻlakda oʻtirgan. “Yuradimi?” deb soʻragan, xolos.', 'Рустам-ака до утра просидел в коридоре. Спросил только: «Ходить будет?»', 'Rustam aka sat in the corridor till morning. All he asked was, “Will he walk?”'],
    ] },
    { do: 'books', till: 7000 },
    { do: 'ride', who: 'kamola', from: S.drama, to: S.turkiston, wish: 'hurry', fare: 8000, least: 50, chat: [
      ['kamola', 'Bugun yakkaxon chiqaman! Bilasizmi, orkestr sizlarga pul yigʻmoqchi edi.', 'Сегодня я солирую! Знаете, оркестр хотел собрать для вас деньги.', 'I’m playing solo tonight! You know, the orchestra wanted to raise money for you.'],
      ['jahongir', 'Rahmat, lekin oʻzimiz ishlab topamiz.', 'Спасибо, но мы заработаем сами.', 'Thank you, but we’ll earn it ourselves.'],
      ['kamola', 'Shunday deyishingizni aytgandim. Unda konsertdan keyin qirq kishini olib ketasiz!', 'Я так им и сказала. Тогда после концерта развезёте сорок человек!', 'I told them you’d say that. Then after the concert you can drive forty of us home!'],
    ] },
    { do: 'books', till: 8000 },
    { do: 'ride', who: 'olim', from: S.bakery, to: S.hotel, wish: 'smooth', fare: 9000, least: 50, chat: [
      ['olim', 'Toʻyga ikki yuz non! Egilib ketmasin, ohista.', 'Двести лепёшек на свадьбу! Плавно, чтобы не помялись.', 'Two hundred loaves for a wedding! Gently, so they don’t get crushed.'],
      ['olim', 'Bozorda hamma sizlarni gapiryapti. “Uchqur”ning uch haydovchisi Shuhratdan ish soʻrabdi.', 'На базаре только о вас и говорят. Трое водителей «Учкура» просились к Шухрату на работу.', 'You’re the talk of the bazaar. Three Uchqur drivers have asked Shuhrat for a job.'],
    ] },
    { do: 'books', till: 9000 },
    { do: 'talk', lines: [
      ['nilufar', 'Shuhrat 3 000, Ergash ota 3 000. Kassada jami 60 000! Yetdi!', 'Шухрат 3 000, Эргаш-ота 3 000. Всего в кассе 60 000! Хватило!', 'Shuhrat 3,000, Ergash ota 3,000. That makes 60,000 in the till! We’ve done it!'],
      ['anvar', 'Mening 6 000 im ham bor. Tilxat uchun oxirgi ulushda mening ham pulim boʻlsin.', 'И мои 6 000. Пусть в последнем взносе будут и мои деньги.', 'And here’s 6,000 from me. Let some of the last instalment be my money.'],
      ['nilufar', 'Idora yopilishiga oz qoldi. Uching, Jahongir aka!', 'До закрытия конторы совсем мало. Летите, Жахонгир-ака!', 'The office is about to close. Fly, Jahongir aka!'],
    ] },
    { do: 'books', till: 12_000 },
    { do: 'drive', to: S.uchqur, task: ['Idora yopilguncha Qodirga yeting', 'Успейте к Кадыру до закрытия', 'Reach Qodir before he closes'], hurry: true },
    { do: 'talk', with: 'qodir', lines: [
      ['jahongir', '60 000. Sanang.', '60 000. Считайте.', '60,000. Count it.'],
      ['qodir', 'Sanamayman. Koʻrib turibman.', 'Не буду. И так вижу.', 'No need. I can see it.'],
      ['anvar', 'Salom, Qodir aka. Koʻryapsizmi, yuryapman.', 'Здравствуйте, Кадыр-ака. Видите, хожу.', 'Hello, Qodir aka. As you see, I can walk.'],
      ['qodir', 'Anvar… Uch yil shu kundan qoʻrqdim. Tormoz haqidagi qogʻozlar hali ham seyfimda. Yirtib tashlay olmadim.', 'Анвар… Три года я боялся этого дня. Бумаги про тормоза до сих пор у меня в сейфе. Рука не поднялась порвать.', 'Anvar… I’ve dreaded this day for three years. Those brake reports are still in my safe. I could never bring myself to tear them up.'],
      ['jahongir', 'Unda bugun boshqa qogʻozni yirting.', 'Тогда порвите сегодня другую бумагу.', 'Then tear up a different paper today.'],
      [null, 'Qodir tilxatni ikkiga boʻldi. Keyin toʻrtga. Qarz: 0 soʻm.', 'Кадыр порвал расписку пополам. Потом ещё раз. Долг: 0 сумов.', 'Qodir tore the receipt in two. Then in four. Debt: 0 soʻm.'],
      ['qodir', 'Rustam mendan yaxshiroq haydovchi edi. Odam sifatida ham. Bor, bola. Yoʻling ochiq boʻlsin.', 'Рустам был водителем лучше меня. И человеком тоже. Иди, парень. Доброй дороги.', 'Rustam was a better driver than me. A better man, too. Go on, kid. May your road be open.'],
    ] },
    { do: 'books', till: -60_000, debt: -60_000 },
    { do: 'drive', to: S.home, task: ['Zulfiyaga xushxabarni olib boring', 'Отвезите Зульфие добрую весть', 'Take Zulfiya the good news'] },
    { do: 'talk', with: 'zulfiya', lines: [
      ['jahongir', 'Tugadi, kelinoyi. Hammasi toʻlandi.', 'Всё, Зульфия-опа. Всё выплачено.', 'It’s over. Every last soʻm is paid.'],
      ['zulfiya', 'Eshityapsanmi, Rustam? Toʻladi bolang… Kir, oʻgʻlim. Bugun choyni hammaga damladim.', 'Слышишь, Рустам? Выплатил твой мальчик… Заходи, сынок. Сегодня я заварила чай на всех.', 'Do you hear that, Rustam? Your boy has paid it… Come in, dear. I’ve made tea for everyone today.'],
    ] },
  ],
  reward: { money: 50_000, xp: 400 },
};
