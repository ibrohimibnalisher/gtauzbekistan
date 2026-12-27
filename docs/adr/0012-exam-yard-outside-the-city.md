# Imtihon maydoni shahardan tashqarida, o'z yeri bilan turadi

Haydash imtihoniga qiyalik, garaj, temir yo'l kesishmasi va aniq oq chiziqlar kerak. Shahar xaritasi tekis va undagi yo'llar haqiqiy, shuning uchun avtodromni shahar ichiga qurish xaritani buzardi. Avtodrom shahar chetidan 2,5 km narida, o'z koordinatalarida turadi (`src/exam/course.ts`). Yadro rejimga yana bitta huquq beradi: `Shell.stand(ground)`. Unda yer balandligi, tishlashish va to'siqlar xaritadan emas, rejimdan olinadi. Mashina fizikasi shu sababli qiyalikni ham biladi (`CarBody.slope`).

Imtihon paytida karyera poygadagi kabi to'xtaydi: mashina markazniki, yoqilg'i, shikast va jarima hisoblanmaydi. Pedal yumshatilgan, tormoz esa qayta bosilmaguncha orqaga yurishga o'tmaydi, aks holda klaviaturada qiyalikda to'xtash va garajga kirish tasodifga bog'liq bo'lib qoladi.

Nazariy imtihonning o'lchami haqiqiysiniki: 20 savol, 25 daqiqa, 18 to'g'ri javob. Savollarning matni o'zimizniki, asoslari O'zbekiston yo'l harakati qoidalaridan; bandi tekshirilmagan savolda band raqami ko'rsatilmaydi. Haydash imtihonining jarima ballari o'zimizniki (`rules.ts`).

Olib qo'yilgan guvohnoma endi vaqt o'tishi bilan qaytmaydi: ikkala imtihon qayta topshiriladi va jarimalar to'lanadi. Yangi o'yinchi avvalgidek guvohnoma bilan boshlaydi, chunki erkin haydash birinchi daqiqadan ochiq bo'lishi kerak. Saqlash formati 10: ilgari qaytishini kutayotganlar guvohnomani yangilashda oladi.
