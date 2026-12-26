"use client";

import { useState } from "react";
import { TIPS, type TipId } from "@/lib/help";
import { SCRIPTS, type ScriptId } from "@/lib/pami";
import { markSeen, setAuto, useGuideState } from "./guide-store";
import { Pami } from "./pami";
import { ScriptDetails, ScriptSummary } from "./script-details";

const SMALL = "inline-flex min-h-11 items-center rounded-lg px-3 text-sm";

/**
 * 화면 제목 줄. 옆에 파미가 서 있고, 처음 온 화면이면 스스로 말풍선을 연다.
 * auto 를 끄면 눌렀을 때만 설명한다 (홈은 파미가 할 일을 먼저 권하므로).
 * '알겠어요'를 누르면 그 화면에서는 다시 나오지 않고, 파미를 누르면 언제든 다시 설명한다.
 */
export function Guide({ id, auto = true, children }: { id: ScriptId; auto?: boolean; children: React.ReactNode }) {
  const state = useGuideState();
  const [manual, setManual] = useState<boolean | null>(null); // 직접 열거나 닫았으면 그대로 따른다
  const [more, setMore] = useState(false);
  const open = manual ?? (auto && state !== null && !state.off && !state.seen.includes(id));
  const script = SCRIPTS[id];

  const close = () => {
    markSeen(id);
    setManual(false);
    setMore(false);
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
          <div className="relative min-w-0 flex-1 rounded-2xl bg-accent-soft px-4 pt-3 pb-1">
            <span aria-hidden className="absolute bottom-7 -left-1.5 h-3.5 w-3.5 rotate-45 bg-accent-soft" />
            <div className="relative">
              <ScriptSummary script={script} />
              {more && (
                <div className="mt-3 border-t border-line-strong pt-3">
                  <ScriptDetails script={script} />
                </div>
              )}
            </div>
            <div className="-mx-3 mt-1 flex flex-wrap items-center">
              <button type="button" autoFocus={manual === true} onClick={close} className={`${SMALL} font-semibold text-accent`}>
                알겠어요
              </button>
              <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className={`${SMALL} text-muted`}>
                {more ? "간단히" : "더 자세히"}
              </button>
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
