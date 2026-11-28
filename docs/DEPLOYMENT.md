# Deploy (Vercel)

**Holat: deploy qilinmagan.** Buning uchun jamoa a’zosining Vercel akkaunti va alohida ruxsati kerak. Bu hujjat — qadamlar ro‘yxati, bajarilgan ish haqidagi hisobot emas.

## Talablar

- Node.js 20 yoki undan yangi. Vercel o‘zi tanlaydi.
- Muhit o‘zgaruvchilari: **kerak emas.** MVP hech qanday kalit ishlatmaydi.
- Build buyrug‘i: `npm run build`. Next.js avtomatik aniqlanadi.

## 1-usul: GitHub orqali (tavsiya etiladi)

1. Kodni push qiling: `git push origin main`.
2. vercel.com → **Add New Project** → **Import Git Repository** → `zakovat-hackathon-2026`.
   - Repozitoriy private bo‘lsa, Vercel GitHub ilovasiga shu repoga ruxsat bering.
3. Framework: **Next.js**. Sozlamalarni o‘zgartirmasdan **Deploy** tugmasini bosing.
4. Berilgan `https://<nom>.vercel.app` manzilini oling.

## 2-usul: CLI orqali

```bash
npx vercel login      # foydalanuvchi o‘zi login qiladi
npx vercel            # preview
npx vercel --prod     # production
```

## Deploydan keyin tekshirish

Brauzerning **inkognito** oynasida quyidagilarni bajaring:

- [ ] `/`, `/tekshiruv`, `/holatlar`, `/dalillar/yangi`, `/murojaat`, `/admin` sahifalari ochiladi.
- [ ] Namuna holat → ishni saqlash → sahifani yangilash → ish joyida turibdi.
- [ ] Murojaat → PDF yuklab olinadi, o‘zbekcha harflar to‘g‘ri chiqadi.
- [ ] `/admin/integratsiyalar` → «Joylashtirish» qatori «ONLAYN: <domen>» ni ko‘rsatadi. PDF va QR sinovi «ISHLAYAPTI».
- [ ] Telefonda ochib ko‘ring: bosh sahifa va tekshiruv markazi.
- [ ] Haqiqiy URL ni README, MVP pasporti va topshiruv formasiga yozing.

## Muhim eslatmalar

- **Ma’lumotlar har bir domen uchun alohida.** Vercel domenidagi ma’lumotlar localhost'dagidan ajralgan, chunki IndexedDB har bir domen uchun alohida saqlanadi.
- **Hakamlar demosi:** demo boshlanishidan oldin `/admin/sozlamalar` → «Namuna ma’lumotlarni yuklash».
- **Sozlamalarni o‘zgartirmang:** Vercel'da Analytics yoki Speed Insights'ni yoqmang. Aks holda Maxfiylik sahifasidagi «kuzatuvchi yo‘q» degan gap noto‘g‘ri bo‘lib qoladi.
