# Odam modellari va harakatlari

O'yindagi hamma odam (o'yinchi, yo'lovchilar, sotuvchilar, hikoya qahramonlari, inspektor) `src/person.ts` dagi `Person` orqali chiziladi. Tashqi ko'rinishi asl Tashkent Drive'dagidek realistik, lekin undan hech qanday fayl olinmagan.

- **Modellar**: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT litsenziyasi (`public/people/LICENSE.txt`). 19 kishi, ro'yxati `tools/people/list.json` da. GLB nusxalari: huggingface.co/datasets/codepawl/rocketbox-avatars-glb, `engine/` papkasi.
- **Harakatlar**: [CMU Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/), erkin foydalanish mumkin, lekin yozuvlarning o'zini sotib bo'lmaydi. GLB nusxalari: huggingface.co/datasets/codepawl/cmu-mocap-glb, `skeleton/` papkasi: 07_01 (yurish), 07_12 (tez yurish), 16_55 (yugurish), 40_10 (turish).

## Qayta yasash

```
python tools/people/pack.py <Rocketbox .glb papkasi> [ism ...]        # public/people/*.js
python tools/people/moves.py <Rocketbox .glb papkasi> <CMU papkasi>   # src/people/moves.json
```

`pack.py` hammani bitta umumiy holatga keltiradi va suyaklarni 22 taga kamaytiradi, shuning uchun bir harakat hammaga to'g'ri keladi. Kiyim rasmining alfa kanali palto qayerda ekanini aytadi, rangini o'yin o'zi beradi (`Look.coat`).

Odam qo'shish: `list.json` ga qator, `src/people/ready.ts` dagi `Body` ga ism, `pack.py`. Ko'rish: `npm run dev`, keyin `/dev/people.html` va konsolda `shot([...])`.

O'yin bilan birga `people` papkasi ham kerak (`cars` va `map` kabi). Har bir fayl 230-530 KB va birinchi marta kerak bo'lganda yuklanadi; o'yinchiniki o'yin ochilishida.
