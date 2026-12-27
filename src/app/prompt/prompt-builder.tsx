"use client";

import { useRef, useState } from "react";
import { FIELD, NOTE, PRIMARY, SECONDARY, SMALL } from "@/components/ui";
import { ASKS, buildApplyPrompt, buildDesignPrompt, buildPrompt, firstDraft, MODES, type Ask, type PromptSource } from "@/lib/benchmark-prompt";
import { newId } from "@/lib/browser-store";
import { kstToday } from "@/lib/format";
import { phraseKind, sortPhrases, type PhraseKind } from "@/lib/phrases";
import { introStore, promptStore, type Intro } from "@/lib/workspace-store";
import { usePromptMode } from "./prompt-mode";

const LABEL = "flex flex-col gap-1 text-sm font-semibold";

export function PromptBuilder({ source }: { source: PromptSource }) {
  const mode = usePromptMode();
  const all: readonly Ask[] = MODES[mode].asks;
  const [off, setOff] = useState<Ask[]>([]); // 끈 항목만 기억해서 종류를 오가도 고른 것이 남는다
  const asks = all.filter((a) => !off.includes(a));
  const [draft, setDraft] = useState(() => firstDraft(source));
  const [application, setApplication] = useState({ work: source.kind === "idea" ? source.subject : "", intro: "" });
  const phrases = sortPhrases(introStore.useValue() ?? []);
  const phrasesOf = (...kinds: PhraseKind[]) => phrases.filter((x) => kinds.includes(phraseKind(x)));
  const [condition, setCondition] = useState("");
  const [result, setResult] = useState<{ prompt: string; ok: boolean } | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const prompt =
    mode === "design"
      ? buildDesignPrompt(source, asks, draft, condition)
      : mode === "apply"
        ? buildApplyPrompt(source, asks, application, condition)
        : buildPrompt(source, asks, condition);
  // 복사한 뒤 내용이 바뀌면 "복사했습니다"를 지운다
  const status = result?.prompt !== prompt ? "" : result.ok ? "copied" : "failed";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setResult({ prompt, ok: true });
    } catch {
      box.current?.select(); // 복사가 막힌 브라우저에서는 직접 복사할 수 있게 전체를 골라 둔다
      setResult({ prompt, ok: false });
    }
  };

  return (
    <div className="mt-4 flex flex-col gap-4">
      {mode === "design" && (
        <>
          <p className={NOTE}>아는 만큼만 적으세요. 빈 칸은 AI가 채우도록 요청합니다.</p>
          <label className={LABEL}>
            주제
            <input
              value={draft.topic}
              onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
              maxLength={200}
              placeholder="예: 교대근무표를 가족과 공유하는 달력 위젯"
              className={`${FIELD} font-normal`}
            />
          </label>
          <label className={LABEL}>
            아이디어
            <textarea
              value={draft.idea}
              onChange={(e) => setDraft({ ...draft, idea: e.target.value })}
              maxLength={2000}
              rows={3}
              placeholder="예: 근무표 사진을 올리면 달력으로 바꿔 주고, 가족 휴대폰 위젯에 오늘 근무가 보인다"
              className={`${FIELD} font-normal`}
            />
          </label>
          <label className={LABEL}>
            꼭 있어야 할 것
            <textarea
              value={draft.requirements}
              onChange={(e) => setDraft({ ...draft, requirements: e.target.value })}
              maxLength={4000}
              rows={4}
              placeholder={"한 줄에 하나씩\n예: 근무가 바뀌면 가족에게 알림이 간다\n로그인 없이 링크로 볼 수 있다"}
              className={`${FIELD} font-normal`}
            />
          </label>
        </>
      )}
      {mode === "apply" && (
        <>
          <p className={NOTE}>아는 만큼만 적으세요. 다른 사람이 만든 글은 빼고, 불편 문장만 참고로 넣습니다.</p>
          <div>
            <label className={LABEL}>
              내가 낼 것
              <textarea
                value={application.work}
                onChange={(e) => setApplication({ ...application, work: e.target.value })}
                maxLength={6000}
                rows={3}
                placeholder="예: 근무표 사진을 가족과 함께 보는 달력으로 바꿔 주는 앱"
                className={`${FIELD} font-normal`}
              />
            </label>
            <PhraseButtons phrases={phrasesOf("reason", "effect")} onPick={(text) => setApplication({ ...application, work: append(application.work, text) })} />
          </div>
          <div>
            <label className={LABEL}>
              내 소개
              <textarea
                value={application.intro}
                onChange={(e) => setApplication({ ...application, intro: e.target.value })}
                maxLength={6000}
                rows={3}
                placeholder="예: 생활 속 불편을 앱으로 푸는 1인 개발자"
                className={`${FIELD} font-normal`}
              />
            </label>
            <PhraseButtons phrases={phrasesOf("intro", "career")} onPick={(text) => setApplication({ ...application, intro: append(application.intro, text) })} />
          </div>
        </>
      )}
      <fieldset>
        <legend className="text-sm font-semibold">AI에게 물어볼 것</legend>
        <div className="mt-1 flex flex-wrap gap-x-4 text-sm">
          {all.map((a) => (
            <label key={a} className="flex items-center min-h-11 gap-2">
              <input
                type="checkbox"
                checked={asks.includes(a)}
                disabled={asks.length === 1 && asks[0] === a} // 하나는 남아 있어야 한다
                onChange={(e) => setOff(e.target.checked ? off.filter((x) => x !== a) : [...off, a])}
                className="h-5 w-5 accent-accent-strong"
              />
              {ASKS[a]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className={LABEL}>
        내 조건 (비워 두어도 됩니다)
        <input
          value={condition}
          onChange={(e) => setCondition(e.target.value)}
          maxLength={300}
          placeholder={mode === "apply" ? "예: A4 두 장 안, 존댓말" : mode === "design" ? "예: 혼자 개발, Next.js와 Supabase, 한 달" : "예: 혼자 개발, 웹으로, 한 달 안에 첫 버전"}
          className={`${FIELD} font-normal`}
        />
      </label>
      <button onClick={copy} className={PRIMARY}>
        {status === "copied" ? "복사했습니다" : "복사하기"}
      </button>
      <p role="status" className={status ? "-mt-2 text-xs text-muted" : "sr-only"}>
        {status === "copied" && "쓰는 AI의 대화창에 붙여 넣으세요. 웹 검색을 켜면 더 정확합니다."}
        {status === "failed" && "자동 복사가 막혀 있어 아래 글을 모두 선택해 두었습니다. 직접 복사해 주세요."}
      </p>
      <textarea
        ref={box}
        readOnly
        value={prompt}
        rows={18}
        aria-label="AI에게 시킬 말"
        className="rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm leading-relaxed"
      />
      <SaveForm key={mode} text={prompt} suggested={`${source.subject.split("\n")[0].slice(0, 30)} · ${MODES[mode].label}`} />
    </div>
  );
}

/** 적어 둔 글을 지우지 않고 뒤에 잇는다. 이미 들어 있으면 그대로 둔다 */
const append = (now: string, text: string) => (now.includes(text) ? now : [now.trim(), text].filter(Boolean).join("\n"));

/** 자주 쓰는 문장을 칸에 넣는 버튼들 */
function PhraseButtons({ phrases, onPick }: { phrases: Intro[]; onPick: (text: string) => void }) {
  if (phrases.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {phrases.map((x) => (
        <button key={x.id} type="button" onClick={() => onPick(x.text)} className={SMALL}>
          {x.name} 넣기
        </button>
      ))}
    </div>
  );
}

/** 만든 프롬프트에 이름을 붙여 아래 '저장한 프롬프트'에 넣는다 */
function SaveForm({ text, suggested }: { text: string; suggested: string }) {
  const [name, setName] = useState(suggested);
  const [result, setResult] = useState<{ text: string; ok: boolean } | null>(null);
  const done = result?.text === text ? result : null; // 내용을 고치면 다시 저장할 수 있다
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const saved = { id: newId(), name: name.trim() || suggested, text, createdAt: kstToday() };
        setResult({ text, ok: promptStore.set([saved, ...promptStore.get()]) });
      }}
    >
      <label className={LABEL}>
        이름을 붙여 저장하기
        <span className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={`min-w-0 flex-1 ${FIELD} font-normal`} />
          <button disabled={done?.ok} className={`shrink-0 ${SECONDARY} disabled:opacity-60`}>
            {done?.ok ? "저장했어요" : "저장"}
          </button>
        </span>
      </label>
      <p role="status" className="mt-1 text-xs text-muted empty:hidden">
        {done && (done.ok ? "아래 ‘저장한 프롬프트’에서 다시 열 수 있어요." : "이 브라우저에 저장할 자리가 없어요. 창을 닫으면 사라지니 복사해 두세요.")}
      </p>
    </form>
  );
}
