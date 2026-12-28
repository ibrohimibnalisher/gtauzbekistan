# Toshkent Ko'chalari

Butun Toshkent bo'ylab mashina haydash, piyoda yurish va do'konlarga kirish haqidagi brauzer o'yini. Kod, ovozlar, shahar va odamlar o'zimizniki, mashina modellari tayyor olingan (pastda). Atamalar [GLOSSARY.md](GLOSSARY.md) da, qarorlar [docs/adr](docs/adr) da.

## Ishga tushirish

Node.js 22 yoki yangisi kerak.

```
npm install
npm run dev      # http://localhost:5173
npm test         # fizika, xarita, tirbandlik va o'yin yadrosi
npm run build    # tayyor o'yin dist/ papkasida
npm run single   # internet va serversiz ochiladigan fayl va yonidagi cars, map va people papkalari: release/
npm run exe      # Windows dasturi: release/exe/ (pastda)
npm run smoke    # tayyor o'yinni brauzerda sinaydi (Playwright kerak)
npm run smoke:phone  # xuddi shuni telefon ekranida, barmoqlar bilan
npm run smoke:race   # bitta poygani boshidan natijalarigacha o'ynaydi, kompyuterda va telefonda
npm run smoke:exam   # imtihon markazini sinaydi: nazariya, bitta mashq va haydash imtihoni, kompyuterda va telefonda
npm run smoke:story  # tayyor epizodlarni boshidan oxirigacha o'ynaydi, kompyuterda va telefonda
node dev/economy.mjs  # narx va mukofotlar bilan keyingi mashinagacha qancha haydashni taksi va poyga daromadini hisoblaydi
```

`dist/` ni istalgan oddiy veb-server beradi. Ikki marta bosib ochiladigan nusxa kerak bo'lsa, `npm run single` ni ishlating.

## Windows dasturi

`npm run exe` `dist/` ni yig'ib, Electron oynasiga joylaydi: `release/exe/Toshkent Kochalari-win32-x64/`. Buyruq Linuxda ham ishlaydi. O'sha papka to'liq ko'chiriladi, chunki `.exe` yonidagi fayllarsiz ochilmaydi. O'yin yangilanganda ikkita fayl o'zgaradi va birga almashtiriladi: `.exe` (ichida `app.asar` nazorat summasi bor) va `resources/app.asar` (Electron versiyasi o'sha bo'lsa).

- Dastur kuchli videokartani so'raydi. F11 butun ekran, Alt+F4 yopish.
- Saqlangan o'yin `%APPDATA%/Toshkent Kochalari` da turadi, brauzerdagisidan alohida.
- `"Toshkent Kochalari.exe" --check=<papka>` o'yinni o'zi ochib, ko'chada, markazning keng ko'chalarida, Sergelida va eng ko'p raqibli poygada haydab ko'radi, videokarta nomi, kadr tezligi, xatolar va rasmlarni papkaga yozadi va yopiladi. Saqlangan o'yinga tegmaydi.

## Tuzilishi

- `desktop/`: Windows dasturi: oynasi (`main.mjs`), yig'ish (`pack.mjs`), belgisi
- `src/sim.ts`: o'yin yadrosi, ekransiz ishlaydi
- `src/car/`: mashina ma'lumotlari, fizikasi, modeli va shikast ko'rinishi (`damage.ts`)
- `src/career/`: pul, jarima, daraja, garaj va ijara qoidalari, narxlar (`rules.ts`), saqlash
- `src/checkpoint-view.ts`: kamera va radar ustunlari, chaqnashi
- `src/patrol.ts`, `src/pursuit.ts`, `src/patrol-view.ts`: patrul nimani ko'radi, qanday to'xtatadi, inspektorning oynaga kelishi, qochganni ikki mashina bilan quvish, chizilishi
- `src/modes/`: haydash ustiga qo'shiladigan rejimlar uchun umumiy ulanish joyi
- `src/taxi/`, `src/taxi-scene.ts`, `src/ui/taxi-*.ts`: taksi va yetkazib berish qoidalari (`rules.ts`), bekatlar, reyting, yo'lovchi ko'rinishi, buyurtma kartasi va xizmatlar oynasi
- `src/race/`, `src/race-view.ts`, `src/ui/race-*.ts`: poyga: trassalar (`tracks.json`, ularni `tools/bake-tracks.mjs` xaritadan yasaydi), raqiblar (`racer.ts`), aylana hisobi va natijalar (`race.ts`), mukofot (`rules.ts`), darvoza va burilish taxtalari, oynalar
- `src/exam/`, `src/exam-view.ts`, `src/ui/exam-*.ts`: imtihon markazi: savollar (`questions.ts`, birinchi javob doim to'g'ri), nazariy imtihon (`theory.ts`), avtodrom chizmasi (`course.ts`), 15 mashqning qoidalari (`exercises.ts`), imtihon borishi (`yard.ts`), chegaralar va jarima ballari (`rules.ts`); yo'l belgilari `src/ui/road-signs.ts` da chiziladi
- `src/story/`, `src/story-scene.ts`, `src/ui/story-*.ts`: hikoya: epizodlar (`episodes/`, faqat ma'lumot), qahramonlar (`cast.ts`), epizodning borishi (`story.ts`), qarz va taksi parki (`record.ts`), qahramonlar va suhbat kamerasi, oynalar; ssenariy `docs/story.md` da
- `src/places.ts`, `src/place-view.ts`, `src/place-kinds.ts`: yo'l bo'yidagi shoxobcha, ustaxona va avtosalon joylari, binolari, belgilari va tugmalari
- `src/ui/showroom.ts`, `src/car-pictures.ts`: avtosalon jadvali va undagi mashina rasmlari
- `src/ui/paint-row.ts`: bosh menyuda mashinani bo'yash
- `src/texts/`: har bo'limning uch tildagi matni
- `src/weather.ts`, `src/world/rainfall.ts`: ob-havo turlari, haqiqiy Toshkent ob-havosini olish ([Open-Meteo](https://open-meteo.com/), CC BY 4.0), yomg'ir va qor
- `src/world/`: xarita, yo'l topish, shahar, yorug'lik, svetoforlar
- `src/traffic.ts`, `src/world/lanes.ts`, `src/traffic-view.ts`: tirbandlik qoidalari (chorrahada navbat, to'siqni aylanib o'tish, to'qnashuvdan keyingi sirpanish), har ko'chaning o'z tomonidagi qatorlari va chizilishi
- `src/parked.ts`: avtoturargohlardagi chizilgan joylarda turgan bo'sh mashinalar
- `src/bump.ts`, `src/car/crushed.ts`, `src/crash-view.ts`: to'qnashuv zarbasi, tirbandlik mashinalarining ezilishi, oyna va plastik parchalari, uchqun
- `src/game.ts`, `src/ui/`, `src/audio.ts`, `src/input.ts`: ekran, menyu, ovoz, boshqaruv
- `src/touch.ts`, `src/ui/touch-pads.ts`, `src/ui/touch.css`: telefon uchun rul va pedallar, ekran joylashuvi; telefonda yengil grafika `src/game.ts` dagi `PHONE` va `SIGHT` da
- `src/car/catalog.ts`: hamma mashinalar ro'yxati, nomi, narxi va kuchi; o'lchamlari `measured.json` da
- `src/car/ready.ts`, `public/cars/`: tayyor modellar, har biri kerak bo'lganda yuklanadi; `src/car/cockpit.ts` salonsiz modelga oddiy haydovchi joyini qo'yadi
- `tools/cars/`: yuklab olingan modellarni qismlarga ajratib, `public/cars/` ga joylaydi
- `src/walk/`: mashinadan tushish, piyoda yurish (`walker.ts`), boshqa mashinani ochib o'tirish va haydovchisining tushishi (`boarding.ts`), bino ichi (`room.ts`), sotiladigan narsalar (`goods.ts`) va chizilishi
- `src/world/town.ts`, `src/world/squares.ts`: shahar bo'laklarini o'yinchi atrofida yuklash
- `src/world/venues.ts`, `src/world/shopfronts.ts`: haqiqiy do'kon va kafelar, ularning peshtaxtasi
- `src/world/landmarks.ts`: mashhur binolar
- `src/world/centre.ts`, `src/world/carved.ts`: xiyobon atrofidagi alohida modellangan binolar: har devorning derazasi, ustuni va bezagi metrda yozilgan, `carved.ts` shundan devor yasaydi
- `src/world/survey.ts`: ko'cha panoramasiga qarab belgilangan haqiqiy binolar: joyi, fasad turi, rangi, kerak bo'lsa balandligi. Yangi bino qo'shish uchun shu ro'yxatga bitta qator yoziladi. Panorama rasmlari o'yinga olinmaydi

## Xarita

© OpenStreetMap contributors, ODbL. Ma'lumot Overture Maps 2026-12-16 nashridan olingan. Xaritani qayta yasash, shu tartibda:

```
python tools/fetch-map.py <xom>
python tools/fetch-canopy.py <xom> <121322232.tif>
python tools/bake-city.py <xom> <natija>
python tools/bake-venues.py <xom> <natija>
node tools/bake-roadside.mjs <natija>
node tools/pack-city.mjs <natija>         # public/map/ ga joylaydi
```

Xaritada yo'q, panoramalarga qarab qo'shilgan narsalar `tools/bake-city.py` ichida: `WIDER` (qatorlar soni), `PAINTED` (ikki yo'nalish faqat chiziq bilan ajratilgan ko'chalar, qolganida beton ajratgich turadi), `FENCED` va `FENCES_LATER` (panjarali ko'chalar), `OPEN` (daraxt to'smaydigan joylar).

Daraxtlar: joyi va bo'yi Meta va World Resources Institute'ning daraxt balandligi xaritasidan (© Meta, World Resources Institute, CC BY 4.0; rasmlari taxminan 2016-2019-yillarniki). `tools/fetch-canopy.py` undan har bir daraxt uchini topadi, `tools/bake-city.py` dagi `Canopy` ularni yo'l, uy va ko'prikdan chetga suradi. Shu xaritadan keyin ekilgan yosh ko'chatlar (`young`) ko'cha bo'ylab bo'sh joylarga qo'yiladi. Xaritada daraxt `tur + 5 * bo'yi (m)` deb yoziladi.

Chiroqlar: `MIDDLE` panoramada chirog'i o'rtadagi ajratgichda turgan ko'chalar. Tor ko'chalarda beton ustundan ustunga simlar tortilgan (`src/world/props.ts`).

Mahallalar: zich qurilgan hovlili uylarni `quarter()` topadi. U tor ko'chaning asfaltini devorgacha yetkazadi, hovlilarni ko'cha tomondan devor va darvoza bilan yopadi, ichkaridagi past xonalarni qo'shadi (`walls` va `court` maydonlari). Devorni o'yinda `src/world/city.ts` ichidagi `yardWall` chizadi. Hastimom atrofidagi yangi g'ishtin uylar `src/world/quarter.ts` ichida.

Qatorlar: `tools/fetch-lanes.py` OpenStreetMap'dan har bir ko'chaning haqiqiy qatorlar sonini olib `tools/lanes.json` ga yozadi; `tools/bake-city.py` bir-biriga juda yaqin chizilgan qarama-qarshi yo'llarni qatorlari sig'adigan qilib suradi.

Ko'priklar: `tools/heights.py` har bir ko'chaning yerdan balandligini hisoblaydi (ko'prik +6,2 m, yer osti yo'li −5,6 m), `src/world/decks.ts` qoidalar uchun, `src/world/viaduct.ts` ko'rinishi uchun. Yandexda buzilgan mahallalar `tools/byhand.py` dagi `EMPTY` da.

Temir yo'l: `tools/railways.py` yerdagi relslarni va metroning ko'prigini (yo'l qismi, ustunlar, bekatlar) hisoblaydi, `src/world/railway.ts` chizadi.

## Mashina modellari

Hamma 129 ta mashina, avtobus va yuk mashinasining modeli Sketchfab mualliflariniki, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) litsenziyasi bilan. Mualliflar ro'yxati va yangi mashina qo'shish yo'li: [docs/car-models.md](docs/car-models.md).
