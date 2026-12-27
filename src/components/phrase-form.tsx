"use client";

import { useState } from "react";
import { newId } from "@/lib/browser-store";
import { hasBlank, PHRASE_KIND_IDS, PHRASE_KINDS, phraseKind, phraseName, type PhraseKind } from "@/lib/phrases";
import { introStore, type Intro } from "@/lib/workspace-store";
import { DANGER, FIELD, PRIMARY, SECONDARY, SMALL, SMALL_ON } from "./ui";

/** 신청에 쓰는 문장 하나를 새로 적거나(phrase 없음) 고치는 칸 */
export function PhraseForm({ phrase, kind: first = "intro", onClose }: { phrase?: Intro; kind?: PhraseKind; onClose: () => void }) {
  const [kind, setKind] = useState<PhraseKind>(phrase ? phraseKind(phrase) : first);
  const [name, setName] = useState(phrase?.name ?? "");
  const [text, setText] = useState(phrase?.text ?? "");
  const [failed, setFailed] = useState(false);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const list = introStore.get();
    const others = list.filter((x) => x.id !== phrase?.id);
    const next: Intro = { id: phrase?.id ?? newId(), kind, name: name.trim() || phraseName(others, kind), text: text.trim() };
    const ok = introStore.set(phrase ? list.map((x) => (x.id === phrase.id ? next : x)) : [...list, next]);
    if (ok) onClose();
    else setFailed(true);
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-2">
      <div role="group" aria-label="문장 종류" className="flex flex-wrap gap-2">
        {PHRASE_KIND_IDS.map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={kind === k ? SMALL_ON : SMALL}>
            {PHRASE_KINDS[k].label}
          </button>
        ))}
      </div>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} aria-label="문장 이름" placeholder="이름 (비워 두면 종류로 지어요)" className={FIELD} />
      <textarea
        required
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={3000}
        rows={5}
        aria-label={`${PHRASE_KINDS[kind].label} 문장`}
        placeholder={`예: ${PHRASE_KINDS[kind].frame}`}
        className={FIELD}
      />
      {!text.trim() && (
        <button type="button" onClick={() => setText(PHRASE_KINDS[kind].frame)} className={`self-start ${SMALL}`}>
          빈칸만 채우는 틀 넣기
        </button>
      )}
      {hasBlank(text) && <p className="text-xs text-muted">[ ] 안을 내 이야기로 바꿔 주세요.</p>}
      {failed && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          이 브라우저에 저장할 자리가 없어요. 창을 닫으면 사라지니 따로 적어 두세요.
        </p>
      )}
      <div className="flex gap-2">
        <button className={`flex-1 ${PRIMARY}`}>저장하기</button>
        <button type="button" onClick={onClose} className={SECONDARY}>
          닫기
        </button>
        {phrase && (
          <button
            type="button"
            onClick={() => {
              introStore.set(introStore.get().filter((x) => x.id !== phrase.id));
              onClose();
            }}
            className={DANGER}
          >
            지우기
          </button>
        )}
      </div>
    </form>
  );
}
