# Toshkent Ko'chalari

Toshkent markazida mashina haydash haqidagi brauzer o'yini. Modellar, ovozlar va kod o'zimizniki. Atamalar [GLOSSARY.md](GLOSSARY.md) da, qarorlar [docs/adr](docs/adr) da.

## Ishga tushirish

Node.js 22 yoki yangisi kerak.

```
npm install
npm run dev      # http://localhost:5173
npm test         # fizika, xarita, tirbandlik va o'yin yadrosi
npm run build    # tayyor o'yin dist/ papkasida
npm run single   # internet va serversiz ochiladigan bitta fayl: release/
npm run smoke    # tayyor o'yinni brauzerda sinaydi (Playwright kerak)
node dev/economy.mjs  # narx va mukofotlar bilan keyingi mashinagacha qancha haydashni hisoblaydi
```

`dist/` ni istalgan oddiy veb-server beradi. Ikki marta bosib ochiladigan nusxa kerak bo'lsa, `npm run single` ni ishlating.

## Tuzilishi

- `src/sim.ts`: o'yin yadrosi, ekransiz ishlaydi
- `src/car/`: mashina ma'lumotlari, fizikasi, modeli va shikast ko'rinishi (`damage.ts`)
- `src/career/`: pul, jarima, daraja va garaj qoidalari, narxlar (`rules.ts`), saqlash
- `src/checkpoint-view.ts`: kamera va radar ustunlari, chaqnashi
- `src/patrol.ts`, `src/pursuit.ts`, `src/patrol-view.ts`: patrul nimani ko'radi, qanday to'xtatadi va quvadi, chizilishi
- `src/places.ts`, `src/place-view.ts`, `src/place-kinds.ts`: yo'l bo'yidagi shoxobcha, ustaxona va avtosalon joylari, binolari, belgilari va tugmalari
- `src/ui/showroom.ts`, `src/car-pictures.ts`: avtosalon jadvali va undagi mashina rasmlari
- `src/ui/paint-row.ts`: bosh menyuda mashinani bo'yash
- `src/texts/`: har bo'limning uch tildagi matni
- `src/world/`: xarita, yo'l topish, shahar, yorug'lik, svetoforlar
- `src/traffic.ts`, `src/traffic-view.ts`: tirbandlik qoidalari va chizilishi
- `src/game.ts`, `src/ui/`, `src/audio.ts`, `src/input.ts`: ekran, menyu, ovoz, boshqaruv
- `tools/`: xaritani yuklab olish va `public/tashkent-center.json` ga aylantirish

## Xarita

© OpenStreetMap contributors, ODbL. Ma'lumot Overture Maps 2026-12-16 nashridan olingan.
