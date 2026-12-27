"use client";

import Link from "next/link";
import { useState } from "react";
import { sortPhrases } from "@/lib/phrases";
import { to } from "@/lib/routes";
import { introStore } from "@/lib/workspace-store";
import { CopyTextButton } from "./copy-text-button";
import { HelpTip } from "./help-tip";
import { PhraseForm } from "./phrase-form";
import { SMALL, SMALL_ON } from "./ui";

/** 공모전과 외주 목록 위에서 자주 쓰는 문장을 한 번 눌러 복사한다. 전체를 보고 고치는 곳은 프롬프트 화면의 문장 모음이다 */
export function IntroPanel() {
  const phrases = sortPhrases(introStore.useValue() ?? []);
  const [adding, setAdding] = useState(false);

  return (
    <section aria-label="자주 쓰는 문장" className="mt-4 rounded-xl border border-line p-3">
      <h2 className="text-sm font-bold">
        자주 쓰는 문장 <HelpTip id="intro" />
      </h2>
      <div className="mt-1 flex flex-wrap gap-2">
        {phrases.map((x) => (
          <CopyTextButton key={x.id} text={x.text} label={`${x.name} 복사`} notice="" className={SMALL} />
        ))}
        <button type="button" aria-expanded={adding} onClick={() => setAdding(!adding)} className={adding ? SMALL_ON : SMALL}>
          + 문장 적기
        </button>
        {phrases.length > 0 && (
          <Link href={`${to("prompt")}#phrases`} className={SMALL}>
            모두 보고 고치기
          </Link>
        )}
      </div>
      {adding && (
        <div className="mt-3 border-t border-line pt-3">
          <PhraseForm onClose={() => setAdding(false)} />
        </div>
      )}
    </section>
  );
}
