"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Loader2, Sparkles } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/basic";
import { fmtDateTime } from "@/lib/format";
import { AI_ERROR_TEXT, type AiErrorCode } from "@/lib/ai/schemas";
import { type AiStatus, fetchAiStatus } from "@/features/ai/client";
import { logAudit } from "@/lib/db/repo";

type Probe = { state: "idle" | "busy" } | { state: "ok"; ms: number; at: string; model: string } | { state: "fail"; code: AiErrorCode; message: string };

/** Gemini holati: faqat boolean «kalit bor/yo'q», model nomi va HAQIQIY sinov natijasi. Kalit qiymati hech qachon ko'rsatilmaydi. */
export function GeminiAdmin() {
  const [status, setStatus] = useState<AiStatus | null | undefined>(undefined);
  const [probe, setProbe] = useState<Probe>({ state: "idle" });

  useEffect(() => {
    let alive = true;
    void fetchAiStatus(true).then((s) => alive && setStatus(s));
    return () => {
      alive = false;
    };
  }, []);

  async function test() {
    setProbe({ state: "busy" });
    const started = Date.now();
    try {
      const res = await fetch("/api/ai/health", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const json = (await res.json()) as { ok: boolean; ms?: number; at?: string; model?: string; code?: AiErrorCode; message?: string };
      if (json.ok) {
        setProbe({ state: "ok", ms: json.ms ?? 0, at: json.at ?? new Date().toISOString(), model: json.model ?? "" });
        await logAudit("ai", "analyze", "gemini-health", `Gemini ulanish sinovi: muvaffaqiyatli, ${json.ms ?? 0} ms`);
      } else {
        const code = json.code ?? "provider";
        setProbe({ state: "fail", code, message: json.message ?? AI_ERROR_TEXT[code] });
        await logAudit("ai", "analyze", "gemini-health", `Gemini ulanish sinovi: xato (${code}), ${Date.now() - started} ms`);
      }
    } catch {
      setProbe({ state: "fail", code: "network", message: AI_ERROR_TEXT.network });
    }
    setStatus(await fetchAiStatus(true));
  }

  const keyBadge =
    status === undefined ? <Badge>Tekshirilmoqda…</Badge> : status === null ? <Badge tone="danger">Holat olinmadi</Badge> : status.configured ? <Badge tone="success">Kalit sozlangan</Badge> : <Badge tone="warning">Kalit yo‘q</Badge>;
  const envBadge = status && (status.enabled ? <Badge tone="success">Shu muhitda yoqilgan ({status.env})</Badge> : status.reason === "disabled" ? <Badge tone="warning">Production’da o‘chiq</Badge> : null);

  return (
    <Card className="mb-5 border-tile-violet/40" data-testid="gemini-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-tile-violet-bg text-tile-violet">
            <Sparkles className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="font-bold">Google Gemini API (server orqali)</h2>
            <p className="text-sm text-muted">Chekni o‘qish, xabar tahlili, havola izohi va murojaat qoralamasi — faqat foydalanuvchi roziligi bilan.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5" data-testid="gemini-status">
          {keyBadge}
          {envBadge}
        </div>
      </div>
      <dl className="mt-3 grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[180px_1fr]">
        <dt className="text-muted">Model (GEMINI_MODEL)</dt>
        <dd className="font-mono font-semibold" data-testid="gemini-model">
          {status?.model ?? "—"}
        </dd>
        <dt className="text-muted">Oxirgi muvaffaqiyatli sinov</dt>
        <dd data-testid="gemini-last-ok">{status?.health.lastOkAt ? `${fmtDateTime(status.health.lastOkAt)} (${status.health.lastMs ?? "?"} ms)` : "Bu server ishga tushgandan beri yo‘q"}</dd>
        {status?.health.lastError && (
          <>
            <dt className="text-muted">Oxirgi xato</dt>
            <dd className="text-danger">{AI_ERROR_TEXT[status.health.lastError]}</dd>
          </>
        )}
        <dt className="text-muted">Bepul limit</dt>
        <dd>
          Qolgan limitni DalilBox bilmaydi (provayder ma’lumot bermaydi).{" "}
          <a href="https://aistudio.google.com/usage" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
            AI Studio’da ko‘rish <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </dd>
      </dl>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={test} disabled={probe.state === "busy" || !status?.enabled} data-testid="gemini-test">
          {probe.state === "busy" && <Loader2 className="size-4 animate-spin" aria-hidden />} Ulanishni sinash (haqiqiy so‘rov)
        </Button>
        {probe.state === "ok" && (
          <Badge tone="success">
            <span data-testid="gemini-test-ok">
              ISHLAYAPTI · {probe.model} · {probe.ms} ms · {fmtDateTime(probe.at)}
            </span>
          </Badge>
        )}
        {probe.state === "fail" && (
          <span className="text-sm font-semibold text-danger" data-testid="gemini-test-fail" data-code={probe.code}>
            {probe.message}
          </span>
        )}
      </div>
      <p className="mt-2 text-xs text-muted">
        Sinov shaxsiy ma’lumotsiz kichik matn yuboradi va 15 soniyada bir martadan ko‘p ishlamaydi. Kalit faqat serverdagi <code>.env.local</code> da; bu sahifa va brauzer uni ko‘rmaydi. Production’da AI endpointlari autentifikatsiya va bardoshli kvota bo‘lmaguncha yopiq.
      </p>
    </Card>
  );
}
