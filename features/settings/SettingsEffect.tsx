"use client";

import { useEffect } from "react";
import { useSetting } from "@/lib/db/hooks";

/** Lokal sozlamalarni (ixcham kartalar, animatsiyani kamaytirish) <html> atributlariga qo'llaydi. */
export function SettingsEffect() {
  const compact = useSetting("compact");
  const reduce = useSetting("reduceMotion");
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.compact = compact === "true" ? "true" : "false";
    root.dataset.reduceMotion = reduce === "true" ? "true" : "false";
  }, [compact, reduce]);
  return null;
}
