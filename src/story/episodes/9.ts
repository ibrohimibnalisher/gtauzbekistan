import type { Episode } from '../script';
import { SPOTS as S } from './spots';

export const EPISODE_9: Episode = {
  title: ['Boysun yoʻli', 'Дорога на Байсун', 'The Boysun road'],
  about: ['Anvar tushgacha shahar chetidagi bekatda boʻladi. Volidada esa benzin oz, motor ham charchagan.', 'Анвар до полудня на стоянке за городом. А в Волиде мало бензина, и мотор устал.', 'Anvar will be at a lorry stop outside the city till noon. But the Volida is low on fuel and her engine is tired.'],
  time: 'morning', start: S.xonobod,
  steps: [
    { do: 'talk', lines: [
      [null, 'Tong. Volida Sergeli tomon ketyapti. Boysun shu yoʻlning narigi uchida, oʻn soatlik joyda.', 'Рассвет. Волида идёт в сторону Сергели. Байсун на другом конце этой дороги, в десяти часах пути.', 'Dawn. The Volida is heading out towards Sergeli. Boysun lies at the far end of this road, ten hours away.'],
      ['zulfiya', 'Bolam, orqa oʻrindiqda somsa bor. Anvarga ham ber. Rustam uni doim oʻgʻlim derdi.', 'Сынок, на заднем сиденье самса. Угости и Анвара. Рустам всегда звал его сыном.', 'There’s samsa on the back seat, dear. Give Anvar some too. Rustam always called him son.'],
      ['normat', 'Poygadan keyin bak ham boʻshab qolgan. Volidaning benzini hamma joyda yoʻq, yoʻldagi shoxobchada esa tugabdi. Borini tejab yet.', 'После гонки бак почти пустой. Бензин для Волиды есть не везде, а на заправке по пути он кончился. Дотяни на том, что есть.', 'The race nearly drained the tank. Not every station has petrol for a Volida, and the one on your way has run out. Make what you have last.'],
      ['jahongir', 'Qanday tejayman, usta?', 'Как его экономить, мастер?', 'How do I make it last, master?'],
      ['normat', 'Oltmish beshdan oshma. Gazni tuxum bosgandek bos. Nitro haqida esa umuman unut.', 'Не быстрее шестидесяти пяти. Газ дави, будто под ногой яйцо. А про нитро вообще забудь.', 'Keep under sixty-five. Press the throttle as if there were an egg under your foot. And forget about nitro altogether.'],
    ] },
    { do: 'drive', to: S.roadside, task: ['Benzinni tejab, shahar chetiga yeting', 'Дотяните до края города, экономя бензин', 'Reach the edge of the city on the fuel you have'], fuel: 0.35 },
    { do: 'talk', lines: [
      [null, 'Kapot ostidan oq bugʻ koʻtarildi. Motor oʻchdi.', 'Из-под капота повалил белый пар. Мотор заглох.', 'White steam pours from under the bonnet. The engine dies.'],
      ['jahongir', 'Usta! Volida bugʻ chiqaryapti!', 'Мастер! Волида парит!', 'Master! The Volida’s steaming!'],
      ['normat', 'Tinchlan. Qoʻlim yetmaydi, lekin quloqlarim shu yerda. Aytganimni qilasan, birga tuzatamiz.', 'Спокойно. Руки мои далеко, но уши тут. Делай, что скажу, починим вместе.', 'Easy now. My hands can’t reach, but my ears are right here. Do as I say and we’ll fix her together.'],
    ] },
    { do: 'fix', asks: [
      { ask: ['normat', 'Harorat koʻrsatkichi qizilda. Birinchi nima qilasan?', 'Стрелка температуры в красной зоне. Что сделаешь первым делом?', 'The temperature needle is in the red. What do you do first?'],
        answers: [['Radiator qopqogʻini ochaman', 'Открою крышку радиатора', 'Open the radiator cap'], ['Motorni oʻchirib, sovishini kutaman', 'Заглушу мотор и дам остыть', 'Switch off and let it cool'], ['Ustidan sovuq suv quyaman', 'Оболью холодной водой', 'Pour cold water over it']], right: 1,
        wrong: ['normat', 'Toʻxta! Qaynoq bugʻ yuzingga uradi, sovuq suvdan esa motor yoriladi. Shoshma. Yana oʻyla.', 'Стой! Пар ошпарит лицо, а от холодной воды мотор треснет. Не спеши. Подумай ещё.', 'Stop! The steam will scald your face, and cold water will crack the engine. Take your time. Think again.'] },
      { ask: ['normat', 'Sovidimi? Endi qara: yuqoridagi shlang yorilgan, toʻgʻrimi? Nima bilan bekitasan?', 'Остыл? Теперь смотри: верхний шланг треснул, верно? Чем закроешь?', 'Has it cooled? Now look: the top hose has split, hasn’t it? What will you patch it with?'],
        answers: [['Gazeta bilan', 'Газетой', 'Newspaper'], ['Arqon bilan', 'Верёвкой', 'String'], ['Izolenta bilan, mahkam oʻrab', 'Изолентой, туго обмотаю', 'Insulating tape, wound tight']], right: 2,
        wrong: ['normat', 'Bu suvni ushlamaydi. Rustam qoʻlqop qutisida doim koʻk narsa olib yurardi. Qarab koʻr.', 'Это воду не удержит. Рустам всегда возил в бардачке одну синюю вещь. Поищи.', 'That won’t hold water. Rustam always kept something blue in the glove box. Have a look.'] },
      { ask: ['normat', 'Barakalla. Suvi oqib ketgan. Radiatorga nima quyasan?', 'Молодец. Вода вытекла. Что зальёшь в радиатор?', 'Well done. The water has run out. What goes into the radiator?'],
        answers: [['Suv, sekin-asta', 'Воду, понемногу', 'Water, a little at a time'], ['Motor moyi', 'Моторное масло', 'Engine oil'], ['Qolgan benzinni', 'Остатки бензина', 'The last of the petrol']], right: 0,
        wrong: ['normat', 'Voy, bola! Volida seni kechirmaydi. Orqa oʻrindiqda somsaning yonida nima bor?', 'Ой, парень! Волида тебе не простит. Что там лежит на заднем сиденье рядом с самсой?', 'Oh, lad! The Volida would never forgive you. What’s on the back seat, next to the samsa?'] },
    ] },
    { do: 'talk', lines: [
      ['jahongir', 'Ishladi! Usta, ishladi!', 'Завелась! Мастер, завелась!', 'She started! Master, she started!'],
      ['normat', 'Eshityapman. Lekin izolenta uzoqqa chidamaydi. Silkitma, urma, keskin tormoz berma. Yangi shlangni Shuhratdan berib yuboraman.', 'Слышу. Но изолента долго не протянет. Не тряси, не бей, не тормози резко. Новый шланг пришлю с Шухратом.', 'I can hear her. But the tape won’t last long. No jolts, no knocks, no hard braking. I’ll send Shuhrat with a new hose.'],
    ] },
    { do: 'drive', to: S.bypass, task: ['Volidani avaylab, bekatga yeting', 'Доберитесь до стоянки, берегите Волиду', 'Nurse the Volida to the lorry stop'], care: ['Motor', 'Мотор', 'The engine'] },
    { do: 'walk', to: S.bypass, who: 'anvar', off: 24, task: ['Anvarni toping', 'Найдите Анвара', 'Find Anvar'] },
    { do: 'talk', with: 'anvar', lines: [
      ['anvar', 'Bu… Volida-ku. Rustam akaning Volidasi! U oʻzi qani?', 'Это же… Волида. Волида Рустама-ака! А где он сам?', 'That’s… the Volida. Rustam aka’s Volida! Where is he?'],
      ['jahongir', 'Amakim ikki oy oldin vafot etdi, Anvar aka. Men jiyani Jahongirman.', 'Дядя умер два месяца назад, Анвар-ака. Я его племянник, Жахонгир.', 'My uncle died two months ago, Anvar aka. I’m his nephew, Jahongir.'],
      ['anvar', 'Menga hech kim aytmadi… Men unga uch marta pul joʻnatganman. Uch marta qaytarib yubordi.', 'Мне никто не сказал… Я трижды посылал ему деньги. Трижды он отправил их обратно.', 'Nobody told me… I sent him money three times. Three times he sent it back.'],
      ['jahongir', 'Nega? Qarz hali ham turibdi. Qodir 60 000 kutyapti.', 'Почему? Долг ведь никуда не делся. Кадыр ждёт 60 000.', 'But why? The debt is still there. Qodir is waiting for 60,000.'],
      ['anvar', 'Hali ham?! Demak, u senga pul nima uchun olinganini aytmagan. Kelinoying oldiga olib bor meni. Bu gapni u ham eshitishi kerak.', 'До сих пор?! Значит, он не сказал тебе, на что брали эти деньги. Вези меня к Зульфие. Она тоже должна это услышать.', 'Still?! Then he never told you what the money was for. Take me to Zulfiya. She needs to hear this too.'],
      ['shuhrat', 'Mana shlang! 12 000, benzini bilan. Ie, bu kishi Anvarmi?', 'Вот шланг! 12 000 вместе с бензином. О, это и есть Анвар?', 'Here’s the hose! 12,000 with the petrol. Hey, is this Anvar?'],
    ] },
    { do: 'books', till: -12_000 },
  ],
  reward: { money: 40_000, xp: 300 },
};
