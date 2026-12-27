# Toshkent Ko'chalari

Toshkent markazida mashina haydash haqidagi brauzer o'yini. Kod, ovozlar va ko'pchilik modellar o'zimizniki, to'rtta mashina modeli tayyor olingan (pastda). Atamalar [GLOSSARY.md](GLOSSARY.md) da, qarorlar [docs/adr](docs/adr) da.

## Ishga tushirish

Node.js 22 yoki yangisi kerak.

```
npm install
npm run dev      # http://localhost:5173
npm test         # fizika, xarita, tirbandlik va o'yin yadrosi
npm run build    # tayyor o'yin dist/ papkasida
npm run single   # internet va serversiz ochiladigan bitta fayl: release/
npm run smoke    # tayyor o'yinni brauzerda sinaydi (Playwright kerak)
npm run smoke:phone  # xuddi shuni telefon ekranida, barmoqlar bilan
node dev/economy.mjs  # narx va mukofotlar bilan keyingi mashinagacha qancha haydashni va taksi daromadini hisoblaydi
```

`dist/` ni istalgan oddiy veb-server beradi. Ikki marta bosib ochiladigan nusxa kerak bo'lsa, `npm run single` ni ishlating.

## Tuzilishi

- `src/sim.ts`: o'yin yadrosi, ekransiz ishlaydi
- `src/car/`: mashina ma'lumotlari, fizikasi, modeli va shikast ko'rinishi (`damage.ts`)
- `src/career/`: pul, jarima, daraja va garaj qoidalari, narxlar (`rules.ts`), saqlash
- `src/checkpoint-view.ts`: kamera va radar ustunlari, chaqnashi
- `src/patrol.ts`, `src/pursuit.ts`, `src/patrol-view.ts`: patrul nimani ko'radi, qanday to'xtatadi va quvadi, chizilishi
- `src/modes/`: haydash ustiga qo'shiladigan rejimlar uchun umumiy ulanish joyi
- `src/taxi/`, `src/taxi-scene.ts`, `src/ui/taxi-*.ts`: taksi va yetkazib berish qoidalari (`rules.ts`), bekatlar, reyting, yo'lovchi ko'rinishi, buyurtma kartasi va xizmatlar oynasi
- `src/places.ts`, `src/place-view.ts`, `src/place-kinds.ts`: yo'l bo'yidagi shoxobcha, ustaxona va avtosalon joylari, binolari, belgilari va tugmalari
- `src/ui/showroom.ts`, `src/car-pictures.ts`: avtosalon jadvali va undagi mashina rasmlari
- `src/ui/paint-row.ts`: bosh menyuda mashinani bo'yash
- `src/texts/`: har bo'limning uch tildagi matni
- `src/world/`: xarita, yo'l topish, shahar, yorug'lik, svetoforlar
- `src/traffic.ts`, `src/traffic-view.ts`: tirbandlik qoidalari va chizilishi
- `src/game.ts`, `src/ui/`, `src/audio.ts`, `src/input.ts`: ekran, menyu, ovoz, boshqaruv
- `src/touch.ts`, `src/ui/touch-pads.ts`, `src/ui/touch.css`: telefon uchun rul va pedallar, ekran joylashuvi; telefonda yengil grafika `src/game.ts` dagi `PHONE` va `SIGHT` da
- `src/car/baked.ts`: tayyor olingan modellarni `public/cars.json` dan o'qiydi
- `tools/cars/`: yuklab olingan modellarni qismlarga ajratib, `public/cars.json` ga joylaydi
- `tools/`: xaritani yuklab olish va `public/tashkent-center.json` ga aylantirish

## Xarita

© OpenStreetMap contributors, ODbL. Ma'lumot Overture Maps 2026-12-16 nashridan olingan.

## Mashina modellari

To'rtta mashinaning modeli Sketchfab mualliflariniki, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) litsenziyasi bilan. O'yin uchun o'zgartirilgan: belgilari va yozuvlari olingan, qismlarga ajratilgan, yengillashtirilgan.

| O'yinda | Asl nomi | Muallif | `tools/cars/sort.py` kutadigan fayl |
| --- | --- | --- | --- |
| Naqsh | [Daewoo - Nexia\Cielo](https://sketchfab.com/3d-models/90006f59fd594d2b95f1469f651491f1) | sMoKi (SevKa) | `nexia.glb` |
| Malibor | [Chevrolet Malibu Premier 2022](https://sketchfab.com/3d-models/55aa80115ee04aa79c802f3baf454326) | Type_S | `malibu.glb` |
| Damdor | [Chevrolet Damas](https://sketchfab.com/3d-models/70f8556e4b3840e7b975f0e000b54757) | own.guest | `damas1.glb` |
| Tikan | [Tico car](https://sketchfab.com/3d-models/d9c29cddd29847b49682be539fa79cfc) | Jamshidbek | `tico.glb` |

GLB fayllar Hugging Face'dagi `allenai/objaverse` to'plamidan olingan (fayl nomi havoladagi oxirgi kod) va repoda saqlanmaydi.
