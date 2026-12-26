"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { DANGER, FIELD, LINK, PRIMARY } from "@/components/ui";

type Candidate = {
  id: string;
  topic: string;
  pain: string;
  who: string;
  solution: string;
  createdAt: string;
};

const KEY = "idea-miner:candidates:v1";
const subscribeNoop = () => () => {};

function readAll(): Candidate[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Candidate[]) : [];
  } catch {
    return [];
  }
}

function writeAll(items: Candidate[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items));
  } catch {}
}

/** 통찰 하나 + 불편 하나를 골라 누구의 어떤 불편을 어떻게 풀지 적는 아이디어 후보 카드 */
export function IdeaCandidateCard({ topics, pains }: { topics: string[]; pains: string[] }) {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [local, setLocal] = useState<Candidate[] | null>(null);
  const items = local ?? (mounted ? readAll() : []);

  const [topic, setTopic] = useState(topics[0] ?? "");
  const [pain, setPain] = useState(pains[0] ?? "");
  const [who, setWho] = useState("");
  const [solution, setSolution] = useState("");

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic && !pain && !solution.trim()) return;
    const next: Candidate[] = [
      {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        topic: topic.trim() || "자유 주제",
        pain: pain.trim(),
        who: who.trim(),
        solution: solution.trim(),
        createdAt: new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10),
      },
      ...items,
    ];
    writeAll(next);
    setLocal(next);
    setWho("");
    setSolution("");
  };

  const remove = (id: string) => {
    const next = items.filter((c) => c.id !== id);
    writeAll(next);
    setLocal(next);
  };

  return (
    <section id="candidates" className="mt-10 rounded-xl border border-line bg-surface/30 p-4">
      <h2 className="text-lg font-bold">아이디어 후보 카드 ({items.length})</h2>
      <p className="mt-1 text-sm text-muted">노려볼 분야 하나와 불편 하나를 골라 누구의 불편을 어떻게 풀지 적어 두세요.</p>

      <form onSubmit={add} className="mt-3 grid gap-2 sm:grid-cols-2">
        <select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="통찰 분야" className={FIELD}>
          <option value="">분야 선택</option>
          {topics.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select value={pain} onChange={(e) => setPain(e.target.value)} aria-label="불편 문장" className={FIELD}>
          <option value="">불편 선택</option>
          {pains.map((p, idx) => (
            <option key={`${idx}-${p.slice(0, 16)}`} value={p}>
              {p.length > 40 ? `${p.slice(0, 40)}…` : p}
            </option>
          ))}
        </select>
        <input value={who} onChange={(e) => setWho(e.target.value)} placeholder="누구의 불편인가요?" aria-label="대상 사용자" className={FIELD} />
        <input
          value={solution}
          onChange={(e) => setSolution(e.target.value)}
          placeholder="어떻게 풀어 줄까요?"
          aria-label="해결 방법"
          className={FIELD}
        />
        <button type="submit" className={`${PRIMARY} sm:col-span-2`}>
          후보 카드 담기
        </button>
      </form>

      {items.length > 0 && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {items.map((c) => {
            const draft = `[${c.topic}] ${c.who ? `${c.who}를 위한 해결책` : "아이디어 후보"}\n불편: ${c.pain}\n풀이: ${c.solution}`;
            return (
              <li key={c.id} className="rounded-xl border border-line bg-background p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-accent">{c.topic}</span>
                  <button type="button" onClick={() => remove(c.id)} className={`${DANGER} min-h-7 px-2 text-[11px]`}>
                    지우기
                  </button>
                </div>
                {c.who && <p className="mt-1 font-semibold">{c.who}</p>}
                {c.pain && <p className="mt-1 text-xs text-muted">불편: {c.pain}</p>}
                {c.solution && <p className="mt-1 text-xs text-soft">풀이: {c.solution}</p>}
                <Link href={`/ideas?draft=${encodeURIComponent(draft)}`} className={`mt-2 inline-block text-xs ${LINK}`}>
                  아이디어로 옮기기 →
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
