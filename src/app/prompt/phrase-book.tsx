"use client";

import { useState } from "react";
import { CopyTextButton } from "@/components/copy-text-button";
import { HelpTip } from "@/components/help-tip";
import { PhraseForm } from "@/components/phrase-form";
import { SMALL } from "@/components/ui";
import { hasBlank, PHRASE_KIND_IDS, PHRASE_KINDS, phraseKind, sortPhrases, type PhraseKind } from "@/lib/phrases";
import { introStore } from "@/lib/workspace-store";

/** 신청에 거듭 쓰는 문장 모음. 목록에서 바로 복사하고, 그 자리에서 고친다 */
export function PhraseBook() {
  const stored = introStore.useValue();
  const phrases = sortPhrases(stored ?? []);
  const [open, setOpen] = useState<{ id: string } | { kind: PhraseKind } | null>(null);
  const missing = PHRASE_KIND_IDS.filter((k) => !phrases.some((x) => phraseKind(x) === k));

  return (
    <section id="phrases" className="mt-10 scroll-mt-20 border-t border-line pt-6">
      <h2 className="text-lg font-bold">
        자주 쓰는 문장 {phrases.length > 0 && <span className="text-sm font-normal text-muted">{phrases.length}개</span>} <HelpTip id="intro" />
      </h2>
      <p className="mt-1 text-sm text-muted">신청할 때마다 쓰는 문장을 한 번 적어 두고 바로 복사하세요. 지금 쓰는 기기에만 남아요.</p>
      <ul className="mt-3 space-y-3">
        {phrases.map((x) => (
          <li key={x.id} className="rounded-xl border border-line p-4">
            {open && "id" in open && open.id === x.id ? (
              <PhraseForm phrase={x} onClose={() => setOpen(null)} />
            ) : (
              <>
                <p className="text-xs font-semibold text-accent">{PHRASE_KINDS[phraseKind(x)].label}</p>
                <h3 className="mt-0.5 font-semibold break-words">{x.name}</h3>
                <p className="mt-1 line-clamp-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-soft">{x.text}</p>
                {hasBlank(x.text) && <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">아직 채우지 않은 [ ]가 있어요.</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <CopyTextButton text={x.text} notice="" className={SMALL} />
                  <button type="button" aria-label={`${x.name} 고치기`} onClick={() => setOpen({ id: x.id })} className={SMALL}>
                    고치기
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
      {open && "kind" in open ? (
        <div className="mt-3 rounded-xl border border-line p-4">
          <PhraseForm key={open.kind} kind={open.kind} onClose={() => setOpen(null)} />
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {(missing.length > 0 ? missing : (["intro"] as const)).map((k) => (
            <button key={k} type="button" onClick={() => setOpen({ kind: k })} className={SMALL}>
              + {missing.length > 0 ? `${PHRASE_KINDS[k].label} 적기` : "문장 더 적기"}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
