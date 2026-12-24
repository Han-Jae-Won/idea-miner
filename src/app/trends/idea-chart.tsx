"use client";

import Link from "next/link";
import { useState, type PointerEvent } from "react";

export type IdeaPoint = {
  topic: string;
  /** 최근 기간에 올라온 글 수 */
  recentCnt: number;
  /** 관심도를 계산한 글이 적어 우연일 수 있음 */
  few: boolean;
  /** 같은 달 글끼리 비교한 조회수 순위 평균 (0~100, 50이 보통) */
  interest: number;
  /** 글 비중 변화 (%p) */
  change: number;
  /** gap: 노려볼 만함, rising: 관심은 높지만 이미 빠르게 느는 중, none: 나머지 */
  status: "gap" | "rising" | "none";
};

type Box = { x: number; y: number; w: number; h: number };

const W = 360;
const H = 350;
const PLOT = { left: 30, right: W - 10, top: 12, bottom: H - 36 };
const FONT = 11;

const MARK: Record<IdeaPoint["status"], string> = {
  gap: "text-blue-600 dark:text-[#338ced]",
  rising: "text-[#f47230] dark:text-[#e76624]",
  none: "text-zinc-400 dark:text-zinc-500",
};

type Props = { points: IdeaPoint[]; maxCnt: number; minInterest: number; recentMonths: number; fewPosts: number };

export function IdeaChart({ points, maxCnt, minInterest, recentMonths, fewPosts }: Props) {
  const ranked = [...points].sort((a, b) => order(a) - order(b) || Number(a.few) - Number(b.few) || b.interest - a.interest);
  const [picked, setPicked] = useState<string | null>(null);
  const active = ranked.find((p) => p.topic === picked) ?? ranked[0];
  if (!active) return <p className="mt-3 text-sm text-zinc-500">아직 분류된 글이 없습니다.</p>;

  // 글 수는 몇 분야에 몰려 있어 제곱근 눈금으로 적은 쪽을 넓게 펼친다
  const xMax = Math.max(10, maxCnt, ...points.map((p) => p.recentCnt)) * 1.08;
  const yLow = Math.min(45, ...points.map((p) => p.interest)) - 2;
  const yHigh = Math.ceil((Math.max(minInterest + 5, ...points.map((p) => p.interest)) + 2) / 5) * 5;
  const x = (n: number) => PLOT.left + Math.sqrt(n / xMax) * (PLOT.right - PLOT.left);
  const y = (n: number) => PLOT.bottom - ((n - yLow) / (yHigh - yLow)) * (PLOT.bottom - PLOT.top);

  const placed = ranked.map((p) => ({ ...p, cx: x(p.recentCnt), cy: y(p.interest) }));
  const zone = { right: x(maxCnt) + 8, bottom: y(minInterest) + 8 };
  const labels = placeLabels(placed, { x: PLOT.left, y: PLOT.top, w: textWidth("노려볼 구역") + 12, h: 18 });
  const yTicks = range(Math.ceil(yLow / 5) * 5, yHigh, 5);
  const xTicks = [0, 10, 50, 100, 200, 400, 800, 1600].filter((n) => n <= xMax);

  // 점이 작아 정확히 누르기 어려우므로 가장 가까운 점을 고른다
  const pickNearest = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const py = ((e.clientY - r.top) / r.height) * H;
    let best = placed[0];
    for (const p of placed) if (Math.hypot(p.cx - px, p.cy - py) < Math.hypot(best.cx - px, best.cy - py)) best = p;
    if (Math.hypot(best.cx - px, best.cy - py) <= 40) setPicked(best.topic);
  };

  return (
    <div className="mt-3 max-w-[480px]">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full select-none"
        role="group"
        aria-label="분야별 최근 글 수와 관심도"
        onPointerDown={pickNearest}
        onPointerMove={(e) => e.pointerType === "mouse" && pickNearest(e)}
      >
        <rect x={PLOT.left} y={PLOT.top} width={zone.right - PLOT.left} height={zone.bottom - PLOT.top} className="fill-blue-600/8 dark:fill-blue-400/12" />
        <text x={PLOT.left + 6} y={PLOT.top + 14} fontSize={FONT} fontWeight={600} className="fill-zinc-600 dark:fill-zinc-300">
          노려볼 구역
        </text>
        {yTicks.map((n) => (
          <g key={n}>
            <line x1={PLOT.left} x2={PLOT.right} y1={y(n)} y2={y(n)} className="stroke-zinc-200 dark:stroke-zinc-800" />
            <text x={PLOT.left - 5} y={y(n) + 3.5} fontSize={10} textAnchor="end" className="fill-zinc-500">
              {n}
            </text>
          </g>
        ))}
        <line x1={PLOT.left} x2={PLOT.right} y1={PLOT.bottom} y2={PLOT.bottom} className="stroke-zinc-300 dark:stroke-zinc-700" />
        {xTicks.map((n) => (
          <text key={n} x={x(n)} y={PLOT.bottom + 14} fontSize={10} textAnchor="middle" className="fill-zinc-500">
            {n}
          </text>
        ))}
        <text x={(PLOT.left + PLOT.right) / 2} y={H - 6} fontSize={10} textAnchor="middle" className="fill-zinc-500">
          최근 {recentMonths}개월 글 수 (개) →
        </text>

        {labels.map((l) => (
          <text
            key={l.topic}
            x={l.x}
            y={l.y + FONT - 1}
            fontSize={FONT}
            fontWeight={l.status === "none" ? 400 : 600}
            className={l.status === "none" ? "fill-zinc-500 stroke-background stroke-3 [paint-order:stroke]" : "fill-foreground"}
          >
            {l.topic}
          </text>
        ))}
        {[...placed].reverse().map((p) => (
          <g
            key={p.topic}
            role="button"
            tabIndex={0}
            aria-pressed={p.topic === active.topic}
            aria-label={`${p.topic}, 관심도 ${p.interest}, 최근 ${recentMonths}개월 ${p.recentCnt}개`}
            className={`cursor-pointer outline-none ${MARK[p.status]}`}
            onFocus={() => setPicked(p.topic)}
          >
            {p.topic === active.topic && <circle cx={p.cx} cy={p.cy} r={9.5} fill="none" strokeWidth={1.5} className="stroke-foreground" />}
            <Mark x={p.cx} y={p.cy} status={p.status} few={p.few} />
          </g>
        ))}
      </svg>

      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-500">
        <Legend status="gap">노려볼 만함</Legend>
        <Legend status="rising">관심 높지만 빠르게 느는 중</Legend>
        <Legend status="none">나머지</Legend>
        <Legend status="none" few>
          속 빈 표시 = 글 {fewPosts}개 미만, 우연일 수 있음
        </Legend>
      </div>

      <Link
        href={`/?topic=${encodeURIComponent(active.topic)}`}
        aria-live="polite"
        className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-zinc-200 px-3 py-2.5 dark:border-zinc-800"
      >
        <span className="min-w-0">
          <span className="block text-sm font-semibold">{active.topic}</span>
          <span className="mt-0.5 block text-xs text-zinc-500">
            관심도 {active.interest} · 최근 {active.recentCnt}개 · 비중 {active.change >= 0 ? "+" : "−"}
            {Math.abs(active.change).toFixed(1)}%p
          </span>
        </span>
        <span className="shrink-0 text-sm font-semibold text-blue-600 dark:text-blue-400">글 보기 →</span>
      </Link>
    </div>
  );
}

function Mark({ x, y, status, few }: { x: number; y: number; status: IdeaPoint["status"]; few: boolean }) {
  const ink = few
    ? { fill: "var(--background)", stroke: "currentColor", strokeWidth: 2 }
    : { fill: "currentColor", stroke: "var(--background)", strokeWidth: 2 };
  const r = few ? 4 : 5.5;
  if (status === "rising") return <path d={`M${x} ${y - r - 1}L${x + r + 1} ${y + r}H${x - r - 1}Z`} strokeLinejoin="round" {...ink} />;
  return <circle cx={x} cy={y} r={r} {...ink} />;
}

function Legend({ status, few = false, children }: { status: IdeaPoint["status"]; few?: boolean; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1">
      <svg width={14} height={14} className={`shrink-0 ${MARK[status]}`} aria-hidden>
        <Mark x={7} y={7} status={status} few={few} />
      </svg>
      <span>{children}</span>
    </span>
  );
}

function order(p: IdeaPoint): number {
  return { gap: 0, rising: 1, none: 2 }[p.status];
}

function range(from: number, to: number, step: number): number[] {
  return Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
}

function textWidth(s: string): number {
  return [...s].reduce((w, c) => w + (/[가-힣]/.test(c) ? FONT : c === " " || c === "·" ? FONT * 0.35 : FONT * 0.68), 0);
}

function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** 중요한 분야부터 점의 오른쪽·왼쪽·위·아래·대각선 순으로 빈자리에 이름을 놓는다. 자리가 없으면 생략하고, 점을 누르면 이름이 나온다. */
function placeLabels<T extends IdeaPoint & { cx: number; cy: number }>(points: T[], reserved: Box) {
  const taken: Box[] = [reserved, ...points.map((p) => ({ x: p.cx - 5, y: p.cy - 5, w: 10, h: 10 }))];
  const out: (T & Box)[] = [];
  for (const p of points) {
    const w = textWidth(p.topic);
    const h = FONT + 2;
    const spots: Box[] = [
      { x: p.cx + 11, y: p.cy - h / 2, w, h },
      { x: p.cx - 11 - w, y: p.cy - h / 2, w, h },
      { x: p.cx - w / 2, y: p.cy - 11 - h, w, h },
      { x: p.cx - w / 2, y: p.cy + 11, w, h },
      { x: p.cx + 9, y: p.cy - 4 - h, w, h },
      { x: p.cx - 9 - w, y: p.cy - 4 - h, w, h },
      { x: p.cx + 9, y: p.cy + 4, w, h },
      { x: p.cx - 9 - w, y: p.cy + 4, w, h },
    ];
    const spot = spots.find((s) => s.x >= PLOT.left && s.x + s.w <= W && s.y >= 0 && s.y + s.h <= PLOT.bottom && !taken.some((t) => overlaps(s, t)));
    if (!spot) continue;
    taken.push(spot);
    out.push({ ...p, ...spot });
  }
  return out;
}
