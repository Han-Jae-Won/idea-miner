"use client";

import { useState } from "react";
import { CopyLinkButton } from "@/components/copy-link-button";
import { Empty, FIELD, LIST, PRIMARY, SECONDARY, SMALL } from "@/components/ui";
import { trackedStore } from "@/lib/activity-store";
import { newId } from "@/lib/browser-store";
import { safeUrl } from "@/lib/contests";
import { kstToday } from "@/lib/format";
import { ORIGINS, webAddress, workStore, type Origin, type Work } from "@/lib/workspace-store";

const BLANK = { id: "", name: "", url: "", origin: ORIGINS[0] as Origin, from: "", memo: "" };
const LABEL = "flex flex-col gap-1 text-sm font-semibold";
const INPUT = `${FIELD} font-normal`;

/** 만든 앱·웹의 주소와 무엇에서 시작했는지를 적어 두는 목록 */
export function WorkList() {
  const works = workStore.useValue();
  const tracked = Object.values(trackedStore.useValue() ?? {});
  const [form, setForm] = useState<typeof BLANK | null>(null);
  const [badUrl, setBadUrl] = useState(false);
  if (works === null) return null;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form?.name.trim()) return;
    const url = webAddress(form.url);
    if (form.url.trim() && !url) return setBadUrl(true);
    const old = works.find((w) => w.id === form.id);
    const next: Work = {
      id: old?.id ?? newId(),
      createdAt: old?.createdAt ?? kstToday(),
      name: form.name.trim(),
      url,
      origin: form.origin,
      from: form.from.trim(),
      memo: form.memo.trim(),
    };
    workStore.set(old ? works.map((w) => (w.id === old.id ? next : w)) : [next, ...works]);
    setForm(null);
  };
  const edit = (next: typeof BLANK | null) => {
    setForm(next);
    setBadUrl(false);
  };

  return (
    <>
      {form ? (
        <form onSubmit={save} className="mt-4 flex flex-col gap-3 rounded-xl border border-line p-4">
          <label className={LABEL}>
            이름
            <input required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={80} placeholder="예: 교대근무 달력" className={INPUT} />
          </label>
          <label className={LABEL}>
            주소
            <input
              value={form.url}
              onChange={(e) => {
                setForm({ ...form, url: e.target.value });
                setBadUrl(false);
              }}
              inputMode="url"
              autoCapitalize="none"
              maxLength={500}
              aria-invalid={badUrl}
              placeholder="예: my-calendar.vercel.app"
              className={INPUT}
            />
            {badUrl && (
              <span role="alert" className="text-xs font-normal text-red-600 dark:text-red-400">
                열 수 있는 주소가 아니에요. 다시 확인해 주세요.
              </span>
            )}
          </label>
          <label className={LABEL}>
            무엇에서 시작했나요?
            <select value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value as Origin })} className={INPUT}>
              {ORIGINS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
          <label className={LABEL}>
            어떤 {form.origin === "내 생각" ? "생각" : form.origin}인가요?
            <input value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} list="work-from" maxLength={300} placeholder="예: 2027 공공데이터 활용 공모전" className={INPUT} />
            <datalist id="work-from">
              {tracked
                .filter((t) => (form.origin === "공모전" ? t.kind === "contest" : form.origin === "외주 공고" && t.kind === "bid"))
                .map((t) => (
                  <option key={t.key} value={t.title} />
                ))}
            </datalist>
          </label>
          <label className={LABEL}>
            다음에 쓸 메모
            <textarea value={form.memo} onChange={(e) => setForm({ ...form, memo: e.target.value })} rows={2} maxLength={2000} placeholder="예: 신청 글에 쓸 자랑거리, 다음에 고칠 점" className={INPUT} />
          </label>
          <div className="flex gap-2">
            <button className={`flex-1 ${PRIMARY}`}>저장하기</button>
            <button type="button" onClick={() => edit(null)} className={SECONDARY}>
              취소
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => edit(BLANK)} className={`mt-4 w-full ${PRIMARY}`}>
          + 만든 것 적기
        </button>
      )}

      {works.length === 0 && !form && <Empty>아직 적은 것이 없어요. 앱이나 웹을 만들면 주소와 시작한 까닭을 적어 두세요.</Empty>}
      <ul className={`mt-4 ${LIST}`}>
        {works.map((w) => {
          const url = safeUrl(w.url);
          return (
            <li key={w.id} className="py-4">
              <h2 className="font-semibold break-words">{w.name}</h2>
              {url && (
                <a href={url} target="_blank" rel="noopener noreferrer" className="mt-0.5 block truncate py-1 text-sm text-accent">
                  {url.replace(/^https?:\/\/|\/$/g, "")} ↗
                </a>
              )}
              <p className="mt-1 text-sm break-words text-soft">
                <span className="mr-1.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-xs text-accent">{w.origin}</span>
                {w.from}
              </p>
              {w.memo && <p className="mt-1.5 text-sm leading-relaxed break-words whitespace-pre-wrap text-muted">{w.memo}</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                {url && <CopyLinkButton url={url} className={SMALL} />}
                <button type="button" onClick={() => edit(w)} className={SMALL}>
                  고치기
                </button>
                <details className="text-[13px] text-muted">
                  <summary className="flex min-h-10 cursor-pointer items-center px-2">지우기</summary>
                  <button type="button" onClick={() => workStore.set(works.filter((x) => x.id !== w.id))} className="min-h-10 px-2 font-semibold text-red-600 dark:text-red-400">
                    정말 지울게요
                  </button>
                </details>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
