import type { Episode } from '../script';
import { SPOTS as S } from './spots';

export const EPISODE_6: Episode = {
  title: ['Tilxat', 'Расписка', 'The receipt'],
  about: ['Hisob daftariga qaraganda, pulni Rustam emas, Anvar degan haydovchi olgan. Asl hujjatni topish uchun bir kun bor.', 'Судя по учётной книге, деньги взял не Рустам, а водитель по имени Анвар. На поиски подлинного документа есть один день.', 'According to the ledger, it was not Rustam who took the money but a driver called Anvar. There is one day to find the original paper.'],
  time: 'day', start: S.university,
  steps: [
    { do: 'talk', with: 'nilufar', lines: [
      ['nilufar', 'Mana, qarang. “Anvar Sattorov, 120 000 soʻm. Kafil: Rustam”. Pulni amakingiz olmagan!', 'Вот, смотрите. «Анвар Саттаров, 120 000 сумов. Поручитель: Рустам». Деньги взял не ваш дядя!', 'Here, look. “Anvar Sattorov, 120,000 soʻm. Guarantor: Rustam.” Your uncle never took the money!'],
      ['jahongir', 'Unda nega biz toʻlayapmiz?', 'Тогда почему платим мы?', 'Then why are we the ones paying?'],
      ['nilufar', 'Qarzdor toʻlamasa, kafil toʻlaydi. Rustam aka ixtiyoriy imzo qoʻygan. Lekin Qodir buni bizga aytishi shart edi.', 'Если должник не платит, платит поручитель. Рустам-ака подписал добровольно. Но Кадыр был обязан нам это сказать.', 'If the debtor doesn’t pay, the guarantor does. Rustam aka signed of his own free will. But Qodir had to tell us that.'],
      ['jahongir', 'Anvar kim? Ergash ota aytgan uchinchi yigit shumikan?', 'Кто такой Анвар? Не тот ли третий парень, про которого говорил Эргаш-ота?', 'Who is Anvar? Could he be the third lad Ergash ota told me about?'],
      ['nilufar', 'Daftar sudda dalil boʻlmaydi, asl hujjat kerak. Shahar arxivida notariuslar roʻyxati bor. Tushlikkacha ochiq, tez boring!', 'Книга в суде не доказательство, нужен подлинник. В городском архиве есть реестр нотариусов. Он открыт до обеда, поспешите!', 'The ledger won’t stand up in court. We need the original. The city archive keeps the notaries’ register. It closes for lunch, so hurry!'],
    ] },
    { do: 'drive', to: S.archive, task: ['Tushlikkacha shahar arxiviga yeting', 'Успейте в городской архив до обеда', 'Reach the city archive before lunch'], hurry: true },
    { do: 'talk', with: 'latif', lines: [
      ['latif', 'Yigit, tushlik! Qulf qoʻlimda turibdi.', 'Молодой человек, обед! Замок уже в руке.', 'Young man, it’s lunchtime! I’ve got the padlock in my hand.'],
      ['jahongir', 'Bir daqiqa, aka. Sattorov Anvar, uch yil oldin, kafillik bilan qarz.', 'Одну минуту. Саттаров Анвар, три года назад, заём с поручителем.', 'Just one minute. Anvar Sattorov, three years ago, a loan with a guarantor.'],
      ['latif', 'Volidada keldingizmi? Rustamning jiyani emasmisiz? U shu yerga ham kelgan, xuddi shu hujjatning nusxasini soʻragan.', 'Вы на Волиде приехали? Не племянник ли Рустама? Он тоже сюда приходил, просил копию этого же документа.', 'Did you come in the Volida? Are you Rustam’s nephew? He came here too and asked for a copy of the very same paper.'],
      ['latif', 'Notarius Mavluda Karimovnada tasdiqlangan. Idorasi Amir Temur koʻchasida. Bugun soat uchgacha qabul qiladi.', 'Заверено у нотариуса Мавлуды Каримовны. Контора на Амира Темура. Сегодня принимает до трёх.', 'It was witnessed by the notary, Mavluda Karimovna. Her office is on Amir Temur Avenue. She’s in until three today.'],
    ] },
    { do: 'drive', to: S.notary, task: ['Soat uchgacha notariusga yeting', 'Успейте к нотариусу до трёх', 'Reach the notary before three'], hurry: true },
    { do: 'talk', with: 'mavluda', lines: [
      ['mavluda', 'Hujjat bor. Lekin begonaga koʻrsata olmayman. Faqat merosxoʻrga.', 'Документ есть. Но посторонним показать не могу. Только наследнику.', 'I have the document. But I can’t show it to a stranger. Only to an heir.'],
      ['jahongir', 'Men jiyaniman.', 'Я его племянник.', 'I’m his nephew.'],
      ['mavluda', 'Qonunda birinchi merosxoʻr xotini. Zulfiya opa oʻzi kelsin, pasporti bilan. Yarim soatdan keyin yopaman.', 'По закону первая наследница жена. Пусть Зульфия-опа приедет сама, с паспортом. Через полчаса закрываю.', 'By law, his wife comes first. Zulfiya opa has to come in person, with her passport. I close in half an hour.'],
      ['jahongir', 'Yarim soat yetadi. Kelinoyi, tayyor turing!', 'Получаса хватит. Зульфия, собирайтесь!', 'Half an hour is enough. Zulfiya, get ready!'],
    ] },
    { do: 'ride', who: 'zulfiya', from: S.home, to: S.notary, wish: 'hurry', fare: 0, least: 40, chat: [
      ['zulfiya', 'Pasportim, nikoh guvohnomamiz… Hammasini oldim. Anvar deysanmi? Bu ismni eshitganman.', 'Паспорт, свидетельство о браке… Всё взяла. Анвар, говоришь? Я слышала это имя.', 'My passport, our marriage certificate… I have everything. Anvar, you say? I’ve heard that name.'],
      ['zulfiya', 'Bizning toʻyimizda Volidani oʻsha haydagan. Yoshgina, kulib turadigan yigit edi.', 'На нашей свадьбе Волиду вёл он. Молоденький такой, всегда улыбался.', 'He drove the Volida at our wedding. A young lad, always smiling.'],
      ['jahongir', 'Keyin nima boʻlgan?', 'А что было потом?', 'What happened to him?'],
      ['zulfiya', 'Bilmayman. Bir kuni Rustam: “Anvar ketdi”, dedi. Boshqa gapirmadi. Koʻzi yosh edi.', 'Не знаю. Однажды Рустам сказал: «Анвар уехал». И больше ни слова. А в глазах слёзы.', 'I don’t know. One day Rustam said, “Anvar’s gone.” Not another word. There were tears in his eyes.'],
    ] },
    { do: 'talk', with: 'mavluda', lines: [
      ['mavluda', 'Ulgurdingiz. Mana nusxasi. Qarzdor: Anvar Sattorov. Kafil: Rustam. Qarz beruvchi: Qodir Salimovich. Uchalasining imzosi.', 'Успели. Вот копия. Должник: Анвар Саттаров. Поручитель: Рустам. Заимодавец: Кадыр Салимович. Подписи всех троих.', 'You made it. Here’s the copy. Debtor: Anvar Sattorov. Guarantor: Rustam. Lender: Qodir Salimovich. All three signatures.'],
      ['zulfiya', 'Demak, u “bir odamga yordam berdim” deganda shuni aytgan ekan…', 'Так вот о ком он говорил: «Помог одному человеку»…', 'So that’s who he meant when he said, “I helped someone”…'],
      ['mavluda', 'Nusxa uchun davlat boji 5 000. Anvarning manzili ham bor, lekin uch yil oldingi: Elbek koʻchasi.', 'Пошлина за копию 5 000. Есть и адрес Анвара, правда, трёхлетней давности: улица Эльбека.', 'There’s a 5,000 fee for the copy. I have Anvar’s address as well, though it’s three years old: Elbek Street.'],
    ] },
    { do: 'books', till: -5000 },
    { do: 'drive', to: S.anvar, task: ['Elbek koʻchasiga, Anvarning eski uyiga boring', 'Поезжайте на улицу Эльбека, к старому дому Анвара', 'Drive to Anvar’s old house on Elbek Street'] },
    { do: 'talk', with: 'neighbour', lines: [
      ['neighbour', 'Kimni qidiryapsan, bolam? Bu uyda endi boshqalar turadi.', 'Кого ищешь, сынок? В этом доме теперь другие живут.', 'Who are you looking for, son? Other people live in that house now.'],
      ['jahongir', 'Anvar akani. Haydovchi boʻlgan.', 'Анвара-ака. Он был водителем.', 'Anvar aka. He was a driver.'],
      ['neighbour', 'Anvarjonmi… Ikki yil boʻldi ketganiga. Uyini sotdi, onasini olib, qishlogʻiga qaytdi.', 'Анваржон… Два года как уехал. Дом продал, забрал мать и вернулся в свой кишлак.', 'Anvarjon… It’s two years since he left. He sold the house, took his mother and went back to his village.'],
      ['neighbour', 'Ketayotganda aytgandi: “Bir odamdan umrbod qarzdorman, puldan ham kattaroq qarz”. Shu gapi esimda qoldi.', 'Уезжая, сказал: «Я одному человеку на всю жизнь должен, и не только деньги». Так мне и запомнилось.', 'When he left, he said, “I owe one man for the rest of my life, and it’s more than money.” I never forgot that.'],
      ['jahongir', 'Qishlogʻi qayerda, xola?', 'А где его кишлак?', 'Where is his village?'],
      ['neighbour', 'Boysunda. Togʻlar orasida.', 'В Байсуне. Среди гор.', 'In Boysun. Up in the mountains.'],
      ['jahongir', 'Boysunda?.. Men oʻzim oʻsha yerdanman.', 'В Байсуне?.. Я ведь сам оттуда.', 'In Boysun?.. That’s where I’m from.'],
    ] },
  ],
  reward: { money: 30_000, xp: 250 },
};
