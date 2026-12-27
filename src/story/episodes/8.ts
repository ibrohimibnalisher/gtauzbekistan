import type { Episode } from '../script';
import { SPOTS as S } from './spots';

export const EPISODE_8: Episode = {
  title: ['Garov', 'Пари', 'The wager'],
  about: ['Qodir qarzga jarima qoʻshdi va poyga taklif qilyapti. Garovga Damdor qoʻyilgan.', 'Кадыр добавил к долгу штраф и предлагает гонку. На кону Дамдор.', 'Qodir has added a penalty to the debt and offers a race. The Damdor is at stake.'],
  time: 'morning', start: S.workshop,
  steps: [
    { do: 'talk', lines: [
      ['qodir', 'Eshit, bola. Tilxatning orqasini oʻqiganmisan? Kechikkan har bir ulush uchun jarima bor. 30 000.', 'Слушай, парень. Обратную сторону расписки читал? За каждый просроченный взнос штраф. 30 000.', 'Listen, kid. Did you read the back of the receipt? There’s a penalty for every late payment. 30,000.'],
      ['jahongir', 'Men bir kun ham kechikmaganman!', 'Я ни разу не опоздал!', 'I’ve never been a day late!'],
      ['qodir', 'Rustam kechikkan. Kasal yotganida. Merosxoʻr esa hammasini meros oladi. Endi qarzing 90 000.', 'Рустам опоздал. Когда болел. А наследник наследует всё. Теперь ты должен 90 000.', 'Rustam was. When he was ill. And an heir inherits everything. You now owe 90,000.'],
    ] },
    { do: 'books', debt: 30_000 },
    { do: 'talk', lines: [
      ['nilufar', 'Tekshirdim. Afsuski, shunday band bor. Sudlashsak, yarim yil ketadi.', 'Я проверила. К сожалению, такой пункт есть. Судиться можно, но это полгода.', 'I checked. I’m afraid the clause is there. We could go to court, but it would take six months.'],
      ['qodir', 'Bugun shahar bayrami, markaz yopiq, eski mashinalar poygasi boʻladi. Uch haydovchim bilan poyga qil. Yutsang, jarimani kechiraman. Yutqazsang, Damdor meniki.', 'Сегодня праздник города, центр перекрыт, будет гонка старых машин. Выйди против трёх моих водителей. Выиграешь, прощу штраф. Проиграешь, Дамдор мой.', 'It’s City Day, the centre is closed, and there’s a race for old cars. Take on three of my drivers. Win, and I’ll drop the penalty. Lose, and the Damdor is mine.'],
      ['shuhrat', 'Damdor parkimizning birinchi mashinasi. Lekin senga ishonaman, Jahongir. Rozi boʻl.', 'Дамдор — наша первая машина. Но я в тебя верю, Жахонгир. Соглашайся.', 'The Damdor was the first car in our fleet. But I trust you, Jahongir. Say yes.'],
      ['jahongir', 'Yozma ravishda, Qodir aka. Nilufar shartnomani oʻzi tuzadi.', 'Только письменно, Кадыр-ака. Договор составит Нилуфар.', 'In writing, Qodir aka. Nilufar will draw it up.'],
    ] },
    { do: 'talk', with: 'normat', lines: [
      ['normat', 'Shu qariya bilan poygami? Rustam eshitsa, meni urardi… Yoʻq, oʻzi rulga oʻtirardi.', 'Гонка на такой старушке? Услышал бы Рустам, побил бы меня… Хотя нет, сам бы сел за руль.', 'Racing an old lady like this? If Rustam heard, he’d thrash me… No, he’d take the wheel himself.'],
      ['normat', 'Klapanlarni sozladim, karbyuratorni almashtirdim. 15 000 boʻldi. Endi u nafas oladi. Nitroni toʻgʻri yoʻlga asra.', 'Клапаны отрегулировал, карбюратор поменял. Вышло 15 000. Теперь она дышит. Нитро береги для прямых.', 'I’ve set the valves and fitted a new carburettor. That’s 15,000. Now she can breathe. Save the nitro for the straights.'],
    ] },
    { do: 'books', till: -15_000 },
    { do: 'ride', who: 'ergash', from: S.theatre, to: S.history, wish: 'smooth', fare: 0, chat: [
      ['ergash', 'Oʻttiz yil oldin shu yoʻlda men ham poyga qilganman. Rustamga yutqazganman.', 'Тридцать лет назад я и сам гонялся по этой дороге. Проиграл Рустаму.', 'Thirty years ago I raced on this very road myself. I lost to Rustam.'],
      ['jahongir', 'U qanday yutgan?', 'И как он выиграл?', 'How did he win?'],
      ['ergash', 'Burilishdan oldin sekinlashgan, burilishdan keyin tezlashgan. Biz esa teskarisini qilganmiz.', 'Тормозил до поворота, а разгонялся после. А мы все наоборот.', 'He slowed down before the bend and sped up after it. The rest of us did it the other way round.'],
    ] },
    { do: 'talk', with: 'qodir', lines: [
      ['qodir', 'Kelding-a. Rostini aytsam, kelmaysan deb oʻylagandim.', 'Приехал всё-таки. Честно говоря, думал, не явишься.', 'So you came. To be honest, I thought you wouldn’t.'],
      ['jahongir', 'Shartnoma mana. Bir aylana. Birinchi kelgan yutadi.', 'Вот договор. Один круг. Кто первый, тот и выиграл.', 'Here’s the contract. One lap. First home wins.'],
      ['qodir', 'Qoʻl qoʻydim. Omad tilamayman.', 'Подписал. Удачи не желаю.', 'Signed. I won’t wish you luck.'],
    ] },
    { do: 'race', track: 'centre', laps: 1, cars: ['vaz2105', 'vaz2104', 'gaz21'], to: S.history },
    { do: 'talk', with: 'qodir', lines: [
      ['shuhrat', 'Birinchi! Birinchi keldi! Koʻrdinglarmi?', 'Первый! Он первый! Вы видели?', 'First! He’s first! Did you see that?'],
      ['qodir', 'Xuddi Rustamning oʻzi… Oʻsha burilishda u ham shunday oʻtgan edi.', 'Вылитый Рустам… Он проходил тот поворот точно так же.', 'Rustam to the life… He used to take that bend exactly the same way.'],
      ['jahongir', 'Jarima bekor. Shartnoma shunday.', 'Штраф снят. По договору.', 'The penalty is off. That’s the deal.'],
      ['qodir', 'Bekor. Lekin 60 000 oy oxirigacha turibdi. Va, bola… Anvarni qidirma. Eski yarani ochasan.', 'Снят. Но 60 000 до конца месяца остаются. И вот что, парень… Не ищи Анвара. Старую рану откроешь.', 'It’s off. But the 60,000 is still due by the end of the month. And, kid… don’t go looking for Anvar. You’ll open an old wound.'],
    ] },
    { do: 'books', debt: -30_000 },
    { do: 'talk', lines: [
      ['nilufar', 'U nimadan qoʻrqyapti? Men Anvarni topdim, Jahongir aka! U hozir yuk mashinasi haydaydi.', 'Чего он боится? Я нашла Анвара, Жахонгир-ака! Он теперь водит грузовик.', 'What is he afraid of? I’ve found Anvar, Jahongir aka! He drives a lorry now.'],
      ['nilufar', 'Boysundan Toshkentga anor olib kelyapti. Ertaga tushgacha aylanma yoʻldagi bekatda boʻladi, keyin qaytib ketadi.', 'Везёт из Байсуна в Ташкент гранаты. Завтра до полудня будет на стоянке у объездной, потом уедет обратно.', 'He’s bringing pomegranates from Boysun to Tashkent. He’ll be at the lorry stop on the bypass till noon tomorrow, then he heads back.'],
      ['jahongir', 'Tongda yoʻlga chiqaman.', 'Выезжаю на рассвете.', 'I’ll leave at dawn.'],
    ] },
  ],
  reward: { money: 40_000, xp: 300 },
};
