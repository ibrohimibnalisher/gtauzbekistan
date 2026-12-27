# Rejimlar yadroga bitta joydan ulanadi

Taksi, keyin poyga va hikoya haydash ustiga qo'shiladi. Har biri `src/modes/mode.ts` dagi `Mode` ni bajaradi: buyruq oladi, har qadamda mashina nima qilganini ko'radi, voqealar qaytaradi. Yadro (`src/sim.ts`) rejim qoidalarini bilmaydi, rejim esa mashina va tirbandlikni o'zgartira olmaydi, faqat navigatorni boshqaradi. Shuning uchun yangi rejim `src/modes/modes.ts` ga qo'shiladi, haydash kodi o'zgarmaydi.
