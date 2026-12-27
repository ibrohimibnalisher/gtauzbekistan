# Poyga rejimi mashinani vaqtincha almashtira oladi

[0008](0008-modes-plug-into-the-core.md) da rejim mashina va tirbandlikni o'zgartira olmasdi. Poygaga bu yetmaydi: o'yinchi o'zida yo'q mashinada ham poygalashadi, trassadan tirbandlik ketadi, raqiblar o'yinchi bilan urishadi. Shuning uchun yadro rejimga beshta aniq huquq beradi (`src/modes/mode.ts`, `Shell`): mashinaga qarash, uni joyiga qo'yish, boshqa mashinaga o'tqazish, ko'chalarni yopish va o'yinchining asl joyini bilish. Rejim xohlasa boshqaruvni ushlab turadi (`drive`, start sanog'ida) va mashinalar yurganidan keyin o'z ishini qiladi (`move`, urilishlar). Qolgan hamma narsa yadroda qoladi.

Poyga davomida karyera to'xtaydi: yoqilg'i, shikast, jarima, svetofor va o'yin kuni hisoblanmaydi, chunki mashina vaqtincha berilgan. Asl o'yinda shikast poygada ham hisoblanadi. Biz undan voz kechdik: begona mashina uchun ta'mir haqi olish adolatsiz, o'z mashinasi uchun olish esa o'yinchini poygadan qochiradi.

Raqiblar o'yinchi bilan bir xil fizikada yuradi (`CarBody`), yashirin tezlik olmaydi. Farqi faqat burilishga qanchalik dadil kirishida (`rules.ts`, `SKILL`); oldinda ketgani ozgina ehtiyotkor, orqada qolgani ozgina dadil haydaydi (`BAND`, ko'pi bilan 6%), poyga cho'zilib ketmasin uchun. Natijada ularning yutug'i ko'zga ko'ringan haydashdan keladi, lekin to'qqizta raqib to'qqizta to'liq mashina hisobini talab qiladi.
