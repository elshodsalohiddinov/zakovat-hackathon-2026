// Har bir holat uchun kiritish maydonlari. Maydonlar kodda belgilanadi; holat matnlari esa admin demoda tahrirlanadi.

export interface FormField {
  key: string;
  label: string;
  type: "text" | "textarea" | "amount" | "date" | "select";
  required?: boolean;
  options?: string[];
  helper?: string;
  placeholder?: string;
  /** Matn xavf qoidalari bilan tekshiriladi. */
  analyze?: boolean;
  /** Maydon havola sifatida tuzilishi bo'yicha tekshiriladi. */
  urlCheck?: boolean;
  /** Ish kartasidagi qaysi asosiy maydonga yoziladi. */
  map?: "amount" | "purchaseDate" | "sellerName" | "sellerContact" | "description";
  /** Sana maydoni bo'lsa, voqealar ketma-ketligiga shu sarlavha bilan qo'shiladi. */
  eventTitle?: string;
  /** Sana o'tgan bo'lsa, eslatma chiqariladi. */
  deadline?: boolean;
  /** "E'londa / Amalda" solishtiruvining qaysi tomoni. */
  compareSide?: "promised" | "actual";
}

const PLATFORMS = ["Telegram", "Instagram", "SMS", "Sayt", "Boshqa"];

export const SCENARIO_FORMS: Record<string, FormField[]> = {
  "soxta-dokon": [
    { key: "url", label: "Do‘kon sayti yoki sahifa manzili", type: "text", required: true, urlCheck: true, placeholder: "https://...", helper: "Manzil ochilmaydi, faqat yozilishi tahlil qilinadi." },
    { key: "seller", label: "Sotuvchi yoki do‘kon nomi", type: "text", required: true, map: "sellerName" },
    { key: "contact", label: "Aloqa yo‘li", type: "text", map: "sellerContact", placeholder: "Masalan: Telegram akkaunt" },
    { key: "prepay", label: "Oldindan to‘lov sharti", type: "select", required: true, options: ["100% oldindan to‘lov", "Qisman oldindan to‘lov", "Olgandan keyin to‘lash", "Aniq emas"] },
    { key: "amount", label: "Narx (UZS)", type: "amount", map: "amount" },
    { key: "messages", label: "Sotuvchi yozgan xabarlar (ixtiyoriy)", type: "textarea", analyze: true, map: "description" },
  ],
  "mahsulot-kelmadi": [
    { key: "product", label: "Mahsulot nomi", type: "text", required: true },
    { key: "seller", label: "Sotuvchi nomi yoki kanali", type: "text", required: true, map: "sellerName" },
    { key: "orderDate", label: "Buyurtma va to‘lov sanasi", type: "date", required: true, map: "purchaseDate", eventTitle: "Buyurtma berildi va to‘lov qilindi" },
    { key: "amount", label: "To‘langan summa (UZS)", type: "amount", required: true, map: "amount" },
    { key: "promisedDate", label: "Va’da qilingan yetkazish sanasi", type: "date", eventTitle: "Va’da qilingan yetkazish sanasi", deadline: true },
    { key: "lastContactDate", label: "Sotuvchining oxirgi javobi sanasi", type: "date", eventTitle: "Sotuvchining oxirgi javobi" },
    { key: "deliveryStatus", label: "Yetkazish holati", type: "select", required: true, options: ["Umuman kelmadi", "Kuzatuv raqami berilgan, lekin harakat yo‘q", "Sotuvchi javob bermayapti", "Boshqa"] },
    { key: "story", label: "Nima bo‘lganini qisqacha yozing", type: "textarea", required: true, map: "description", analyze: true },
  ],
  "ijtimoiy-tarmoq": [
    { key: "platform", label: "Platforma", type: "select", required: true, options: PLATFORMS },
    { key: "message", label: "Kelgan xabar matni", type: "textarea", required: true, analyze: true, map: "description", helper: "Xabarni nusxalab qo‘ying. Matn serverga yuborilmaydi." },
    { key: "asked", label: "Sizdan nima so‘raldi?", type: "text", analyze: true, placeholder: "Masalan: pul, kod, havolani bosish" },
    { key: "account", label: "Akkaunt nomi (ixtiyoriy)", type: "text", map: "sellerName", helper: "Bu ma’lumot faqat qurilmangizda saqlanadi." },
    { key: "messageDate", label: "Xabar kelgan sana", type: "date", eventTitle: "Shubhali xabar keldi" },
  ],
  "soxta-bank-xabari": [
    { key: "message", label: "Xabar matni yoki qo‘ng‘iroq mazmuni", type: "textarea", required: true, analyze: true, map: "description" },
    { key: "senderType", label: "Kim sifatida tanishtirdi?", type: "select", required: true, options: ["Bank xodimi", "Xavfsizlik xizmati", "Davlat idorasi", "Noma’lum"] },
    { key: "asked", label: "Qanday kod yoki ma’lumot so‘raldi?", type: "text", analyze: true, placeholder: "Masalan: SMS kod, karta raqami" },
    { key: "shared", label: "Ma’lumot berib qo‘ydingizmi?", type: "select", required: true, options: ["Yo‘q", "Ha, kodni aytdim", "Ha, karta ma’lumotini berdim", "Aniq emas"] },
    { key: "messageDate", label: "Sana", type: "date", eventTitle: "Soxta bank xabari keldi" },
  ],
  "kuryer-xabari": [
    { key: "message", label: "Xabar matni", type: "textarea", required: true, analyze: true, map: "description" },
    { key: "claim", label: "Qaysi xizmat nomidan yozilgan?", type: "text", map: "sellerName", placeholder: "Xabarda ko‘rsatilgan nom" },
    { key: "link", label: "Xabardagi havola (ixtiyoriy)", type: "text", urlCheck: true, placeholder: "https://..." },
    { key: "extraFee", label: "Qo‘shimcha to‘lov so‘raldimi?", type: "select", required: true, options: ["Ha", "Yo‘q", "Aniq emas"] },
    { key: "expecting", label: "Haqiqatan jo‘natma kutyapsizmi?", type: "select", required: true, options: ["Ha", "Yo‘q"] },
    { key: "messageDate", label: "Xabar kelgan sana", type: "date", eventTitle: "Yetkazib berish haqida xabar keldi" },
  ],
  "sifatsiz-mahsulot": [
    { key: "seller", label: "Sotuvchi nomi", type: "text", required: true, map: "sellerName" },
    { key: "ordered", label: "E’londa nima va’da qilingan edi?", type: "textarea", required: true, compareSide: "promised" },
    { key: "received", label: "Amalda nima keldi?", type: "textarea", required: true, compareSide: "actual" },
    { key: "differences", label: "Asosiy farqlar", type: "textarea", required: true, map: "description" },
    { key: "orderDate", label: "Buyurtma sanasi", type: "date", map: "purchaseDate", eventTitle: "Buyurtma berildi" },
    { key: "receivedDate", label: "Mahsulot kelgan sana", type: "date", required: true, eventTitle: "Mahsulot qabul qilindi" },
    { key: "amount", label: "To‘langan summa (UZS)", type: "amount", map: "amount" },
  ],
  "refund-muammo": [
    { key: "seller", label: "Sotuvchi yoki platforma nomi", type: "text", required: true, map: "sellerName" },
    { key: "purchaseDate", label: "Xarid sanasi", type: "date", required: true, map: "purchaseDate", eventTitle: "Xarid qilindi" },
    { key: "requestDate", label: "Qaytarishni so‘ragan sana", type: "date", required: true, eventTitle: "Pulni qaytarish so‘raldi" },
    { key: "promiseDate", label: "Va’da qilingan qaytarish sanasi", type: "date", eventTitle: "Va’da qilingan qaytarish sanasi", deadline: true },
    { key: "paymentType", label: "To‘lov turi", type: "select", required: true, options: ["Bank kartasi", "To‘lov ilovasi", "Naqd", "Boshqa"] },
    { key: "amount", label: "Qaytarilishi kerak bo‘lgan summa (UZS)", type: "amount", required: true, map: "amount" },
    { key: "promise", label: "Sizga qanday va’da berildi?", type: "textarea" },
    { key: "story", label: "Javoblar va holat bayoni", type: "textarea", required: true, map: "description", analyze: true },
  ],
  "soxta-taklif": [
    { key: "offer", label: "Taklif matni", type: "textarea", required: true, analyze: true, map: "description" },
    { key: "from", label: "Kimdan kelgan?", type: "text", map: "sellerName", placeholder: "Kanal, akkaunt yoki tashkilot nomi" },
    { key: "asked", label: "Oldindan nima so‘raldi?", type: "text", analyze: true, placeholder: "Masalan: to‘lov, pasport, karta ma’lumoti" },
    { key: "amount", label: "So‘ralgan summa (UZS, ixtiyoriy)", type: "amount", map: "amount" },
    { key: "offerDate", label: "Taklif kelgan sana", type: "date", eventTitle: "Taklif keldi" },
  ],
};

export const GENERIC_FORM: FormField[] = [
  { key: "story", label: "Nima bo‘lganini yozing", type: "textarea", required: true, analyze: true, map: "description" },
  { key: "seller", label: "Qarshi tomon nomi (ixtiyoriy)", type: "text", map: "sellerName" },
  { key: "amount", label: "Summa (UZS, ixtiyoriy)", type: "amount", map: "amount" },
  { key: "eventDate", label: "Voqea sanasi", type: "date", eventTitle: "Voqea sodir bo‘ldi" },
];

export function formFor(slug: string): FormField[] {
  return SCENARIO_FORMS[slug] ?? GENERIC_FORM;
}
