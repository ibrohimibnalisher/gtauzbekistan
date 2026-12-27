import type { Episode } from '../script';
import { SPOTS as S } from './spots';

export const EPISODE_11: Episode = {
  title: ['Yoʻl davom etadi', 'Дорога продолжается', 'The road goes on'],
  about: ['“Rustam taksi” yangi idoraga koʻchadi. Vokzalda esa yana bir yigit chamadoni bilan turibdi.', '«Рустам такси» переезжает в новую контору. А на вокзале стоит с чемоданом ещё один парень.', 'Rustam Taxi moves into a new office. And at the station another lad is standing with a suitcase.'],
  time: 'evening', start: S.home,
  steps: [
    { do: 'talk', with: 'zulfiya', lines: [
      [null, 'Uch oy oʻtdi.', 'Прошло три месяца.', 'Three months later.'],
      ['zulfiya', 'Lavhani men olib boraman, hech kimga ishonmayman. Harflarini oʻzim boʻyaganman.', 'Вывеску повезу я, никому не доверю. Буквы сама красила.', 'I’m taking the sign myself. I don’t trust anyone else with it. I painted the letters.'],
      ['jahongir', 'Oʻtiring, kelinoyi. Bugun siz eng muhim yoʻlovchisiz.', 'Садитесь. Сегодня вы самый важный пассажир.', 'Get in. You’re the most important passenger today.'],
    ] },
    { do: 'ride', who: 'zulfiya', from: S.kosmonavtlar, to: S.office, wish: 'smooth', fare: 0, least: 50, chat: [
      ['zulfiya', 'Shu yoʻldan toʻyimizga borganmiz. Anvar haydagan, Rustam orqada mening qoʻlimni ushlab oʻtirgan.', 'По этой дороге мы ехали на свадьбу. Анвар за рулём, а Рустам сзади держал меня за руку.', 'We took this road to our wedding. Anvar was driving, and Rustam sat in the back holding my hand.'],
      ['zulfiya', 'Oʻrindiqning hidi ham oʻsha. Benzin, choy va biroz yomgʻir.', 'И запах в салоне тот же. Бензин, чай и немного дождя.', 'The seats even smell the same. Petrol, tea and a little rain.'],
    ] },
    { do: 'talk', with: 'nilufar', lines: [
      ['nilufar', 'Xush kelibsiz! Uchta telefon, bitta choynak va hali birorta ham stul yoʻq.', 'Добро пожаловать! Три телефона, один чайник и пока ни одного стула.', 'Welcome! Three telephones, one teapot and not a single chair yet.'],
      ['anvar', 'Yuk mashinamni sotdim. Gavhar oldim. Meni ham yozing, faqat tormozini har hafta oʻzim tekshiraman.', 'Я продал грузовик. Купил Гавхар. Записывайте и меня, только тормоза каждую неделю проверяю сам.', 'I’ve sold the lorry and bought a Gavhar. Sign me up too. But I check the brakes myself, every week.'],
      ['nilufar', 'Yozdim. Jahongir aka, devor boʻsh. Malika rasmni tugatibdi, Gogol xiyobonidan olib keling. Boʻyogʻi hali nam!', 'Записала. Жахонгир-ака, стена пустая. Малика дописала картину, привезите её с аллеи Гоголя. Краска ещё сырая!', 'Done. Jahongir aka, the wall is bare. Malika has finished the painting. Fetch it from Gogol Alley. The paint is still wet!'],
    ] },
    { do: 'hire', car: 'gavhar', driver: 'anvar' },
    { do: 'drive', to: S.gogol, task: ['Malikadan rasmni oling', 'Заберите картину у Малики', 'Collect the painting from Malika'] },
    { do: 'talk', with: 'malika', lines: [
      ['malika', 'Mana. Volida, yonida ikki kishi. Biri siz. Ikkinchisini Hamida opa aytib bergan boʻyicha chizdim.', 'Вот. Волида, а рядом двое. Один из них вы. Второго я писала по рассказам Хамиды-опа.', 'Here. The Volida, and two people beside her. One is you. The other I painted from what Hamida opa told me.'],
      ['jahongir', 'Bu… amakim. Xuddi oʻzi.', 'Это… дядя. Как живой.', 'That’s… my uncle. It’s him exactly.'],
    ] },
    { do: 'drive', to: S.office, task: ['Rasmni idoraga yetkazing', 'Довезите картину до конторы', 'Bring the painting to the office'], care: ['Rasm', 'Картина', 'The painting'] },
    { do: 'talk', with: 'nilufar', lines: [
      ['nilufar', 'Toʻgʻri devorning oʻrtasiga! Endi idora idoraga oʻxshadi. Voy, birinchi buyurtma. Ism: Qodir Salimovich?!', 'Прямо на середину стены! Вот теперь это контора. Ой, первый заказ. Имя: Кадыр Салимович?!', 'Right in the middle of the wall! Now it looks like an office. Oh, our first order. Name: Qodir Salimovich?!'],
      ['jahongir', 'Oʻzim boraman.', 'Поеду сам.', 'I’ll take this one myself.'],
    ] },
    { do: 'ride', who: 'qodir', from: S.uchqur, to: S.station, wish: 'smooth', fare: 10_000, least: 50, chat: [
      ['qodir', 'Hayron boʻlma. Oʻz haydovchilarim meni olib yurishdan qochadi.', 'Не удивляйся. Мои водители меня возить не любят.', 'Don’t look so surprised. My own drivers avoid taking me.'],
      ['qodir', 'Hamma mashinalarning tormozini almashtirdim. Yigirma sakkiztasini ham. Qimmatga tushdi, lekin endi uxlayapman.', 'Я поменял тормоза на всех машинах. На всех двадцати восьми. Дорого вышло, зато сплю.', 'I’ve had the brakes replaced on every car. All twenty-eight. It cost a lot, but now I can sleep.'],
      ['jahongir', 'Rustam amakim xursand boʻlardi.', 'Дядя Рустам был бы рад.', 'Uncle Rustam would have been glad.'],
      ['qodir', 'Uning oldiga ketyapman. Avval poyezdda, keyin Boysunda bir hovuch tuproq olib, qabriga. U shuni soʻragan edi, men esa ulgurmagandim.', 'К нему и еду. Сначала поездом в Байсун, за горстью земли, потом к нему на могилу. Он просил об этом, а я всё не успевал.', 'I’m doing it for him. First the train to Boysun for a handful of earth, then to his grave. He asked me for that once, and I never found the time.'],
    ] },
    { do: 'books', till: 10_000 },
    { do: 'talk', with: 'qodir', lines: [
      ['qodir', 'Silliq haydaysan. Yaxshi kayfiyat bilan tushyapman, bola… Jahongir.', 'Плавно водишь. Выхожу в хорошем настроении, парень… Жахонгир.', 'You drive smoothly. I’m getting out in a good mood, kid… Jahongir.'],
      ['jahongir', 'Demak, yana qaytib kelasiz.', 'Значит, ещё вернётесь.', 'Then you’ll be back.'],
      ['qodir', 'Anavi yigitga qara. Chamadon, bitta manzil yozilgan qogʻoz. Kimni eslatyapti senga?', 'Глянь на того парня. Чемодан, бумажка с адресом. Никого не напоминает?', 'Look at that lad over there. A suitcase and an address on a scrap of paper. Remind you of anyone?'],
    ] },
    { do: 'walk', to: S.station, who: 'behzod', off: 30, task: ['Yigitning oldiga boring', 'Подойдите к парню', 'Walk over to the lad'] },
    { do: 'talk', with: 'behzod', lines: [
      ['behzod', 'Aka, “Rustam taksi” degan joyni bilmaysizmi? Haydovchi olisharkan deb eshitdim.', 'Ака, не знаете, где тут «Рустам такси»? Слышал, там берут водителей.', 'Excuse me, do you know a place called Rustam Taxi? I heard they’re taking on drivers.'],
      ['jahongir', 'Bilaman. Qayerdan kelding?', 'Знаю. Откуда приехал?', 'I do. Where have you come from?'],
      ['behzod', 'Denovdan. Behzodman. Hech kimim yoʻq bu yerda.', 'Из Денау. Я Бехзод. Никого у меня здесь нет.', 'From Denov. I’m Behzod. I don’t know a soul here.'],
      ['jahongir', 'Endi bor. Mashinaga oʻtir.', 'Теперь есть. Садись в машину.', 'Now you do. Get in the car.'],
    ] },
    { do: 'ride', who: 'behzod', from: S.station, to: S.office, wish: 'smooth', fare: 0, least: 50, chat: [
      ['behzod', 'Qanday mashina! Otam ham shunaqasini haydagan. Tilini bilaman.', 'Вот это машина! Отец на такой ездил. Я её язык понимаю.', 'What a car! My dad drove one of these. I speak her language.'],
      ['jahongir', 'Tilini bilasanmi? Bir odam menga ham shunday degan edi.', 'Язык понимаешь? Когда-то так сказали и про меня.', 'You speak her language? Somebody once said that about me.'],
      ['behzod', 'Bu yerda qanday qoidalar bor?', 'А какие у вас правила?', 'What are the rules here?'],
      ['jahongir', 'Bitta: yoʻlovchi yaxshi kayfiyat bilan tushsin.', 'Одно: пассажир должен выйти в хорошем настроении.', 'Just one: the passenger gets out in a good mood.'],
    ] },
    { do: 'talk', with: 'behzod', lines: [
      ['normat', 'Bu ovozni ming mashina ichidan taniyman! Kir, choy sovib qolyapti.', 'Этот звук я из тысячи узнаю! Заходи, чай стынет.', 'I’d know that sound among a thousand! Come in, the tea’s getting cold.'],
      ['jahongir', 'Behzod, mana kaliti. Kunduzi sen haydaysan, kechqurun men. Har tong artib qoʻy, keyin choy ichasan.', 'Бехзод, вот ключ. Днём водишь ты, вечером я. Каждое утро протирай её, а потом пей чай.', 'Behzod, here’s the key. You drive by day, I drive in the evenings. Wipe her down every morning, and then have your tea.'],
      ['behzod', 'Qoʻlimdan kelgancha asrayman.', 'Буду беречь, как смогу.', 'I’ll look after her as best I can.'],
      [null, 'Shaharda chiroqlar yondi. “Rustam taksi”ning toʻrtta mashinasi yoʻlga chiqdi. Yoʻl davom etadi.', 'В городе зажглись огни. Четыре машины «Рустам такси» выехали на линию. Дорога продолжается.', 'The lights came on across the city. Four cars of Rustam Taxi pulled out into the evening. The road goes on.'],
    ] },
    { do: 'hire', car: 'gaz24', driver: 'behzod' },
  ],
  reward: { money: 100_000, xp: 600 },
};
