# Dizayn tizimi — «DalilBox / Trustful Digital Protection»

## Ranglar

Ranglar `app/globals.css` faylida, `@theme` ichida belgilangan:

| Token | Qiymat | Qayerda ishlatiladi |
|---|---|---|
| navy | #10162F | Hero foni |
| indigo | #25205A | Hero gradienti |
| primary | #7354F5 | Asosiy tugmalar, faol holat |
| primary-soft | #A18BFA | Urg‘ular |
| tint | #F1EEFE | Faol menyu, ikonka foni |
| bg | #F6F7FC (qorong‘i: #0B1020) | Sahifa foni |
| surface | #FFFFFF (qorong‘i: #141B2F) | Kartalar |
| ink | #18203D (qorong‘i: #E6E9F5) | Asosiy matn |
| muted | #64708B | Ikkinchi darajali matn |
| line | #E7EAF2 | Chegaralar |
| success / warning / danger | #16845C / #8F6112 / #C24155 (qorong‘ida ochroq) | Holat belgilari (har doim ikonka va matn bilan) |

## Rang rejimlari: Avtomatik, Yorug‘, Qorong‘i

**Qanday ishlaydi:**
- Tanlagich to‘rt joyda bor:
  - ochiq sayt header’ida (640px dan katta ekranda);
  - mobil menyuda;
  - admin panelining yuqori qismida va mobil menyusida;
  - `/admin/sozlamalar` → «Ko‘rinish» bo‘limida.
- **Avtomatik** qurilmaning `prefers-color-scheme` sozlamasiga ergashadi va u o‘zgarsa, sahifa darhol almashadi. Bu standart rejim.
- Tanlov `localStorage`da `dalilbox:theme` kaliti bilan saqlanadi. U ochiq sayt va admin uchun umumiy, boshqa oynalar bilan ham sinxronlanadi.
- **Oq «chaqnash» yo‘q.** `<head>` ichidagi sinxron skript `<html data-theme>` ni sahifa chizilishidan oldin qo‘yadi (Next.js «Preventing flash before hydration» tavsiyasi). M02 testi buni JavaScript bundle’larini bloklab tekshiradi.
- **Chop etish:** qorong‘i rejim faqat ekranda ishlaydi. Chop etilganda hujjat doim yorug‘ chiqadi (M04).

**Rang tokenlari:**
- Fon sifatida ishlatiladigan ranglar (`primary`, `success-solid`, `danger-solid`) ikkala rejimda bir xil, shuning uchun ustidagi oq matn kontrasti saqlanadi.
- Matn va yengil fon ranglari rejimga qarab almashadi.
- Qorong‘i fonda binafsha **havola matni** ochroq tusga (`primary-soft`) o‘tadi.

**Kontrast (WCAG formulasi bilan hisoblangan):**

| Juftlik | Yorug‘ | Qorong‘i |
|---|---|---|
| Asosiy matn / karta | 16.0 | 14.1 |
| Ikkinchi matn | 4.64 | 6.87 |
| Havola | 4.87 | 6.18 |
| Ogohlantirish matni / foni | 4.89 (avval 3.64 edi — tuzatildi) | 8.22 |
| Xato matni / foni | — | 7.02 |
| Oq matn / asosiy tugma | 4.87 | 4.87 |

Hammasi ≥ 4.5:1.

## Tipografiya

- **Shrift:** Inter (`latin`, `latin-ext`, `cyrillic`) — next/font orqali o‘z saytimizdan beriladi.
- **PDF:** DejaVu Sans, o‘zbek lotin va kirill harflari uchun sinalgan.
- **Sarlavhalar:**
  - hero: 32 / 44 / 52 px;
  - bo‘lim sarlavhasi: 24–32 px.
- **Asosiy matn:** 14–16 px, satr balandligi 1.5.
- **Formalar:** kiritish maydonlarida shrift 16 px, iOS sahifani kattalashtirmasligi uchun.

## O‘lchamlar va joylashuv

- Kontent kengligi: eng ko‘pi 1220 px.
- Bo‘shliqlar 8 px ritmida.
- Burchaklar radiusi: 12–16 px.
- Soyalar yengil: `shadow-card` va `shadow-lift`.
- Ustunlar soni:
  - telefon — 1 ustun;
  - planshet — 2 ustun;
  - desktop — 3–4 ustun;
  - asosiy kontent va yon panel nisbati 8 : 4.

## Komponentlar

| Komponent | Fayl | Tafsilot |
|---|---|---|
| Tugmalar | `components/ui/basic.tsx` | Turlari: primary, secondary, outline, ghost, danger. Holatlari: loading, disabled. Balandligi kamida 44 px |
| Kartalar, belgilar, ogohlantirishlar | `components/ui/basic.tsx` | Card, Badge (har doim ikonka va matn bilan), Callout, EmptyState, Skeleton, PageHeader, Breadcrumbs |
| Formalar | `components/ui/form.tsx` | Input, Textarea, Select, Checkbox, Switch, FileDrop. Har birida label, xato va yordamchi matn bor |
| Oynalar va navigatsiya | `components/ui/overlay.tsx` | Native `<dialog>` (fokusni ushlab turadi, Esc bilan yopiladi), tasdiqlash oynasi, toast, Tabs, Stepper |

## Har bir sahifadagi holatlar

Har sahifada quyidagi holatlar mavjud:

- yuklanmoqda (skeleton);
- bo‘sh holat;
- validatsiya xatosi;
- xotira xatosi;
- muvaffaqiyat.

Muvaffaqiyat haqidagi toast faqat yozish haqiqatan tugagandan keyin chiqadi.

## Animatsiya

- Hero va kartalar: 200–300 ms.
- Ustiga olib borilganda karta 2 px ko‘tariladi.
- Tugmalar: 150 ms.
- `prefers-reduced-motion` hurmat qilinadi. Bundan tashqari, admin sozlamalarida «Animatsiyani kamaytirish» tugmasi bor.

## Responsive (haqiqatda tekshirilgan)

- **Gorizontal siljish testi:** 20 ta marshrut × 9 ta kenglik (320, 360, 375, 390, 430, 768, 1024, 1280, 1440). Gorizontal siljish yo‘q — Playwright testi «Q01–Q02».
- **Skrinshotlar:** [evidence/screenshots/](evidence/screenshots/).
