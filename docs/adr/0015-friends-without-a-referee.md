# Do'stlar bilan poygada hakam-server yo'q

Har o'yinchining o'yini faqat o'z mashinasini hisoblaydi va boshqalarga bitta to'liq karta yuborib turadi: kimligi, mashinasi, qayerdaligi, aylana vaqtlari (`src/friends/card.ts`). Server kartani o'qimaydi, faqat tarqatadi va kech kelganlar uchun oxirgisini eslab turadi. Karta doim to'liq bo'lgani uchun yo'qolgan xabar keyingisi bilan tuzaladi, uzilib qaytgan o'yinchiga alohida narsa kerak emas.

Hamma bir xil natijani ko'radi, chunki natija hamma biladigan aylana vaqtlaridan hisoblanadi. Start bir vaqtda bo'lishi uchun o'yinlar soatlari orasidagi farqni ikki tomonning eng tez yetgan xabarlaridan topadi (`src/friends/party.ts`). Xonani ochgan odam **Boshlovchi**; u chiqsa, navbatdagisi rejani davom ettiradi.

Poygani serverda hisoblash aldashni qiyinlashtirardi, lekin har xonaga doimiy ishlaydigan pullik server kerak bo'lardi. Bu do'stlar o'yini, reyting jadvali yo'q, shuning uchun aldashdan himoya yo'q. Ochiq reyting qo'shilsa, bu qaror qayta ko'riladi.

To'qnashuvni ham har kim o'zi uchun hisoblaydi, do'stning mashinasi esa oxirgi xabardan ko'pi bilan 0,4 soniya oldinga taxmin qilinadi. Shu sabab aloqa yomon bo'lsa, ikki o'yinchi bitta urilishni biroz boshqacha ko'rishi mumkin.
