"use client";

import Link from "next/link";
import { useState } from "react";
import { TIPS, type TipId } from "@/lib/help";
import { SCRIPTS, type ScriptId } from "@/lib/pami";
import { markSeen, setAuto, useGuideState } from "./guide-store";
import { Pami } from "./pami";

const SMALL = "inline-flex min-h-11 items-center rounded-lg px-3 text-sm";

/**
 * 화면 제목 줄. 옆에 파미가 서 있고, 처음 온 화면이면 스스로 말풍선을 연다.
 * '알겠어요'를 누르면 그 화면에서는 다시 나오지 않고, 파미를 누르면 언제든 다시 설명한다.
 */
export function Guide({ id, children }: { id: ScriptId; children: React.ReactNode }) {
  const state = useGuideState();
  const [manual, setManual] = useState<boolean | null>(null); // 직접 열거나 닫았으면 그대로 따른다
  const [step, setStep] = useState(0);
  const open = manual ?? (state !== null && !state.off && !state.seen.includes(id));
  const lines = SCRIPTS[id];
  const line = lines[step];
  const last = step === lines.length - 1;

  const close = () => {
    markSeen(id);
    setManual(false);
    setStep(0);
  };

  return (
    <>
      <div className="flex min-h-11 items-center gap-1.5">
        {children}
        {!open && (
          <button
            type="button"
            autoFocus={manual === false} // 말풍선을 닫으면 누르던 자리로 돌아온다
            aria-label="파미에게 설명 듣기"
            data-tip={Object.hasOwn(TIPS, id) ? TIPS[id as TipId].text : "누르면 이 화면을 설명해 드려요."}
            onClick={() => setManual(true)}
            className="relative -my-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-surface"
          >
            <Pami size={32} />
            <span aria-hidden className="absolute top-0 right-0 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-accent-strong text-[11px] font-bold text-white">
              ?
            </span>
          </button>
        )}
      </div>
      {open && (
        <section aria-label="파미의 설명" className="pami-in mt-2 mb-3 flex items-end gap-3">
          <Pami size={68} />
          <div className="relative min-w-0 flex-1 rounded-2xl bg-accent-soft px-4 pt-3 pb-1.5">
            <span aria-hidden className="absolute bottom-7 -left-1.5 h-3.5 w-3.5 rotate-45 bg-accent-soft" />
            <p aria-live="polite" className="relative text-base leading-relaxed">
              {line.text}
            </p>
            {line.go && (
              <Link href={line.go.href} onClick={() => markSeen(id)} className="mt-1 inline-flex min-h-11 items-center font-semibold text-accent">
                {line.go.label} →
              </Link>
            )}
            <div className="-mx-3 mt-0.5 flex flex-wrap items-center">
              <button type="button" autoFocus={manual === true} onClick={() => (last ? close() : setStep(step + 1))} className={`${SMALL} font-semibold text-accent`}>
                {last ? "알겠어요" : "다음"}
              </button>
              {!last && (
                <button type="button" onClick={close} className={`${SMALL} text-muted`}>
                  그만 듣기
                </button>
              )}
              {lines.length > 1 && (
                <span className="ml-auto px-3 text-xs text-muted tabular-nums">
                  {step + 1} / {lines.length}
                </span>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

/** 도움말 센터의 스위치: 파미가 새 화면에서 스스로 나올지 */
export function GuideSwitch() {
  const on = !(useGuideState()?.off ?? false);
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border border-line px-4 py-2">
      <span>
        <span className="block text-sm font-semibold">파미가 먼저 설명하기</span>
        <span className="block text-sm text-muted">{on ? "처음 여는 화면마다 파미가 나와요." : "파미를 눌렀을 때만 설명해요."}</span>
      </span>
      <input type="checkbox" checked={on} onChange={(e) => setAuto(e.target.checked)} className="h-6 w-6 shrink-0 accent-accent-strong" />
    </label>
  );
}
