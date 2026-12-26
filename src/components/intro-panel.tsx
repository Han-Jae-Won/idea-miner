"use client";

import { useState } from "react";
import { newId } from "@/lib/browser-store";
import { introStore, type Intro } from "@/lib/workspace-store";
import { CopyTextButton } from "./copy-text-button";
import { HelpTip } from "./help-tip";
import { DANGER, FIELD, PRIMARY, SMALL, SMALL_ON } from "./ui";

const BLANK: Intro = { id: "", name: "", text: "" };

/** 신청할 때 되풀이해 쓰는 소개 문구. 공모전과 외주 목록에서 같은 것을 한 번 눌러 복사한다 */
export function IntroPanel() {
  const intros = introStore.useValue() ?? [];
  const [form, setForm] = useState<Intro | null>(null); // null = 닫힘, id 가 비었으면 새로 적는 중

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form?.text.trim()) return;
    const next = { id: form.id || newId(), name: form.name.trim() || `소개 ${intros.length + 1}`, text: form.text.trim() };
    introStore.set(form.id ? intros.map((x) => (x.id === form.id ? next : x)) : [...intros, next]);
    setForm(null);
  };

  return (
    <section aria-label="내 소개 문구" className="mt-4 rounded-xl border border-line p-3">
      <h2 className="text-sm font-bold">
        내 소개 문구 <HelpTip id="intro" />
      </h2>
      <div className="mt-1 flex flex-wrap gap-2">
        {intros.map((x) => (
          <CopyTextButton key={x.id} text={x.text} label={`${x.name} 복사`} notice="" className={SMALL} />
        ))}
        <button type="button" aria-expanded={form !== null} onClick={() => setForm(form ? null : BLANK)} className={form ? SMALL_ON : SMALL}>
          {form ? "닫기" : intros.length > 0 ? "더하기·고치기" : "+ 소개 문구 적기"}
        </button>
      </div>

      {form && (
        <form onSubmit={save} className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
          {intros.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={!form.id} onClick={() => setForm(BLANK)} className={form.id ? SMALL : SMALL_ON}>
                새로 적기
              </button>
              {intros.map((x) => (
                <button key={x.id} type="button" aria-pressed={form.id === x.id} onClick={() => setForm(x)} className={form.id === x.id ? SMALL_ON : SMALL}>
                  {x.name} 고치기
                </button>
              ))}
            </div>
          )}
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={30} aria-label="소개 문구 이름" placeholder="이름 (예: 짧은 소개)" className={FIELD} />
          <textarea
            required
            value={form.text}
            onChange={(e) => setForm({ ...form, text: e.target.value })}
            maxLength={3000}
            rows={4}
            aria-label="소개 문구"
            placeholder="예: 생활 속 불편을 앱으로 푸는 1인 개발자입니다. 지금까지 만든 것은 …"
            className={FIELD}
          />
          <div className="flex gap-2">
            <button className={`flex-1 ${PRIMARY}`}>저장하기</button>
            {form.id && (
              <button
                type="button"
                onClick={() => {
                  introStore.set(intros.filter((x) => x.id !== form.id));
                  setForm(null);
                }}
                className={DANGER}
              >
                지우기
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
