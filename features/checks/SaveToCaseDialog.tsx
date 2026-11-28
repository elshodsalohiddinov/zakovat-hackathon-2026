"use client";

import { useState } from "react";
import { CircleCheck } from "lucide-react";
import type { AnalysisResult, OwnerRole } from "@/types/domain";
import { Button, ButtonLink, Callout } from "@/components/ui/basic";
import { Input, Select } from "@/components/ui/form";
import { Dialog, useToast } from "@/components/ui/overlay";
import { useCases, useScenarios } from "@/lib/db/hooks";
import { addAttachment, addObservation, createCase } from "@/lib/db/repo";
import { storageMessage } from "@/lib/db/db";
import { ROLE_LABEL } from "@/lib/format";
import { newId, nowIso } from "@/lib/security/sanitize";

interface Props {
  open: boolean;
  onClose: () => void;
  result: AnalysisResult;
  inputSummary: string;
  file?: File | null;
  scenarioSlug?: string;
  defaultTitle: string;
  defaultRole?: OwnerRole;
  isDemo?: boolean;
}

/** Tekshiruv natijasini yangi yoki mavjud ishga qayd sifatida saqlaydi (faqat shu qurilmada). */
export function SaveToCaseDialog({ open, onClose, result, inputSummary, file, scenarioSlug, defaultTitle, defaultRole = "buyer", isDemo }: Props) {
  const cases = useCases();
  const scenarios = useScenarios(true);
  const toast = useToast();
  const list = Array.isArray(cases) ? cases : [];
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [title, setTitle] = useState(defaultTitle);
  const [role, setRole] = useState<OwnerRole>(defaultRole);
  const [slug, setSlug] = useState(scenarioSlug ?? "");
  const [caseId, setCaseId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);

  function close() {
    setSavedId(null);
    setError("");
    onClose();
  }

  async function save() {
    setError("");
    if (mode === "new" && !title.trim()) return setError("Ish sarlavhasini kiriting.");
    if (mode === "existing" && !caseId) return setError("Ishni tanlang.");
    setBusy(true);
    try {
      let id = caseId;
      if (mode === "new") {
        const record = await createCase({
          ownerRole: role,
          scenario: scenarios.find((s) => s.slug === slug),
          title,
          observations: [{ id: newId("obs"), createdAt: nowIso(), inputSummary: inputSummary.slice(0, 600), result }],
          isDemo,
        });
        id = record.id;
      } else {
        await addObservation(id, { inputSummary, result });
      }
      if (file) await addAttachment(id, file, { sourceDescription: "Tekshiruv markazidan qo‘shilgan" });
      setSavedId(id);
      toast("Tekshiruv natijasi shu qurilmadagi ishga saqlandi.");
    } catch (e) {
      setError(storageMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Dalillarimga qo‘shish"
      testId="save-dialog"
      footer={
        savedId ? (
          <>
            <ButtonLink href={`/murojaat?case=${savedId}`} variant="outline" data-testid="go-complaint">
              Murojaatga o‘tish
            </ButtonLink>
            <ButtonLink href={`/dalillar/${savedId}`} data-testid="open-case">
              Ishni ochish
            </ButtonLink>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={close}>
              Bekor qilish
            </Button>
            <Button onClick={save} loading={busy} data-testid="save-case">
              Saqlash
            </Button>
          </>
        )
      }
    >
      {savedId ? (
        <div className="flex flex-col items-center py-4 text-center" data-testid="save-success">
          <CircleCheck className="size-12 text-success" aria-hidden />
          <p className="mt-2 text-lg font-bold">Saqlandi</p>
          <p className="mt-1 text-sm text-muted">Natija faqat shu qurilmadagi brauzeringizda saqlanadi. Endi dalil fayllarini qo‘shishingiz yoki murojaat tayyorlashingiz mumkin.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Qayerga saqlash">
            {(["new", "existing"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                disabled={m === "existing" && list.length === 0}
                onClick={() => setMode(m)}
                className={`min-h-11 rounded-xl border px-3 text-sm font-semibold transition-colors disabled:opacity-50 ${mode === m ? "border-primary bg-tint text-primary-dark" : "border-line bg-surface"}`}
              >
                {m === "new" ? "Yangi ish" : `Mavjud ish (${list.length})`}
              </button>
            ))}
          </div>
          {mode === "new" ? (
            <>
              <Input label="Ish sarlavhasi" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} required data-testid="save-title" />
              <div className="grid gap-3 sm:grid-cols-2">
                <Select label="Rolingiz" value={role} onChange={(e) => setRole(e.target.value as OwnerRole)}>
                  {(Object.keys(ROLE_LABEL) as OwnerRole[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABEL[r]}
                    </option>
                  ))}
                </Select>
                <Select label="Holat turi" value={slug} onChange={(e) => setSlug(e.target.value)}>
                  <option value="">Tanlanmagan</option>
                  {scenarios
                    .filter((s) => s.status === "active" || s.slug === slug)
                    .map((s) => (
                      <option key={s.id} value={s.slug}>
                        {s.titleUz}
                      </option>
                    ))}
                </Select>
              </div>
            </>
          ) : (
            <Select label="Qaysi ishga qo‘shilsin?" value={caseId} onChange={(e) => setCaseId(e.target.value)} required data-testid="save-existing">
              <option value="">Tanlang…</option>
              {list.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </Select>
          )}
          {file && <p className="text-sm text-muted">Fayl ham dalil sifatida qo‘shiladi: {file.name}</p>}
          {error && (
            <Callout tone="danger" role="alert">
              {error}
            </Callout>
          )}
          <p className="text-xs text-muted">Ma’lumot serverga yuborilmaydi. Brauzer ma’lumotlari tozalansa, u ham o‘chadi.</p>
        </div>
      )}
    </Dialog>
  );
}
