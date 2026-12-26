"use client";

import { useState, useSyncExternalStore } from "react";
import { CopyTextButton } from "@/components/copy-text-button";
import { FIELD, NOTE, PRIMARY, SECONDARY } from "@/components/ui";
import {
  formatOnePageSummary,
  getIdeaMeta,
  IDEA_STATUS_LABEL,
  IDEA_STATUS_ORDER,
  loadAllIdeaMeta,
  RATING_LABEL,
  RATING_ORDER,
  saveIdeaMeta,
  type IdeaMeta,
  type IdeaStatus,
  type RatingLevel,
} from "@/lib/local-store";
import { PROMPT_PRESETS } from "@/lib/prompt-presets";

const subscribeNoop = () => () => {};

function splitTitleAndBody(raw: string): { title: string; content: string } {
  const lines = raw.trim().split("\n");
  const title = lines[0]?.slice(0, 100) ?? "";
  return { title, content: raw.trim() };
}

/**
 * 아이디어 상세 화면 안에서 새 화면을 만들지 않고 쓰는 3가지 도구:
 * 1) 평가·상태(필요성·공모 적합·만들기 쉬움)
 * 2) 공모 신청용 한 장 요약(제목·내용 자동 채움 + 복사)
 * 3) 앱·웹 제작 요청 양식(제목·내용 자동 채움 + 기존 프롬프트 골라 묶어 복사)
 */
export function IdeaWorkbench({ id, body }: { id: number; body: string }) {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [localMeta, setLocalMeta] = useState<IdeaMeta | null>(null);
  const meta = localMeta ?? (mounted ? getIdeaMeta(loadAllIdeaMeta(), id) : getIdeaMeta({}, id));
  const { title, content } = splitTitleAndBody(body);

  const [showSummary, setShowSummary] = useState(false);
  const [showBuildForm, setShowBuildForm] = useState(false);
  const [reqTitle, setReqTitle] = useState(title);
  const [reqContent, setReqContent] = useState(content);
  const [selectedPrompts, setSelectedPrompts] = useState<string[]>(["mvp-features", "screens-data", "build-plan"]);

  const patchMeta = (patch: Partial<IdeaMeta>) => {
    const next = { ...meta, ...patch };
    saveIdeaMeta(id, next);
    setLocalMeta(next);
  };

  const patchSummary = (patch: Partial<IdeaMeta["summary"]>) => {
    patchMeta({ summary: { ...meta.summary, ...patch } });
  };

  const onePageText = formatOnePageSummary(title, content, meta.summary);

  const bundledPromptText = [
    `# 앱·웹 제작 요청서`,
    ``,
    `## 제목`,
    reqTitle.trim() || "(제목 없음)",
    ``,
    `## 아이디어 내용`,
    reqContent.trim() || "(내용 없음)",
    ``,
    `## 함께 요청할 작업`,
    ...PROMPT_PRESETS.filter((p) => selectedPrompts.includes(p.id)).map((p, idx) => `### ${idx + 1}. ${p.title}\n${p.body}`),
  ].join("\n\n");

  const togglePrompt = (pid: string) => {
    setSelectedPrompts((prev) => (prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid]));
  };

  return (
    <div className="mt-6 space-y-4">
      <section className="rounded-xl border border-line p-4">
        <h2 className="text-sm font-bold">평가 및 진행 상태</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted">진행 상태</span>
            <select
              value={meta.status}
              onChange={(e) => patchMeta({ status: e.target.value as IdeaStatus })}
              className="min-h-10 rounded-lg border border-line-strong bg-background px-2 text-sm"
            >
              {IDEA_STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {IDEA_STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </label>
          <LevelSelect label="필요성" value={meta.necessity} onChange={(v) => patchMeta({ necessity: v })} />
          <LevelSelect label="공모에 맞는 정도" value={meta.contestFit} onChange={(v) => patchMeta({ contestFit: v })} />
          <LevelSelect label="만들기 쉬운 정도" value={meta.ease} onChange={(v) => patchMeta({ ease: v })} />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setShowSummary((v) => !v)}
          className={showSummary ? PRIMARY : SECONDARY}
        >
          공모 한 장 요약 {showSummary ? "닫기" : "열기"}
        </button>
        <button
          type="button"
          onClick={() => setShowBuildForm((v) => !v)}
          className={showBuildForm ? PRIMARY : SECONDARY}
        >
          앱·웹 제작 요청 {showBuildForm ? "닫기" : "열기"}
        </button>
      </div>

      {showSummary && (
        <section className="rounded-xl border border-line p-4">
          <h2 className="text-base font-bold">공모 신청용 한 장 요약</h2>
          <p className={`mt-1 ${NOTE}`}>아이디어 제목과 내용이 자동으로 채워졌습니다. 아래 세 칸을 적어 바로 복사하세요.</p>
          <div className="mt-3 space-y-3">
            <div className="rounded-lg bg-surface px-3 py-2 text-sm">
              <p className="text-xs font-semibold text-muted">자동 입력된 아이디어</p>
              <p className="mt-1 font-medium">{title}</p>
            </div>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              해결할 불편
              <textarea
                rows={2}
                value={meta.summary.problem}
                onChange={(e) => patchSummary({ problem: e.target.value })}
                placeholder="누가 어떤 상황에서 무엇 때문에 불편한가요?"
                className={`${FIELD} font-normal`}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              만들 것
              <textarea
                rows={2}
                value={meta.summary.solution}
                onChange={(e) => patchSummary({ solution: e.target.value })}
                placeholder="어떤 기능으로 해결하는 웹/앱인가요?"
                className={`${FIELD} font-normal`}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              기대할 변화
              <textarea
                rows={2}
                value={meta.summary.impact}
                onChange={(e) => patchSummary({ impact: e.target.value })}
                placeholder="시간 절약, 비용 감소, 참여 확대 같은 기대 효과"
                className={`${FIELD} font-normal`}
              />
            </label>
            <CopyTextButton
              text={onePageText}
              label="한 장 요약 복사하기"
              copiedLabel="복사됨"
              notice="신청서에 바로 붙여 넣을 수 있어요."
              className={PRIMARY}
            />
          </div>
        </section>
      )}

      {showBuildForm && (
        <section className="rounded-xl border border-line p-4">
          <h2 className="text-base font-bold">앱·웹 제작 요청 양식</h2>
          <p className={`mt-1 ${NOTE}`}>제목과 내용을 확인하고, 함께 쓸 프롬프트를 골라 한곳에 모아 복사하세요.</p>
          <div className="mt-3 space-y-3">
            <label className="flex flex-col gap-1 text-sm font-semibold">
              제목
              <input value={reqTitle} onChange={(e) => setReqTitle(e.target.value)} className={`${FIELD} font-normal`} />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              내용
              <textarea rows={3} value={reqContent} onChange={(e) => setReqContent(e.target.value)} className={`${FIELD} font-normal`} />
            </label>
            <fieldset>
              <legend className="text-sm font-semibold">함께 모을 프롬프트 고르기</legend>
              <div className="mt-2 space-y-2">
                {PROMPT_PRESETS.map((p) => (
                  <label key={p.id} className="flex items-start gap-2 rounded-lg border border-line px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selectedPrompts.includes(p.id)}
                      onChange={() => togglePrompt(p.id)}
                      className="mt-0.5 h-4 w-4 accent-accent-strong"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="font-medium">{p.title}</span>
                      <span className="block text-xs text-muted">{p.summary}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <textarea readOnly rows={8} value={bundledPromptText} aria-label="모아진 제작 요청서" className={`${FIELD} w-full bg-surface text-xs`} />
            <CopyTextButton
              text={bundledPromptText}
              label="모은 요청 양식 복사하기"
              copiedLabel="복사됨"
              notice="코딩 AI나 기획 AI에 그대로 붙여 넣으세요."
              className={PRIMARY}
            />
          </div>
        </section>
      )}
    </div>
  );
}

function LevelSelect({ label, value, onChange }: { label: string; value: RatingLevel; onChange: (v: RatingLevel) => void }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-muted">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as RatingLevel)}
        className="min-h-10 rounded-lg border border-line-strong bg-background px-2 text-sm"
      >
        {RATING_ORDER.map((lv) => (
          <option key={lv} value={lv}>
            {RATING_LABEL[lv]}
          </option>
        ))}
      </select>
    </label>
  );
}
