import type { ComplaintTemplate, Faq, Feedback, Guide, LabTest, Source } from "@/types/domain";

const T = "2026-11-28T00:00:00.000Z";

// MUHIM: quyidagi manbalar veb-qidiruvda topilgan. Jamoa ularni o'zi ochib tekshirmaguncha holati "Tekshirilsin" bo'lib qoladi.
export const DEFAULT_SOURCES: Source[] = [
  {
    id: "src-digital-tools",
    title: "Kiberfiribgarlardan saqlanish uchun foydali raqamli vositalar",
    publisher: "Raqamli texnologiyalar vazirligi (gov.uz)",
    url: "https://gov.uz/en/digital/news/view/193805",
    category: "Rasmiy vositalar",
    status: "not-checked",
    note: "Havola va fayllarni tekshirish uchun davlat vositalari haqida. Jamoa sahifani ochib, mazmuni va sanasini tasdiqlashi kerak.",
  },
  {
    id: "src-cbu-fraud",
    title: "Firibgarlik holatlari bo‘yicha Markaziy bank ma’lumoti",
    publisher: "O‘zbekiston Respublikasi Markaziy banki (cbu.uz)",
    url: "https://cbu.uz/en/press_center/releases/4911207/",
    category: "Statistika",
    status: "not-checked",
    note: "Onlayn xarid va zararli fayllar bilan bog‘liq murojaatlar haqida. Raqamlarni kanvasga yozishdan oldin asl sahifadan tekshiring.",
  },
  {
    id: "src-kun-malware",
    title: "Zararli fayllar orqali firibgarlik bo‘yicha xabar (2026-yil noyabr)",
    publisher: "Kun.uz",
    url: "https://kun.uz/en/news/2026/11/16/malware-scams-cost-uzbekistanis-uzs-79-billion-since-january-60854",
    category: "Statistika",
    status: "not-checked",
    note: "Ikkilamchi manba (yangiliklar sayti). Birlamchi manba sifatida Markaziy bank sahifasiga qarang.",
  },
  {
    id: "src-kun-cyber",
    title: "Kiberjinoyatlar ulushi haqida IIV ma’lumoti (2026-yil oktabr)",
    publisher: "Kun.uz",
    url: "https://kun.uz/en/news/2026/10/08/around-90-of-cybercrimes-in-uzbekistan-are-carried-out-from-abroad-interior-ministry",
    category: "Statistika",
    status: "not-checked",
    note: "Ikkilamchi manba. Raqamlarni ishlatishdan oldin tekshiring.",
  },
  {
    id: "src-undp-legal",
    title: "Aholining huquqiy ehtiyojlarini baholash (2025)",
    publisher: "BMT Taraqqiyot dasturi (UNDP)",
    url: "https://www.undp.org/uzbekistan/press-releases/law-impact-meeting-legal-needs-people-uzbekistan",
    category: "Tadqiqot",
    status: "not-checked",
    note: "Odamlar huquqiy muammoda kimga murojaat qilishi haqida. To‘liq hisobotni ochib tekshiring.",
  },
  {
    id: "src-lex",
    title: "O‘zbekiston Respublikasi qonunchilik ma’lumotlari milliy bazasi",
    publisher: "Lex.uz",
    url: "https://lex.uz",
    category: "Qonunchilik",
    status: "not-checked",
    note: "Qonun matnlarini faqat shu rasmiy bazadan oling. DalilBox murojaatga qonun moddalarini avtomatik qo‘shmaydi.",
  },
].map((s) => ({ ...s, status: s.status as Source["status"], enabled: true, isDefault: true, updatedAt: T }));

const g = (id: string, order: number, slug: string, title: string, category: string, excerpt: string, body: string, relatedScenarioSlug?: string, sourceIds: string[] = []): Guide => ({
  id,
  slug,
  title,
  category,
  excerpt,
  body,
  relatedScenarioSlug,
  sourceIds,
  published: true,
  order,
  isDefault: true,
  updatedAt: T,
});

export const DEFAULT_GUIDES: Guide[] = [
  g(
    "guide-bank",
    1,
    "bank-kirimini-tekshirish",
    "Bank ilovasida kirimni mustaqil tekshirish",
    "Sotuvchilar uchun",
    "Chek rasmi emas, faqat o‘z bank ilovangizdagi kirim pul tushganini ko‘rsatadi.",
    `## Maqsad
Xaridor yuborgan chekka emas, o‘z hisobingizdagi haqiqiy kirimga tayanish.

## Qadamlar
- Bankingizning rasmiy ilovasini o‘zingiz oching (xabardagi havola orqali emas).
- Kirimlar yoki tranzaksiyalar tarixini yangilang.
- Summa, vaqt va jo‘natuvchini chekdagi ma’lumot bilan solishtiring.
- Kirim ko‘rinmasa, bir oz kuting va qayta tekshiring.

## Nima qilmaslik kerak
- Faqat skrinshotga qarab mahsulotni topshirmang.
- Xaridor «bank kechiktiryapti» desa ham, kirim ko‘rinmaguncha shoshilmang.
- Xaridor yuborgan havola orqali «to‘lovni tasdiqlash» sahifasiga kirmang.`,
    "soxta-chek",
  ),
  g(
    "guide-otp",
    2,
    "otp-kodni-bermang",
    "OTP kodni bermang",
    "Hamma uchun",
    "SMS orqali kelgan bir martalik kod — hisobingiz kaliti.",
    `## Maqsad
Bir martalik kod (OTP) orqali hisobingizga begona kirishining oldini olish.

## Qadamlar
- Kod so‘ralgan zahoti suhbatni to‘xtating.
- Bankingizga rasmiy ilova yoki kartangiz orqasidagi raqam orqali o‘zingiz murojaat qiling.
- Kodni aytib qo‘ygan bo‘lsangiz, kartani ilovada darhol bloklang.

## Nima qilmaslik kerak
- Kodni telefon, SMS yoki messenjer orqali hech kimga aytmang.
- «Bank xodimi», «kuryer» yoki «xaridor» so‘rasa ham bermang.
- Kodni notanish saytga kiritmang.`,
    "soxta-bank-xabari",
    ["src-digital-tools"],
  ),
  g(
    "guide-qr",
    3,
    "shubhali-qr",
    "Shubhali QR-kodni qanday o‘qish",
    "Hamma uchun",
    "QR ichidagi manzilni ochmasdan oldin o‘qib chiqing.",
    `## Maqsad
QR-kod qayerga olib borishini ochmasdan turib bilish.

## Qadamlar
- QR rasmini «Havola va QR» bo‘limiga yuklang: matn brauzeringizda o‘qiladi.
- Sayt nomini (hostname) diqqat bilan o‘qing.
- Manzil kutgan xizmatingizga mos kelmasa, ochmang.

## Nima qilmaslik kerak
- QR chiroyli yoki rasmiy ko‘ringani uchun unga ishonmang.
- Notanish manzilda karta ma’lumotini kiritmang.
- Ko‘chadagi stikerdagi QR orqali to‘lov qilmang, agar manzilni tekshira olmasangiz.`,
    "qr-kod",
  ),
  g(
    "guide-evidence",
    4,
    "dalillarni-saqlash",
    "Xarid dalillarini qanday saqlash",
    "Xaridorlar uchun",
    "Dalillar voqeadan keyin emas, xarid paytida yig‘iladi.",
    `## Maqsad
Nizo chiqqanda nima bo‘lganini aniq ko‘rsata olish.

## Qadamlar
- E’lon yoki sahifani manzili ko‘ringan holda skrinshot qiling.
- Sotuvchi bilan yozishmani o‘chirmang; vaqti ko‘rinadigan skrinshot oling.
- To‘lov tasdig‘ini bank ilovasidan saqlang.
- Har bir voqeani sanasi bilan «Dalillarim» bo‘limida qayd eting.

## Nima qilmaslik kerak
- Skrinshotni tahrirlamang: asl fayl ishonchliroq.
- Dalillarda begonalarning shaxsiy ma’lumotini ommaga tarqatmang.
- Faqat xotiraga ishonmang — sanalarni yozib qo‘ying.`,
    "mahsulot-kelmadi",
  ),
  g(
    "guide-money-gone",
    5,
    "pul-yechilgan-bolsa",
    "Pul yechilgan bo‘lsa nima qilish",
    "Favqulodda holat",
    "Birinchi daqiqalar muhim: avval kartani bloklang.",
    `## Maqsad
Zararni to‘xtatish va murojaat uchun asos tayyorlash.

## Qadamlar
- Bankning rasmiy ilovasida kartani darhol bloklang.
- Bankingizga rasmiy ilova yoki kartadagi raqam orqali o‘zingiz xabar bering.
- Ichki ishlar organlariga murojaat qiling.
- Xabarlar, qo‘ng‘iroqlar va tranzaksiyalar skrinshotini saqlang.

## Nima qilmaslik kerak
- «Pulingizni qaytarib beramiz» deb yozgan notanishlarga ishonmang.
- Firibgar bilan yozishmani o‘chirmang.
- Internetdan topilgan tasodifiy «bank raqami»ga qo‘ng‘iroq qilmang.`,
    "soxta-bank-xabari",
    ["src-cbu-fraud"],
  ),
  g(
    "guide-complaint",
    6,
    "murojaat-qoralamasi",
    "Rasmiy murojaat qoralamasi",
    "Hamma uchun",
    "Faktlar, sanalar va ilovalar tartibli bo‘lsa, murojaat tez ko‘rib chiqiladi.",
    `## Maqsad
Voqeani qisqa, aniq va dalillar bilan bayon qilish.

## Qadamlar
- «Dalillarim»da ish oching va faktlarni kiriting.
- Voqealarni sanasi bilan ketma-ket yozing.
- «Murojaat» bo‘limida qoralamani yarating va o‘zingiz tahrirlang.
- PDF ni yuklab oling va tegishli tashkilotga o‘zingiz yuboring.

## Nima qilmaslik kerak
- Tasdiqlay olmaydigan narsani fakt sifatida yozmang.
- Haqoratli so‘zlar ishlatmang.
- Qonun moddalarini taxminan yozmang — ularni lex.uz dan tekshiring.`,
    undefined,
    ["src-lex"],
  ),
];

const q = (id: string, order: number, question: string, answer: string): Faq => ({ id, order, question, answer, published: true, isDefault: true, updatedAt: T });

export const DEFAULT_FAQS: Faq[] = [
  q("faq-1", 1, "DalilBox chek haqiqiyligini tasdiqlaydimi?", "Yo‘q. Sayt bank bilan ulanmagan. U faqat siz kiritgan ma’lumotlarni solishtiradi. Pul tushganini faqat bankingizning rasmiy ilovasida ko‘rishingiz mumkin."),
  q("faq-2", 2, "Ma’lumotlarim qayerda saqlanadi?", "Faqat shu qurilmadagi brauzeringizda (IndexedDB). Ular serverga yuborilmaydi. Brauzer ma’lumotlarini tozalasangiz, ishlaringiz ham o‘chadi — shuning uchun zaxira nusxa (eksport) oling."),
  q("faq-3", 3, "«Belgi topilmadi» degani xavfsiz deganimi?", "Yo‘q. Bu faqat sayt biladigan belgilar matnda uchramaganini bildiradi. Ehtiyot choralarini baribir ko‘ring."),
  q("faq-4", 4, "Murojaat avtomatik yuboriladimi?", "Yo‘q. DalilBox faqat qoralama va PDF tayyorlaydi. Uni kimga va qanday yuborishni o‘zingiz hal qilasiz."),
  q("faq-5", 5, "Boshqa telefonimda ishlarimni ko‘ra olamanmi?", "Avtomatik emas. Qurilmalararo sinxronlash yo‘q. Ishni eksport qilib, boshqa qurilmada import qilishingiz mumkin."),
  q("faq-6", 6, "Sayt sun’iy intellektdan foydalanadimi?", "Tekshiruv izohli qoidalar asosida ishlaydi; matningiz hech qanday AI xizmatiga yuborilmaydi. Loyiha kodini yozishda AI yordamchidan foydalanilgan — bu «Biz haqimizda» sahifasida ko‘rsatilgan."),
];

const tpl = (id: string, title: string, type: ComplaintTemplate["type"], body: string, requiredFields: string[], notes: string): ComplaintTemplate => ({
  id,
  title,
  type,
  version: 1,
  body,
  requiredFields,
  notes,
  status: "active",
  isDefault: true,
  updatedAt: T,
});

export const DEFAULT_TEMPLATES: ComplaintTemplate[] = [
  tpl(
    "tpl-shikoyat",
    "Shikoyat (umumiy)",
    "shikoyat",
    `Kimga: {{recipient}}
Kimdan: {{senderName}}
Hudud: {{senderRegion}}
Aloqa: {{senderContact}}

Mavzu: {{caseTitle}}

HOLAT BAYONI
{{caseDescription}}

Summa: {{amount}}

MUHIM SANALAR VA VOQEALAR
{{eventTimeline}}

ILOVALAR
{{evidenceList}}

TALAB
{{requestText}}

Yuqoridagi ma’lumotlar mening so‘zlarim asosida yozilgan va men ularning to‘g‘riligini tasdiqlayman.

Sana: {{today}}
Imzo: ______________`,
    ["senderName", "recipient", "caseDescription", "requestText"],
    "Umumiy shikoyat. Qonun moddalari avtomatik qo‘shilmaydi.",
  ),
  tpl(
    "tpl-refund",
    "Pulni qaytarish talabi",
    "refund",
    `Kimga: {{recipient}}
Kimdan: {{senderName}}
Aloqa: {{senderContact}}

Mavzu: To‘langan pulni qaytarish haqida — {{caseTitle}}

Men quyidagi xarid bo‘yicha {{amount}} miqdorida to‘lov qilganman.

HOLAT BAYONI
{{caseDescription}}

VOQEALAR KETMA-KETLIGI
{{eventTimeline}}

ILOVALAR
{{evidenceList}}

TALAB
{{requestText}}

Sana: {{today}}
Imzo: ______________`,
    ["senderName", "recipient", "amount", "requestText"],
    "Sotuvchi yoki platformaga yuborish uchun.",
  ),
  tpl(
    "tpl-umumiy",
    "Tushuntirish xati",
    "umumiy",
    `Kimga: {{recipient}}
Kimdan: {{senderName}}

Mavzu: {{caseTitle}}

{{caseDescription}}

VOQEALAR
{{eventTimeline}}

ILOVALAR
{{evidenceList}}

{{requestText}}

Sana: {{today}}
Imzo: ______________`,
    ["senderName", "recipient"],
    "Erkin shakldagi xat.",
  ),
];

export const DEMO_FEEDBACK: Feedback[] = [
  { id: "fb-demo-1", category: "ux", message: "NAMUNA: Tekshiruv natijasidagi tavsiyalar tushunarli, lekin telefonda tugmalar kattaroq bo‘lsa yaxshi edi.", anonymous: true, status: "open", replyDraft: "", isDemo: true, createdAt: T },
  { id: "fb-demo-2", category: "feature", message: "NAMUNA: Rus tilidagi interfeys ham kerak.", anonymous: true, status: "open", replyDraft: "", isDemo: true, createdAt: T },
];

const lab = (id: string, title: string, kind: LabTest["kind"], input: string, expectState: LabTest["expectState"], expectRuleIds: string[] = [], expectDetail?: string): LabTest => ({
  id,
  title,
  kind,
  input,
  expectState,
  expectRuleIds,
  expectDetail,
  isDefault: true,
});

// Barcha namunalar SINTETIK (DEMO). Haqiqiy shaxs yoki tashkilotga tegishli emas.
export const DEFAULT_LAB_TESTS: LabTest[] = [
  lab("lab-otp", "DEMO: kod so‘ralgan xabar", "message", "Assalomu alaykum, bank xodimiman. Kartangiz bloklanmasligi uchun SMS dagi kodni ayting.", "findings", ["otp-code", "bank-impersonation"]),
  lab("lab-plain", "DEMO: oddiy xabar", "message", "Salom, ertaga soat uchda uchrashamizmi? Kitobni olib kelaman.", "no-findings"),
  lab("lab-cyr", "DEMO: kirillcha xabar", "message", "Ҳурматли мижоз, тасдиқлаш кодини юборинг.", "findings", ["otp-code"]),
  lab("lab-ru", "DEMO: ruscha xabar", "message", "Срочно сообщите код из СМС, иначе карта будет заблокирована.", "findings", ["otp-code", "urgency"]),
  lab("lab-invest", "DEMO: investitsiya taklifi", "message", "Kafolatlangan daromad! Kuniga 500 ming so'm. Faqat bugun ro'yxatdan o'ting.", "findings", ["guaranteed-income", "daily-income", "urgency"]),
  lab("lab-empty", "DEMO: bo‘sh matn", "message", "  ", "insufficient"),
  lab("lab-long", "DEMO: juda uzun matn", "message", "salom dunyo ".repeat(800), "no-findings"),
  lab("lab-short-url", "DEMO: qisqartirilgan havola", "url", "https://bit.ly/namuna-demo", "findings", ["url-shortener"]),
  lab("lab-ip-url", "DEMO: IP-manzilli havola", "url", "http://192.0.2.10/login", "findings", ["url-ip", "url-http"]),
  lab("lab-clean-url", "DEMO: oddiy ko‘rinishdagi havola", "url", "https://example.com/namuna", "no-findings"),
  lab("lab-bad-url", "DEMO: havola bo‘lmagan matn", "url", "bu havola emas", "insufficient"),
  lab("lab-qr-text", "DEMO: QR ichida oddiy matn", "qrtext", "Stol raqami 12. Rahmat!", "no-findings", [], "Matn"),
  lab("lab-qr-url", "DEMO: QR ichida havola", "qrtext", "https://example.com/menu", "no-findings", [], "Havola"),
  lab("lab-receipt-mismatch", "DEMO: chek va bank summasi mos emas", "receipt", JSON.stringify({ receipt: { amount: "1 500 000", dateTime: "2026-11-20T14:05" }, bank: { seen: "yes", amount: "150 000", dateTime: "2026-11-20T14:06" } }), "findings", ["receipt-amount"]),
  lab("lab-receipt-match", "DEMO: chek va bank ma’lumoti mos", "receipt", JSON.stringify({ receipt: { amount: "250000", dateTime: "2026-11-20T14:05" }, bank: { seen: "yes", amount: "250 000", dateTime: "2026-11-20T14:07" } }), "no-findings"),
  lab("lab-receipt-unchecked", "DEMO: bank kirimi tekshirilmagan", "receipt", JSON.stringify({ receipt: { amount: "250000" }, bank: { seen: "unchecked" } }), "insufficient"),
];

export const DEMO_MESSAGES: { label: string; text: string }[] = [
  { label: "Soxta «bank xodimi»", text: DEFAULT_LAB_TESTS[0].input },
  { label: "Soxta kuryer xabari", text: "Hurmatli mijoz! Jo'natmangiz ushlab qolindi. Qo'shimcha to'lov 12 000 so'm: https://bit.ly/namuna-demo Zudlik bilan to'lang." },
  { label: "Investitsiya taklifi", text: DEFAULT_LAB_TESTS[4].input },
  { label: "Oddiy xabar", text: DEFAULT_LAB_TESTS[1].input },
];
