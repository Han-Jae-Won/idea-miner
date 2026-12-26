"use client";

import { useEffect, useState } from "react";

const RESET_MS = 2200;

/** 클립보드에 넣고, 잠깐 동안 결과를 알려 준다 */
export function useCopy() {
  const [result, setResult] = useState<{ ok: boolean } | null>(null);
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), RESET_MS);
    return () => clearTimeout(timer);
  }, [result]);
  const copy = async (text: string) => {
    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      ok = false;
    }
    setResult({ ok });
  };
  return { status: result === null ? ("idle" as const) : result.ok ? ("copied" as const) : ("failed" as const), copy };
}
