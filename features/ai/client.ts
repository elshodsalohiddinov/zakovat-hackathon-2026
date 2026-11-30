"use client";

import { useEffect, useRef, useState } from "react";
import { AI_ERROR_TEXT, type AiErrorCode, type AiResponse } from "@/lib/ai/schemas";
import { logAudit } from "@/lib/db/repo";

export interface AiStatus {
  configured: boolean;
  enabled: boolean;
  model: string;
  env: string;
  reason: "no_key" | "disabled" | null;
  health: { lastOkAt?: string; lastErrorAt?: string; lastError?: AiErrorCode; lastMs?: number };
}

let statusPromise: Promise<AiStatus | null> | null = null;

export function fetchAiStatus(force = false): Promise<AiStatus | null> {
  if (force || !statusPromise) {
    statusPromise = fetch("/api/ai/status", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<AiStatus>) : null))
      .catch(() => null);
  }
  return statusPromise;
}

export function useAiStatus(): AiStatus | null | undefined {
  const [s, setS] = useState<AiStatus | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void fetchAiStatus().then((v) => alive && setS(v));
    return () => {
      alive = false;
    };
  }, []);
  return s;
}

export async function postAi<T>(path: "receipt" | "message" | "url" | "screenshot" | "draft", body: unknown, signal?: AbortSignal): Promise<AiResponse<T>> {
  try {
    const res = await fetch(`/api/ai/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
    const json = (await res.json().catch(() => null)) as AiResponse<T> | null;
    if (json && typeof json === "object" && "ok" in json) return json;
    return { ok: false, code: res.status === 413 ? "too_large" : "provider", message: AI_ERROR_TEXT[res.status === 413 ? "too_large" : "provider"] };
  } catch (e) {
    if ((e as { name?: string }).name === "AbortError") return { ok: false, code: "timeout", message: "So‘rov bekor qilindi." };
    return { ok: false, code: "network", message: AI_ERROR_TEXT.network };
  }
}

/** Bitta AI so'rovini boshqaradi: takroriy bosishdan himoya, bekor qilish, natija/xato holati. */
export function useAiRequest<T>() {
  const [state, setState] = useState<{ busy: boolean; result: Extract<AiResponse<T>, { ok: true }> | null; error: Extract<AiResponse<T>, { ok: false }> | null }>({ busy: false, result: null, error: null });
  const ctrl = useRef<AbortController | null>(null);
  const busyRef = useRef(false);

  async function run(path: Parameters<typeof postAi>[0], body: unknown) {
    if (busyRef.current) return null; // ikkinchi bosish yangi so'rov yubormaydi
    busyRef.current = true;
    ctrl.current = new AbortController();
    setState({ busy: true, result: null, error: null });
    const started = Date.now();
    const res = await postAi<T>(path, body, ctrl.current.signal);
    busyRef.current = false;
    // Auditga faqat tur, natija va davomiylik yoziladi — matn, rasm yoki kalit EMAS.
    void logAudit("ai", "analyze", `ai-${path}`, `Gemini ${path}: ${res.ok ? "muvaffaqiyatli" : `xato (${res.code})`}, ${Date.now() - started} ms`);
    setState(res.ok ? { busy: false, result: res, error: null } : { busy: false, result: null, error: res });
    return res;
  }

  function cancel() {
    ctrl.current?.abort();
  }

  function reset() {
    ctrl.current?.abort();
    busyRef.current = false;
    setState({ busy: false, result: null, error: null });
  }

  useEffect(() => () => ctrl.current?.abort(), []);
  return { ...state, run, cancel, reset };
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}
