# Toshkent Ko'chalari

Butun Toshkent bo'ylab mashina haydash, piyoda yurish va do'konlarga kirish haqidagi brauzer o'yini. Kod, ovozlar, shahar va odamlar o'zimizniki, mashina modellari tayyor olingan (pastda). Atamalar [GLOSSARY.md](GLOSSARY.md) da, qarorlar [docs/adr](docs/adr) da.

## Ishga tushirish

Node.js 22 yoki yangisi kerak.

```
npm install
npm run dev      # http://localhost:5173
npm test         # fizika, xarita, tirbandlik va o'yin yadrosi
npm run build    # tayyor o'yin dist/ papkasida
npm run single   # internet va serversiz ochiladigan fayl va yonidagi cars va map papkalari: release/
npm run smoke    # tayyor o'yinni brauzerda sinaydi (Playwright kerak)
npm run smoke:phone  # xuddi shuni telefon ekranida, barmoqlar bilan
npm run smoke:race   # bitta poygani boshidan natijalarigacha o'ynaydi, kompyuterda va telefonda
npm run smoke:exam   # imtihon markazini sinaydi: nazariya, bitta mashq va haydash imtihoni, kompyuterda va telefonda
npm run smoke:story  # tayyor epizodlarni boshidan oxirigacha o'ynaydi, kompyuterda va telefonda
npm run smoke:friends  # serverni shu kompyuterda yoqib, ikki brauzerni bir-biri bilan poyga qildiradi (avval: cd server && npm install)
node dev/economy.mjs  # narx va mukofotlar bilan keyingi mashinagacha qancha haydashni taksi va poyga daromadini hisoblaydi
```

`dist/` ni istalgan oddiy veb-server beradi. Ikki marta bosib ochiladigan nusxa kerak bo'lsa, `npm run single` ni ishlating.

## Tuzilishi

- `src/sim.ts`: o'yin yadrosi, ekransiz ishlaydi
- `src/car/`: mashina ma'lumotlari, fizikasi, modeli va shikast ko'rinishi (`damage.ts`)
- `src/career/`: pul, jarima, daraja, garaj va ijara qoidalari, narxlar (`rules.ts`), saqlash
- `src/checkpoint-view.ts`: kamera va radar ustunlari, chaqnashi
- `src/patrol.ts`, `src/pursuit.ts`, `src/patrol-view.ts`: patrul nimani ko'radi, qanday to'xtatadi va quvadi, chizilishi
- `src/modes/`: haydash ustiga qo'shiladigan rejimlar uchun umumiy ulanish joyi
- `src/taxi/`, `src/taxi-scene.ts`, `src/ui/taxi-*.ts`: taksi va yetkazib berish qoidalari (`rules.ts`), bekatlar, reyting, yo'lovchi ko'rinishi, buyurtma kartasi va xizmatlar oynasi
- `src/race/`, `src/race-view.ts`, `src/ui/race-*.ts`: poyga: trassalar (`tracks.json`, ularni `tools/bake-tracks.mjs` xaritadan yasaydi), raqiblar (`racer.ts`), aylana hisobi va natijalar (`race.ts`), mukofot (`rules.ts`), darvoza va burilish taxtalari, oynalar
- `src/friends/`, `src/race/guest.ts`, `src/ui/friends-dialog.ts`: do'stlar bilan poyga: xona va umumiy soat (`party.ts`), o'yinchilar bir-biriga yuboradigan karta (`card.ts`), aloqa (`lines.ts`), do'stning mashinasi (`guest.ts`), xona oynasi
- `server/`: Cloudflare serveri: o'yin fayllari va xonalar (`hall.mjs`), pastda
- `src/exam/`, `src/exam-view.ts`, `src/ui/exam-*.ts`: imtihon markazi: savollar (`questions.ts`, birinchi javob doim to'g'ri), nazariy imtihon (`theory.ts`), avtodrom chizmasi (`course.ts`), 15 mashqning qoidalari (`exercises.ts`), imtihon borishi (`yard.ts`), chegaralar va jarima ballari (`rules.ts`); yo'l belgilari `src/ui/road-signs.ts` da chiziladi
- `src/story/`, `src/story-scene.ts`, `src/ui/story-*.ts`: hikoya: epizodlar (`episodes/`, faqat ma'lumot), qahramonlar (`cast.ts`), epizodning borishi (`story.ts`), qarz va taksi parki (`record.ts`), qahramonlar va suhbat kamerasi, oynalar; ssenariy `docs/story.md` da
- `src/places.ts`, `src/place-view.ts`, `src/place-kinds.ts`: yo'l bo'yidagi shoxobcha, ustaxona va avtosalon joylari, binolari, belgilari va tugmalari
- `src/ui/showroom.ts`, `src/car-pictures.ts`: avtosalon jadvali va undagi mashina rasmlari
- `src/ui/paint-row.ts`: bosh menyuda mashinani bo'yash
- `src/texts/`: har bo'limning uch tildagi matni
- `src/weather.ts`, `src/world/rainfall.ts`: ob-havo turlari, haqiqiy Toshkent ob-havosini olish ([Open-Meteo](https://open-meteo.com/), CC BY 4.0), yomg'ir va qor
- `src/world/`: xarita, yo'l topish, shahar, yorug'lik, svetoforlar
- `src/traffic.ts`, `src/traffic-view.ts`: tirbandlik qoidalari va chizilishi
- `src/game.ts`, `src/ui/`, `src/audio.ts`, `src/input.ts`: ekran, menyu, ovoz, boshqaruv
- `src/touch.ts`, `src/ui/touch-pads.ts`, `src/ui/touch.css`: telefon uchun rul va pedallar, ekran joylashuvi; telefonda yengil grafika `src/game.ts` dagi `PHONE` va `SIGHT` da
- `src/car/catalog.ts`: hamma mashinalar ro'yxati, nomi, narxi va kuchi; o'lchamlari `measured.json` da
- `src/car/ready.ts`, `public/cars/`: tayyor modellar, har biri kerak bo'lganda yuklanadi; `src/car/cockpit.ts` salonsiz modelga oddiy haydovchi joyini qo'yadi
- `tools/cars/`: yuklab olingan modellarni qismlarga ajratib, `public/cars/` ga joylaydi
- `src/walk/`: mashinadan tushish, piyoda yurish (`walker.ts`), bino ichi (`room.ts`), sotiladigan narsalar (`goods.ts`) va chizilishi
- `src/world/town.ts`, `src/world/squares.ts`: shahar bo'laklarini o'yinchi atrofida yuklash
- `src/world/venues.ts`, `src/world/shopfronts.ts`: haqiqiy do'kon va kafelar, ularning peshtaxtasi
- `src/world/landmarks.ts`: mashhur binolar
- `src/world/centre.ts`, `src/world/carved.ts`: xiyobon atrofidagi alohida modellangan binolar: har devorning derazasi, ustuni va bezagi metrda yozilgan, `carved.ts` shundan devor yasaydi
- `src/world/survey.ts`: ko'cha panoramasiga qarab belgilangan haqiqiy binolar: joyi, fasad turi, rangi, kerak bo'lsa balandligi. Yangi bino qo'shish uchun shu ro'yxatga bitta qator yoziladi. Panorama rasmlari o'yinga olinmaydi

## Do'stlar bilan poyga serveri

Server kartalarni xonadagilarga tarqatadi, xolos: poyga qoidalarini bilmaydi va hech narsa saqlamaydi. Cloudflare'ning bepul tarifiga mo'ljallangan.

```
cd server && npm install
npx wrangler login    # brauzerda ruxsat so'raydi
VITE_FRIENDS_HOME=https://<manzil> npm --prefix .. run build
npm run deploy
```

`VITE_FRIENDS_HOME` serverning manzili, u o'yin ichiga yoziladi. Manzilsiz qurilgan o'yinda do'stlar bilan poyga o'chiq turadi (claude.ai sahifasidan tashqari, u yerda aloqani sahifaning o'zi beradi).

Trassa, mashina fizikasi yoki karta o'zgarsa, `src/friends/card.ts` dagi `VERSION` ni oshiring: har xil versiyadagi o'yinlar birga poyga qila olmaydi.

## Xarita

© OpenStreetMap contributors, ODbL. Ma'lumot Overture Maps 2026-12-16 nashridan olingan. Xaritani qayta yasash, shu tartibda:

```
python tools/fetch-map.py <xom>
python tools/bake-city.py <xom> <natija>
python tools/bake-venues.py <xom> <natija>
node tools/bake-roadside.mjs <natija>
node tools/pack-city.mjs <natija>         # public/map/ ga joylaydi
```

Xaritada yo'q, panoramalarga qarab qo'shilgan narsalar `tools/bake-city.py` ichida: `WIDER` (qatorlar soni), `PAINTED` (ikki yo'nalish faqat chiziq bilan ajratilgan ko'chalar, qolganida beton ajratgich turadi), `FENCED` va `FENCES_LATER` (panjarali ko'chalar), `OPEN` (daraxt to'smaydigan joylar).

## Mashina modellari

Hamma 129 ta mashina, avtobus va yuk mashinasining modeli Sketchfab mualliflariniki, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) litsenziyasi bilan. Mualliflar ro'yxati va yangi mashina qo'shish yo'li: [docs/car-models.md](docs/car-models.md).
