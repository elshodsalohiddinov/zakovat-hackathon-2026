"use client";

import { useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { z } from "zod";
import { Download, ExternalLink, FileUp } from "lucide-react";
import type { ComplaintTemplate, Faq, Guide, RiskRule, Scenario, Source } from "@/types/domain";
import { Badge, Button, Callout } from "@/components/ui/basic";
import { Switch, Textarea } from "@/components/ui/form";
import { Tabs, useToast } from "@/components/ui/overlay";
import { AdminHeader, EntityCrud, type FieldDef, type Option, ResetButton } from "@/components/admin/EntityCrud";
import { ScenarioCard } from "@/components/scenarios/ScenarioCard";
import { SafeText } from "@/features/content/ContentPages";
import { ICON_NAMES } from "@/data/default-scenarios";
import { ruleSchema } from "@/lib/db/backup-schema";
import { db } from "@/lib/db/db";
import { logAudit, resetCatalog } from "@/lib/db/repo";
import { PLACEHOLDERS, type TemplateValues, findUnknownPlaceholders, renderTemplate } from "@/lib/export/template";
import { ACTOR_LABEL, CATEGORY_LABEL, SEVERITY_LABEL, downloadBlob, fmtDate, fmtDateTime, todayIsoDate } from "@/lib/format";
import { matchRule } from "@/lib/rules/engine";
import { compileSafeRegex, newId, nowIso } from "@/lib/security/sanitize";

const opts = (rec: Record<string, string>): Option[] => Object.entries(rec).map(([value, label]) => ({ value, label }));
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/* ---------------- Holatlar ---------------- */

export function ScenariosAdmin() {
  const items = useLiveQuery(() => db.scenarios.orderBy("sortOrder").toArray(), []);
  const fields: FieldDef<Scenario>[] = [
    { name: "titleUz", label: "Nomi", type: "text", required: true, max: 120 },
    { name: "slug", label: "Slug (manzil qismi)", type: "text", required: true, max: 60, helper: "Faqat kichik lotin harflari, raqam va chiziqcha." },
    { name: "descriptionUz", label: "Qisqa tavsif (180 belgigacha)", type: "textarea", required: true, max: 180, rows: 2 },
    { name: "fullDescUz", label: "Qanday xavf bor?", type: "textarea", max: 1500, rows: 3 },
    { name: "icon", label: "Ikonka", type: "select", options: ICON_NAMES.map((i) => ({ value: i, label: i })) },
    { name: "actor", label: "Kim uchun", type: "select", options: opts(ACTOR_LABEL) },
    { name: "category", label: "Toifa", type: "select", options: opts(CATEGORY_LABEL) },
    {
      name: "checkKind",
      label: "Sahifadagi amal",
      type: "select",
      options: [
        { value: "form", label: "Savol-javob formasi" },
        { value: "message", label: "Xabar tekshiruvi" },
        { value: "url", label: "Havola tekshiruvi" },
        { value: "qr", label: "QR tekshiruvi" },
        { value: "receipt", label: "Chek solishtiruvi" },
      ],
    },
    { name: "status", label: "Holati", type: "select", options: [{ value: "active", label: "Faol" }, { value: "archived", label: "Arxivlangan" }] },
    { name: "sortOrder", label: "Tartib raqami", type: "number" },
    { name: "knownUz", label: "Nimani bilamiz?", type: "list" },
    { name: "unknownUz", label: "Nimani bilmaymiz?", type: "list" },
    { name: "questions", label: "Nimani tekshirasiz? (savollar)", type: "list" },
    { name: "evidenceChecklist", label: "Kerakli dalillar", type: "list", required: true },
    { name: "nextSteps", label: "Keyingi qadamlar", type: "list" },
  ];
  return (
    <>
      <AdminHeader title="Holatlar" text="Ochiq saytdagi holatlar katalogi matnlari. Arxivlangan holat katalogda ko‘rinmaydi, lekin unga bog‘langan eski ishlar saqlanib qoladi." />
      <EntityCrud<Scenario>
        entity="scenarios"
        singular="Holat"
        items={items}
        fields={fields}
        emptyText="Holatlar yo‘q. «Boshlang‘ich holatlarni tiklash» tugmasini bosing."
        label={(s) => s.titleUz}
        searchText={(s) => `${s.titleUz} ${s.slug} ${s.descriptionUz}`}
        columns={[
          { header: "Nomi", cell: (s) => <span className="font-semibold">{s.titleUz}</span> },
          { header: "Slug", cell: (s) => <code className="text-xs">{s.slug}</code> },
          { header: "Auditoriya", cell: (s) => ACTOR_LABEL[s.actor] },
          { header: "Toifa", cell: (s) => CATEGORY_LABEL[s.category] },
          { header: "Holati", cell: (s) => <Badge tone={s.status === "active" ? "success" : "neutral"}>{s.status === "active" ? "Faol" : "Arxivlangan"}</Badge> },
          { header: "So‘nggi tahrir", cell: (s) => fmtDateTime(s.updatedAt) },
        ]}
        filters={[
          { label: "Holati", options: [{ value: "active", label: "Faol" }, { value: "archived", label: "Arxivlangan" }], test: (s, v) => s.status === v },
          { label: "Toifa", options: opts(CATEGORY_LABEL), test: (s, v) => s.category === v },
        ]}
        blank={() => ({
          id: newId("sc"),
          slug: "",
          titleUz: "",
          descriptionUz: "",
          fullDescUz: "",
          knownUz: [],
          unknownUz: [],
          icon: "ShieldAlert",
          actor: "all",
          category: "savdo",
          checkKind: "form",
          questions: [],
          evidenceChecklist: [],
          nextSteps: [],
          status: "active",
          sortOrder: (items?.length ?? 0) + 1,
          version: 1,
          isDefault: false,
          updatedAt: nowIso(),
        })}
        validate={(d, all) => {
          const e: Record<string, string> = {};
          if (!SLUG.test(d.slug)) e.slug = "Slug faqat kichik lotin harflari, raqam va chiziqchadan iborat bo‘lsin.";
          else if (all.some((x) => x.id !== d.id && x.slug === d.slug)) e.slug = "Bu slug band.";
          return e;
        }}
        onSave={async (s, isNew) => {
          await db.scenarios.put({ ...s, version: isNew ? 1 : s.version + 1, updatedAt: nowIso() });
        }}
        archive={{ isArchived: (s) => s.status === "archived", toggle: (s) => ({ ...s, status: s.status === "archived" ? "active" : "archived" }) }}
        duplicate={(s) => ({ ...s, id: newId("sc"), slug: `${s.slug}-nusxa`, titleUz: `${s.titleUz} (nusxa)`, isDefault: false, version: 1 })}
        onDelete={async (s) => {
          await db.scenarios.delete(s.id);
        }}
        canDelete={(s) => !s.isDefault}
        toolbar={<ResetButton label="Boshlang‘ich holatlarni tiklash" text="Barcha holatlar boshlang‘ich 10 ta holatga qaytariladi. O‘zingiz qo‘shgan holatlar va tahrirlar o‘chadi. Saqlangan ishlarga ta’sir qilmaydi." onReset={() => resetCatalog("scenarios")} testId="scenarios-reset" />}
        editorExtra={(d) => (
          <div>
            <p className="mb-2 text-xs font-bold text-muted uppercase">Ko‘rinishi (demo, saqlanmagan)</p>
            <div className="max-w-sm">
              <ScenarioCard scenario={d} compact />
            </div>
          </div>
        )}
      />
    </>
  );
}

/* ---------------- Qoidalar ---------------- */

function RuleTester({ rule }: { rule: RiskRule }) {
  const [sample, setSample] = useState("");
  const outcome = sample.trim() ? matchRule({ ...rule, patterns: rule.patterns.filter((p) => p.trim()) }, sample.slice(0, 5000)) : null;
  return (
    <div className="rounded-2xl border border-line bg-bg p-4">
      <Textarea label="Qoidani sinab ko‘rish" rows={3} value={sample} onChange={(e) => setSample(e.target.value)} maxLength={5000} placeholder="Namuna matnni kiriting…" helper="Sinov saqlanmagan qoralama qoidaga qo‘llanadi. Matn 5000 belgi bilan cheklangan." data-testid="rule-test-input" />
      {outcome && (
        <p className="mt-2 text-sm font-semibold" data-testid="rule-test-result">
          {outcome.invalid ? "Qoidada yaroqli ifoda yo‘q — u o‘tkazib yuboriladi." : outcome.hit ? `Mos keldi: «${outcome.hit.snippet}»` : "Mos kelmadi."}
        </p>
      )}
    </div>
  );
}

export function RulesAdmin() {
  const toast = useToast();
  const items = useLiveQuery(() => db.rules.orderBy("priority").reverse().toArray(), []);
  const scenarios = useLiveQuery(() => db.scenarios.orderBy("sortOrder").toArray(), []) ?? [];
  const sources = useLiveQuery(() => db.sources.toArray(), []) ?? [];
  const labTests = useLiveQuery(() => db.labTests.toArray(), []) ?? [];
  const fileRef = useRef<HTMLInputElement>(null);

  const fields: FieldDef<RiskRule>[] = [
    { name: "title", label: "Nomi (nima topildi)", type: "text", required: true, max: 200 },
    { name: "severity", label: "Daraja", type: "select", options: opts(SEVERITY_LABEL) },
    { name: "matcherType", label: "Moslash turi", type: "select", options: [{ value: "contains", label: "Ichida bor (contains)" }, { value: "keyword", label: "Alohida so‘z (keyword)" }, { value: "regex", label: "Regex (cheklangan)" }] },
    { name: "appliesTo", label: "Nimaga qo‘llanadi", type: "select", options: [{ value: "text", label: "Xabar matni" }, { value: "url", label: "Havola" }, { value: "both", label: "Ikkalasi" }] },
    { name: "patterns", label: "Kalit so‘zlar yoki ifodalar", type: "list", required: true, max: 200, helper: "Har qatorga bitta. Katta-kichik harf va apostrof turi farqlanmaydi." },
    { name: "reason", label: "Nega muhim (sabab)", type: "textarea", required: true, max: 1200, rows: 3 },
    { name: "advice", label: "Tavsiya", type: "textarea", required: true, max: 1200, rows: 3 },
    { name: "scenarioIds", label: "Qaysi holatlarda ishlaydi", type: "multiselect", options: scenarios.map((s) => ({ value: s.id, label: s.titleUz })), helper: "Hech biri belgilanmasa — barcha holatlarda ishlaydi." },
    { name: "sourceId", label: "Manba (ixtiyoriy)", type: "select", options: [{ value: "", label: "Manbasiz (umumiy maslahat)" }, ...sources.map((s) => ({ value: s.id, label: s.title.slice(0, 60) }))] },
    { name: "priority", label: "Ustuvorlik (0–1000)", type: "number" },
    { name: "enabled", label: "Yoqilgan", type: "switch" },
  ];

  async function importRules(file: File | undefined) {
    if (!file) return;
    try {
      const parsed = z.array(ruleSchema).max(500).safeParse(JSON.parse(await file.text()));
      if (!parsed.success) return toast(`Fayl tuzilishi noto‘g‘ri: ${parsed.error.issues[0].path.join(".")} — ${parsed.error.issues[0].message}`, "error");
      await db.rules.bulkPut(parsed.data as RiskRule[]);
      await logAudit("rules", "import", "file", `${parsed.data.length} ta qoida import qilindi`);
      toast(`${parsed.data.length} ta qoida import qilindi.`);
    } catch {
      toast("Fayl JSON formatida emas yoki buzilgan.", "error");
    }
  }

  return (
    <>
      <AdminHeader title="Xavf qoidalari" text="Tekshiruv markazi shu qoidalar bilan ishlaydi. Qoidani o‘zgartirsangiz, shu brauzerdagi tekshiruv natijasi ham o‘zgaradi. Qoidalar foiz yoki ehtimol bermaydi — faqat izohli belgi." />
      <EntityCrud<RiskRule>
        entity="rules"
        singular="Qoida"
        items={items}
        fields={fields}
        emptyText="Qoidalar yo‘q. «Boshlang‘ich qoidalarni tiklash» tugmasini bosing."
        label={(r) => r.title}
        searchText={(r) => `${r.title} ${r.patterns.join(" ")} ${r.id}`}
        columns={[
          { header: "Nomi", cell: (r) => <span className="font-semibold">{r.title}</span> },
          { header: "Holatlar", cell: (r) => (r.scenarioIds.length === 0 ? "Barchasi" : `${r.scenarioIds.length} ta`) },
          { header: "Daraja", cell: (r) => <Badge tone={r.severity === "high" ? "danger" : r.severity === "caution" ? "warning" : "neutral"}>{SEVERITY_LABEL[r.severity]}</Badge> },
          { header: "Turi", cell: (r) => `${r.matcherType} · ${r.appliesTo}` },
          {
            header: "Yoqilgan",
            cell: (r) => (
              <div className="w-24" data-testid={`rule-toggle-${r.id}`}>
                <Switch
                  label={r.enabled ? "Ha" : "Yo‘q"}
                  checked={r.enabled}
                  onChange={async (v) => {
                    await db.rules.update(r.id, { enabled: v, updatedAt: nowIso() });
                    await logAudit("rules", "update", r.id, `Qoida «${r.title.slice(0, 60)}» ${v ? "yoqildi" : "o‘chirib qo‘yildi"}`);
                  }}
                />
              </div>
            ),
          },
          { header: "Testlar", cell: (r) => labTests.filter((t) => t.expectRuleIds.includes(r.id)).length },
          { header: "Tahrir", cell: (r) => fmtDate(r.updatedAt.slice(0, 10)) },
        ]}
        filters={[
          { label: "Daraja", options: opts(SEVERITY_LABEL), test: (r, v) => r.severity === v },
          { label: "Holati", options: [{ value: "on", label: "Yoqilgan" }, { value: "off", label: "O‘chirilgan" }], test: (r, v) => (v === "on") === r.enabled },
          { label: "Holat", options: scenarios.map((s) => ({ value: s.id, label: s.titleUz })), test: (r, v) => r.scenarioIds.length === 0 || r.scenarioIds.includes(v) },
        ]}
        blank={() => ({ id: newId("rule"), title: "", scenarioIds: [], appliesTo: "text", matcherType: "contains", patterns: [""], severity: "caution", reason: "", advice: "", sourceId: "", enabled: true, priority: 50, isDefault: false, updatedAt: nowIso() })}
        validate={(d) => {
          const e: Record<string, string> = {};
          if (d.patterns.length === 0) e.patterns = "Kamida bitta ifoda kiriting.";
          if (d.matcherType === "regex") {
            for (const p of d.patterns) {
              const c = compileSafeRegex(p);
              if (!c.ok) {
                e.patterns = `«${p}»: ${c.error}`;
                break;
              }
            }
          }
          if (d.priority < 0 || d.priority > 1000 || !Number.isInteger(d.priority)) e.priority = "0 dan 1000 gacha butun son kiriting.";
          return e;
        }}
        onSave={async (r) => {
          await db.rules.put({ ...r, sourceId: r.sourceId || undefined, updatedAt: nowIso() });
        }}
        duplicate={(r) => ({ ...r, id: newId("rule"), title: `${r.title} (nusxa)`, isDefault: false })}
        onDelete={async (r) => {
          await db.rules.delete(r.id);
        }}
        canDelete={(r) => !r.isDefault}
        editorExtra={(d) => <RuleTester rule={d} />}
        toolbar={
          <>
            <Button
              variant="outline"
              data-testid="rules-export"
              onClick={async () => {
                downloadBlob(new Blob([JSON.stringify(await db.rules.toArray(), null, 2)], { type: "application/json" }), `dalilbox-qoidalar-${todayIsoDate()}.json`);
                await logAudit("rules", "export", "file", "Qoidalar eksport qilindi");
              }}
            >
              <Download className="size-4" aria-hidden /> Eksport
            </Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              <FileUp className="size-4" aria-hidden /> Import
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Qoidalar faylini tanlash"
              data-testid="rules-import-file"
              onChange={(e) => {
                void importRules(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <ResetButton label="Boshlang‘ich qoidalarni tiklash" text="Barcha qoidalar boshlang‘ich to‘plamga qaytariladi. O‘zingiz qo‘shgan qoidalar va tahrirlar o‘chadi." onReset={() => resetCatalog("rules")} testId="rules-reset" />
          </>
        }
      />
    </>
  );
}

/* ---------------- Shablonlar ---------------- */

const SAMPLE_VALUES: TemplateValues = {
  senderName: "Namuna Namunayev (haqiqiy emas)",
  senderContact: "namuna@example.com",
  senderRegion: "Namuna shahri",
  recipient: "Namuna Do‘kon ma’muriyati",
  caseTitle: "NAMUNA: Telefon g‘ilofi kelmadi",
  caseDescription: "NAMUNA matn. Buyurtma berildi, to‘lov qilindi, mahsulot kelmadi.",
  eventTimeline: "10.11.2026 — Buyurtma berildi va to‘lov qilindi\n15.11.2026 — Va’da qilingan yetkazish sanasi",
  amount: "85 000 UZS",
  evidenceList: "1. tolov-tasdigi.png\n2. yozishma.png",
  requestText: "To‘langan summani qaytarib berishingizni so‘rayman.",
  today: fmtDate(todayIsoDate()),
};

export function TemplatesAdmin() {
  const items = useLiveQuery(() => db.templates.toArray(), []);
  const TYPE: Record<string, string> = { shikoyat: "Shikoyat", refund: "Pulni qaytarish", umumiy: "Umumiy xat" };
  const fields: FieldDef<ComplaintTemplate>[] = [
    { name: "title", label: "Shablon nomi", type: "text", required: true, max: 120 },
    { name: "type", label: "Turi", type: "select", options: opts(TYPE) },
    { name: "body", label: "Matn (o‘rinbosarlar bilan)", type: "textarea", required: true, rows: 14, max: 8000, helper: `Ruxsat etilgan o‘rinbosarlar: ${PLACEHOLDERS.map((p) => `{{${p.key}}}`).join(", ")}` },
    { name: "requiredFields", label: "Majburiy ma’lumotlar", type: "multiselect", options: PLACEHOLDERS.map((p) => ({ value: p.key, label: p.label })), helper: "Bular bo‘sh bo‘lsa, foydalanuvchiga ogohlantirish chiqadi." },
    { name: "notes", label: "Ichki izoh", type: "textarea", rows: 2, max: 600 },
    { name: "status", label: "Holati", type: "select", options: [{ value: "active", label: "Faol" }, { value: "archived", label: "Arxivlangan" }] },
  ];
  return (
    <>
      <AdminHeader title="Murojaat shablonlari" text="«Murojaat» sahifasidagi qoralama shu shablonlardan tuziladi. Shablonga qonun moddalari, rasmiy gerb yoki muhr qo‘shmang — DalilBox rasmiy hujjat yaratmaydi." />
      <EntityCrud<ComplaintTemplate>
        entity="templates"
        singular="Shablon"
        items={items}
        fields={fields}
        emptyText="Shablonlar yo‘q."
        label={(t) => t.title}
        searchText={(t) => `${t.title} ${t.body}`}
        columns={[
          { header: "Nomi", cell: (t) => <span className="font-semibold">{t.title}</span> },
          { header: "Turi", cell: (t) => TYPE[t.type] },
          { header: "Versiya", cell: (t) => `v${t.version}` },
          { header: "Holati", cell: (t) => <Badge tone={t.status === "active" ? "success" : "neutral"}>{t.status === "active" ? "Faol" : "Arxivlangan"}</Badge> },
          { header: "So‘nggi tahrir", cell: (t) => fmtDateTime(t.updatedAt) },
        ]}
        blank={() => ({ id: newId("tpl"), title: "", type: "shikoyat", version: 1, body: "Kimga: {{recipient}}\nKimdan: {{senderName}}\n\n{{caseDescription}}\n\n{{requestText}}\n\nSana: {{today}}", requiredFields: ["senderName", "recipient"], notes: "", status: "active", isDefault: false, updatedAt: nowIso() })}
        validate={(d): Record<string, string> => {
          const unknown = findUnknownPlaceholders(d.body);
          return unknown.length ? { body: `Noma’lum o‘rinbosar: ${unknown.map((u) => `{{${u}}}`).join(", ")}. Faqat ro‘yxatdagilar ishlaydi.` } : {};
        }}
        onSave={async (t, isNew) => {
          await db.templates.put({ ...t, version: isNew ? 1 : t.version + 1, updatedAt: nowIso() });
        }}
        archive={{ isArchived: (t) => t.status === "archived", toggle: (t) => ({ ...t, status: t.status === "archived" ? "active" : "archived" }) }}
        onDelete={async (t) => {
          await db.templates.delete(t.id);
        }}
        canDelete={(t) => !t.isDefault}
        toolbar={<ResetButton label="Boshlang‘ich shablonlarni tiklash" text="Shablonlar boshlang‘ich to‘plamga qaytariladi. O‘zingiz qo‘shganlari o‘chadi." onReset={() => resetCatalog("templates")} />}
        editorExtra={(d) => {
          const r = renderTemplate(d.body, SAMPLE_VALUES);
          return (
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <p className="text-xs font-bold text-muted uppercase">Ko‘rinishi</p>
                <Badge tone="warning">NAMUNA ma’lumot bilan</Badge>
              </div>
              {r.unknown.length > 0 && (
                <Callout tone="danger" className="mb-2">
                  Noma’lum o‘rinbosar: {r.unknown.map((u) => `{{${u}}}`).join(", ")}
                </Callout>
              )}
              <pre className="max-h-72 overflow-auto rounded-xl border border-line bg-bg p-3 text-[13px] break-words whitespace-pre-wrap" data-testid="template-preview">
                {r.text}
              </pre>
            </div>
          );
        }}
      />
    </>
  );
}

/* ---------------- Qo'llanmalar va FAQ ---------------- */

export function GuidesAdmin() {
  const [tab, setTab] = useState("guides");
  const guides = useLiveQuery(() => db.guides.orderBy("order").toArray(), []);
  const faqs = useLiveQuery(() => db.faqs.orderBy("order").toArray(), []);
  const scenarios = useLiveQuery(() => db.scenarios.orderBy("sortOrder").toArray(), []) ?? [];
  const sources = useLiveQuery(() => db.sources.toArray(), []) ?? [];

  const guideFields: FieldDef<Guide>[] = [
    { name: "title", label: "Sarlavha", type: "text", required: true, max: 160 },
    { name: "slug", label: "Slug", type: "text", required: true, max: 60 },
    { name: "category", label: "Toifa", type: "text", required: true, max: 60 },
    { name: "order", label: "Tartib raqami", type: "number" },
    { name: "excerpt", label: "Qisqa mazmun", type: "textarea", required: true, max: 240, rows: 2 },
    { name: "body", label: "Matn", type: "textarea", required: true, max: 8000, rows: 12, helper: "Oddiy matn. «## » bilan sarlavha, «- » bilan ro‘yxat. HTML ishlamaydi." },
    { name: "relatedScenarioSlug", label: "Bog‘liq holat", type: "select", options: [{ value: "", label: "Bog‘lanmagan" }, ...scenarios.map((s) => ({ value: s.slug, label: s.titleUz }))] },
    { name: "sourceIds", label: "Manbalar", type: "multiselect", options: sources.map((s) => ({ value: s.id, label: s.title.slice(0, 70) })) },
    { name: "published", label: "E’lon qilingan", type: "switch" },
  ];
  const faqFields: FieldDef<Faq>[] = [
    { name: "question", label: "Savol", type: "text", required: true, max: 240, full: true },
    { name: "answer", label: "Javob", type: "textarea", required: true, max: 2000, rows: 4 },
    { name: "order", label: "Tartib raqami", type: "number" },
    { name: "published", label: "E’lon qilingan", type: "switch" },
  ];

  return (
    <>
      <AdminHeader title="Qo‘llanmalar va savollar" text="«Qo‘llanma» sahifasidagi maqolalar va FAQ. Bank yoki huquqqa oid tasdiqlanmagan faktlarni yozmang; manba bo‘lsa, uni bog‘lang." actions={<ResetButton label="Boshlang‘ich matnlarni tiklash" text="Qo‘llanmalar va savollar boshlang‘ich holatga qaytariladi." onReset={() => resetCatalog("guides")} />} />
      <div className="mb-4">
        <Tabs label="Bo‘lim" active={tab} onChange={setTab} tabs={[{ id: "guides", label: "Maqolalar", count: guides?.length }, { id: "faqs", label: "Savollar (FAQ)", count: faqs?.length }]} />
      </div>
      {tab === "guides" ? (
        <EntityCrud<Guide>
          key="guides"
          entity="guides"
          singular="Maqola"
          items={guides}
          fields={guideFields}
          emptyText="Maqolalar yo‘q."
          label={(g) => g.title}
          searchText={(g) => `${g.title} ${g.category} ${g.body}`}
          columns={[
            { header: "Sarlavha", cell: (g) => <span className="font-semibold">{g.title}</span> },
            { header: "Toifa", cell: (g) => g.category },
            { header: "Holati", cell: (g) => <Badge tone={g.published ? "success" : "neutral"}>{g.published ? "E’lon qilingan" : "Yashirilgan"}</Badge> },
            { header: "Tartib", cell: (g) => g.order },
            { header: "Yangilangan", cell: (g) => fmtDateTime(g.updatedAt) },
          ]}
          blank={() => ({ id: newId("guide"), slug: "", title: "", category: "Hamma uchun", excerpt: "", body: "## Maqsad\n\n## Qadamlar\n- \n\n## Nima qilmaslik kerak\n- ", relatedScenarioSlug: "", sourceIds: [], published: true, order: (guides?.length ?? 0) + 1, isDefault: false, updatedAt: nowIso() })}
          validate={(d, all): Record<string, string> => {
            if (!SLUG.test(d.slug)) return { slug: "Slug faqat kichik lotin harflari, raqam va chiziqchadan iborat bo‘lsin." };
            return all.some((x) => x.id !== d.id && x.slug === d.slug) ? { slug: "Bu slug band." } : {};
          }}
          onSave={async (g) => {
            await db.guides.put({ ...g, relatedScenarioSlug: g.relatedScenarioSlug || undefined, updatedAt: nowIso() });
          }}
          archive={{ isArchived: (g) => !g.published, toggle: (g) => ({ ...g, published: !g.published }) }}
          onDelete={async (g) => {
            await db.guides.delete(g.id);
          }}
          canDelete={(g) => !g.isDefault}
          editorExtra={(d) => (
            <div>
              <p className="mb-2 text-xs font-bold text-muted uppercase">Ko‘rinishi (telefon kengligida)</p>
              <div className="max-w-[390px] rounded-2xl border border-line bg-surface p-4" data-testid="guide-preview">
                <p className="text-lg font-bold">{d.title || "Sarlavha"}</p>
                <div className="mt-2">
                  <SafeText body={d.body} />
                </div>
              </div>
            </div>
          )}
        />
      ) : (
        <EntityCrud<Faq>
          key="faqs"
          entity="faqs"
          singular="Savol"
          items={faqs}
          fields={faqFields}
          emptyText="Savollar yo‘q."
          label={(f) => f.question}
          searchText={(f) => `${f.question} ${f.answer}`}
          columns={[
            { header: "Savol", cell: (f) => <span className="font-semibold">{f.question}</span> },
            { header: "Holati", cell: (f) => <Badge tone={f.published ? "success" : "neutral"}>{f.published ? "E’lon qilingan" : "Yashirilgan"}</Badge> },
            { header: "Tartib", cell: (f) => f.order },
          ]}
          blank={() => ({ id: newId("faq"), question: "", answer: "", order: (faqs?.length ?? 0) + 1, published: true, isDefault: false, updatedAt: nowIso() })}
          onSave={async (f) => {
            await db.faqs.put({ ...f, updatedAt: nowIso() });
          }}
          archive={{ isArchived: (f) => !f.published, toggle: (f) => ({ ...f, published: !f.published }) }}
          onDelete={async (f) => {
            await db.faqs.delete(f.id);
          }}
        />
      )}
    </>
  );
}

/* ---------------- Manbalar ---------------- */

export function SourcesAdmin() {
  const items = useLiveQuery(() => db.sources.toArray(), []);
  const fields: FieldDef<Source>[] = [
    { name: "title", label: "Nomi", type: "text", required: true, max: 200, full: true },
    { name: "publisher", label: "Tashkilot / nashr", type: "text", required: true, max: 160 },
    { name: "category", label: "Toifa", type: "text", required: true, max: 60 },
    { name: "url", label: "Havola (https)", type: "text", required: true, max: 500, full: true },
    { name: "publishedAt", label: "E’lon qilingan sana", type: "date" },
    { name: "note", label: "Nima uchun kerak", type: "textarea", max: 600, rows: 3 },
    { name: "status", label: "Tekshiruv holati", type: "select", options: [{ value: "not-checked", label: "Tekshirilsin" }, { value: "reviewed", label: "Ko‘rib chiqilgan" }], helper: "«Ko‘rib chiqilgan» ni faqat sahifani o‘zingiz ochib o‘qigandan keyin tanlang." },
    { name: "checkedAt", label: "Tekshirilgan sana", type: "date" },
    { name: "enabled", label: "Saytda ko‘rsatilsin", type: "switch" },
  ];
  return (
    <>
      <AdminHeader title="Manbalar" text="«Manbalar» sahifasida ko‘rinadigan tashqi havolalar. Sayt havolalarni avtomatik ochmaydi va tekshirmaydi — «ko‘rib chiqilgan» belgisi faqat sizning qo‘lda tekshiruvingizni bildiradi, bu rasmiy tasdiq emas." />
      <EntityCrud<Source>
        entity="sources"
        singular="Manba"
        items={items}
        fields={fields}
        emptyText="Manbalar yo‘q."
        label={(s) => s.title}
        searchText={(s) => `${s.title} ${s.publisher} ${s.url}`}
        columns={[
          { header: "Tashkilot", cell: (s) => s.publisher },
          { header: "Nomi", cell: (s) => <span className="font-semibold">{s.title}</span> },
          {
            header: "Havola",
            cell: (s) => (
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-primary hover:underline">
                {s.url.replace(/^https:\/\//, "").slice(0, 40)}… <ExternalLink className="size-3 shrink-0" aria-hidden />
              </a>
            ),
          },
          { header: "Holati", cell: (s) => <Badge tone={s.status === "reviewed" ? "success" : "warning"}>{s.status === "reviewed" ? "Ko‘rib chiqilgan" : "Tekshirilsin"}</Badge> },
          { header: "Tekshirilgan", cell: (s) => (s.checkedAt ? fmtDate(s.checkedAt) : "—") },
          { header: "Saytda", cell: (s) => (s.enabled ? "Ha" : "Yo‘q") },
        ]}
        filters={[{ label: "Holati", options: [{ value: "not-checked", label: "Tekshirilsin" }, { value: "reviewed", label: "Ko‘rib chiqilgan" }], test: (s, v) => s.status === v }]}
        blank={() => ({ id: newId("src"), title: "", publisher: "", url: "https://", category: "Boshqa", publishedAt: "", checkedAt: "", status: "not-checked", note: "", enabled: true, isDefault: false, updatedAt: nowIso() })}
        validate={(d) => {
          const e: Record<string, string> = {};
          try {
            const u = new URL(d.url);
            if (u.protocol !== "https:") e.url = "Faqat https:// bilan boshlanadigan havola qabul qilinadi.";
          } catch {
            e.url = "Havola noto‘g‘ri yozilgan.";
          }
          if (d.status === "reviewed" && !d.checkedAt) e.checkedAt = "«Ko‘rib chiqilgan» uchun tekshirilgan sanani kiriting.";
          return e;
        }}
        onSave={async (s) => {
          await db.sources.put({ ...s, publishedAt: s.publishedAt || undefined, checkedAt: s.status === "reviewed" ? s.checkedAt || undefined : undefined, updatedAt: nowIso() });
        }}
        archive={{ isArchived: (s) => !s.enabled, toggle: (s) => ({ ...s, enabled: !s.enabled }) }}
        onDelete={async (s) => {
          await db.sources.delete(s.id);
        }}
        canDelete={(s) => !s.isDefault}
        toolbar={<ResetButton label="Boshlang‘ich manbalarni tiklash" text="Manbalar boshlang‘ich ro‘yxatga qaytariladi va barchasi «Tekshirilsin» holatiga o‘tadi." onReset={() => resetCatalog("sources")} />}
        editorExtra={(d) => (
          <Callout tone="neutral" title="Havolani o‘zingiz ochib tekshiring">
            Sayt havolaga so‘rov yubormaydi, shuning uchun uning ishlashini avtomatik tekshirib bo‘lmaydi.{" "}
            {/^https:\/\//.test(d.url) && d.url.length > 10 && (
              <a href={d.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">
                Yangi oynada ochish
              </a>
            )}
          </Callout>
        )}
      />
    </>
  );
}
