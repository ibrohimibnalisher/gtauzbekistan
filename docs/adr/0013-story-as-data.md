# Epizod koddan alohida turadigan ma'lumot, qarz esa qadamdan hisoblanadi

Epizod qadamlar ro'yxati: suhbat, haydash, piyoda borish, yo'lovchi tashish, kassaga kirim-chiqim, haydovchi olish (`src/story/script.ts`). Epizodlarning o'zi `src/story/episodes/` da va ularda kod yo'q, shuning uchun yangi epizod qo'shish uchun `story.ts` ga tegish shart emas.

Saqlashda faqat ikkita son turadi: nechta epizod tugagan va keyingisida qaysi qadamga yetilgan (format 11). Qarz, kassa, taksi parki, mashina va turgan joyi shu sonlardan hisoblanadi (`src/story/record.ts`). Ular alohida saqlansa, bir-biriga to'g'ri kelmay qolishi mumkin edi. Buning narxi: chiqib bo'lgan epizodning qadamlari o'zgarsa, eski saqlashdagi qadam boshqa joyni ko'rsatishi mumkin.

Hikoya poyga kabi karyerani to'xtatadi: mashina qarzga beriladi, jarima, yoqilg'i va shikast hisoblanmaydi. Farqi shuki, u ochiq shaharda, tirbandlik orasida o'tadi. Hikoyadagi qarz va kassa o'yinchining pulidan alohida, aks holda boy o'yinchi uchun birinchi ulushning ma'nosi qolmasdi. O'yinchining puliga ikki narsa o'tadi: epizod mukofoti (bir marta) va taksi parkining har o'yin kunidagi tushumi.

4-epizoddagi ta'qibchi (`tail`) alohida haydovchi emas: u tirbandlikdagi oddiy mashina, faqat patrul kabi o'yinchining yo'lini izlaydi va tezligi cheklangan (`pace`). Shuning uchun u devordan o'tmaydi va boshqa mashinalarni aylanib o'tadi. Patrulning o'zi ishlatilmadi, chunki u jarima va to'xtatish bilan bog'langan.

8-epizoddagi poyga alohida rejim bo'lib boshlanmaydi: hikoya `Race` obyektini o'zi yuritadi (`stage`, `clear`). Shuning uchun poyga qoidalari bitta joyda qoladi, mukofot va rekord esa yozilmaydi, chunki mashina va raqiblarni hikoya tanlaydi. 9-epizoddagi yoqilg'i mashinaning haqiqiy bakiga bog'lanmagan: bak yo'l uzunligidan 35% ko'proqqa yetadi, shunda uni har qanday start nuqtasidan tejab yetish mumkin.
