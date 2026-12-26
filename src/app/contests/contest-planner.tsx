"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { DeadlineBadge } from "@/components/deadline-badge";
import { DANGER, Empty, FIELD, LINK, LIST, PRIMARY, SECONDARY } from "@/components/ui";
import { daysLeft, safeUrl } from "@/lib/contests";
import {
  loadContestHistory,
  loadContestSchedule,
  saveContestHistory,
  saveContestSchedule,
  sortScheduleByDeadline,
  type ContestHistoryItem,
  type ContestScheduleItem,
} from "@/lib/local-store";

export type IdeaOption = { id: number; title: string };

const subscribeNoop = () => () => {};

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function ContestPlanner({ ideas }: { ideas: IdeaOption[] }) {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [openTab, setOpenTab] = useState<"none" | "schedule" | "history">("none");

  const [scheduleState, setScheduleState] = useState<ContestScheduleItem[] | null>(null);
  const [historyState, setHistoryState] = useState<ContestHistoryItem[] | null>(null);

  const schedules = sortScheduleByDeadline(scheduleState ?? (mounted ? loadContestSchedule() : []));
  const histories = historyState ?? (mounted ? loadContestHistory() : []);

  // 공모 일정 입력 칸
  const [sTitle, setSTitle] = useState("");
  const [sDeadline, setSDeadline] = useState("");
  const [sUrl, setSUrl] = useState("");
  const [sIdeaId, setSIdeaId] = useState("");

  // 신청 기록 입력 칸
  const [hName, setHName] = useState("");
  const [hResult, setHResult] = useState("제출 완료");
  const [hFeedback, setHFeedback] = useState("");
  const [hNext, setHNext] = useState("");
  const [hIdeaId, setHIdeaId] = useState("");
  const [hQuery, setHQuery] = useState("");

  const addSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sTitle.trim()) return;
    const idea = ideas.find((i) => String(i.id) === sIdeaId);
    const next: ContestScheduleItem[] = [
      ...schedules,
      {
        id: newId(),
        title: sTitle.trim(),
        deadline: sDeadline,
        url: sUrl.trim(),
        ideaId: idea ? String(idea.id) : "",
        ideaTitle: idea ? idea.title : "",
      },
    ];
    saveContestSchedule(next);
    setScheduleState(next);
    setSTitle("");
    setSDeadline("");
    setSUrl("");
    setSIdeaId("");
  };

  const removeSchedule = (id: string) => {
    const next = schedules.filter((x) => x.id !== id);
    saveContestSchedule(next);
    setScheduleState(next);
  };

  const addHistory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hName.trim()) return;
    const idea = ideas.find((i) => String(i.id) === hIdeaId);
    const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
    const next: ContestHistoryItem[] = [
      {
        id: newId(),
        contestName: hName.trim(),
        result: hResult.trim() || "제출 완료",
        feedback: hFeedback.trim(),
        nextChange: hNext.trim(),
        ideaId: idea ? String(idea.id) : "",
        ideaTitle: idea ? idea.title : "",
        appliedAt: today,
      },
      ...histories,
    ];
    saveContestHistory(next);
    setHistoryState(next);
    setHName("");
    setHResult("제출 완료");
    setHFeedback("");
    setHNext("");
    setHIdeaId("");
  };

  const removeHistory = (id: string) => {
    const next = histories.filter((x) => x.id !== id);
    saveContestHistory(next);
    setHistoryState(next);
  };

  const now = new Date();
  const filteredHistory = hQuery.trim()
    ? histories.filter((h) =>
        [h.contestName, h.result, h.feedback, h.nextChange, h.ideaTitle].join(" ").toLowerCase().includes(hQuery.trim().toLowerCase()),
      )
    : histories;

  return (
    <section className="mt-4 rounded-xl border border-line bg-surface/40 p-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setOpenTab((t) => (t === "schedule" ? "none" : "schedule"))}
          className={openTab === "schedule" ? `${PRIMARY} min-h-10 px-3 text-[13px]` : `${SECONDARY} min-h-10 px-3 text-[13px]`}
        >
          내 공모 일정 ({schedules.length})
        </button>
        <button
          type="button"
          onClick={() => setOpenTab((t) => (t === "history" ? "none" : "history"))}
          className={openTab === "history" ? `${PRIMARY} min-h-10 px-3 text-[13px]` : `${SECONDARY} min-h-10 px-3 text-[13px]`}
        >
          신청 기록 ({histories.length})
        </button>
      </div>

      {openTab === "schedule" && (
        <div className="mt-4 space-y-4 border-t border-line pt-4">
          <form onSubmit={addSchedule} className="grid gap-2 sm:grid-cols-2">
            <input
              required
              value={sTitle}
              onChange={(e) => setSTitle(e.target.value)}
              placeholder="공모 이름"
              aria-label="공모 이름"
              className={FIELD}
            />
            <input
              type="date"
              value={sDeadline}
              onChange={(e) => setSDeadline(e.target.value)}
              aria-label="마감일"
              className={FIELD}
            />
            <input
              type="url"
              value={sUrl}
              onChange={(e) => setSUrl(e.target.value)}
              placeholder="신청 주소 (https://...)"
              aria-label="신청 주소"
              className={FIELD}
            />
            <select value={sIdeaId} onChange={(e) => setSIdeaId(e.target.value)} aria-label="연결할 아이디어" className={FIELD}>
              <option value="">연결할 아이디어 선택 (선택)</option>
              {ideas.map((i) => (
                <option key={i.id} value={String(i.id)}>
                  {i.title}
                </option>
              ))}
            </select>
            <button type="submit" className={`${PRIMARY} sm:col-span-2`}>
              공모 일정 추가
            </button>
          </form>

          {schedules.length === 0 ? (
            <Empty>직접 추가한 공모 일정이 없습니다. 위 칸에서 이름과 마감일을 적어 보세요.</Empty>
          ) : (
            <ul className={LIST}>
              {schedules.map((item) => {
                const dDay = item.deadline ? daysLeft(item.deadline, now) : null;
                const url = safeUrl(item.url);
                return (
                  <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <DeadlineBadge dDay={dDay} compact />
                        <span className="font-semibold break-words">{item.title}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {item.deadline ? `${item.deadline.replaceAll("-", ".")} 마감` : "마감일 미정"}
                        {item.ideaTitle && (
                          <>
                            {" · "}
                            {item.ideaId ? (
                              <Link href={`/ideas/${item.ideaId}`} className={LINK}>
                                {item.ideaTitle}
                              </Link>
                            ) : (
                              item.ideaTitle
                            )}
                          </>
                        )}
                      </p>
                      {url && (
                        <a href={url} target="_blank" rel="noopener noreferrer" className={`mt-1 inline-block text-xs ${LINK}`}>
                          신청 주소 열기 ↗
                        </a>
                      )}
                    </div>
                    <button type="button" onClick={() => removeSchedule(item.id)} className={`${DANGER} min-h-9 px-2.5 text-xs`}>
                      지우기
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {openTab === "history" && (
        <div className="mt-4 space-y-4 border-t border-line pt-4">
          <form onSubmit={addHistory} className="grid gap-2 sm:grid-cols-2">
            <input
              required
              value={hName}
              onChange={(e) => setHName(e.target.value)}
              placeholder="신청한 공모 이름"
              aria-label="신청한 공모 이름"
              className={FIELD}
            />
            <input
              value={hResult}
              onChange={(e) => setHResult(e.target.value)}
              placeholder="결과 (예: 제출 완료, 본선, 탈락)"
              aria-label="결과"
              className={FIELD}
            />
            <select value={hIdeaId} onChange={(e) => setHIdeaId(e.target.value)} aria-label="연결한 아이디어" className={`${FIELD} sm:col-span-2`}>
              <option value="">연결한 아이디어 선택 (선택)</option>
              {ideas.map((i) => (
                <option key={i.id} value={String(i.id)}>
                  {i.title}
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              value={hFeedback}
              onChange={(e) => setHFeedback(e.target.value)}
              placeholder="받은 의견"
              aria-label="받은 의견"
              className={FIELD}
            />
            <textarea
              rows={2}
              value={hNext}
              onChange={(e) => setHNext(e.target.value)}
              placeholder="다음에 바꿀 점"
              aria-label="다음에 바꿀 점"
              className={FIELD}
            />
            <button type="submit" className={`${PRIMARY} sm:col-span-2`}>
              신청 기록 남기기
            </button>
          </form>

          {histories.length > 0 && (
            <input
              type="search"
              value={hQuery}
              onChange={(e) => setHQuery(e.target.value)}
              placeholder="지난 기록 찾기 (공모명·의견·바꿀 점)"
              aria-label="지난 신청 기록 검색"
              className={`w-full ${FIELD}`}
            />
          )}

          {filteredHistory.length === 0 ? (
            <Empty>{histories.length === 0 ? "아직 남긴 신청 기록이 없습니다." : "검색어와 맞는 신청 기록이 없습니다."}</Empty>
          ) : (
            <ul className="space-y-3">
              {filteredHistory.map((h) => (
                <li key={h.id} className="rounded-xl border border-line bg-background p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold break-words">{h.contestName}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {h.appliedAt} · <span className="font-semibold text-accent">{h.result}</span>
                        {h.ideaTitle && (
                          <>
                            {" · "}
                            {h.ideaId ? (
                              <Link href={`/ideas/${h.ideaId}`} className={LINK}>
                                {h.ideaTitle}
                              </Link>
                            ) : (
                              h.ideaTitle
                            )}
                          </>
                        )}
                      </p>
                    </div>
                    <button type="button" onClick={() => removeHistory(h.id)} className={`${DANGER} min-h-8 px-2 text-xs`}>
                      지우기
                    </button>
                  </div>
                  {h.feedback && (
                    <p className="mt-2 text-sm">
                      <span className="font-semibold text-soft">받은 의견: </span>
                      {h.feedback}
                    </p>
                  )}
                  {h.nextChange && (
                    <p className="mt-1 text-sm">
                      <span className="font-semibold text-accent">다음에 바꿀 점: </span>
                      {h.nextChange}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
