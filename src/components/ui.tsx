import Link from "next/link";
import type { TipId } from "@/lib/help";
import type { ScriptId } from "@/lib/pami";
import { Guide } from "./guide";
import { tip } from "./help-tip";
import { LinkPending } from "./nav";

/** 여러 화면이 함께 쓰는 모양. 색은 globals.css 의 변수(line, surface, muted, accent)를 따른다 */
export const FIELD =
  "rounded-lg border border-line-strong bg-background px-3 py-2.5 text-base placeholder:text-zinc-500 focus:border-accent focus:outline-none dark:placeholder:text-zinc-500";
export const BUTTON = "inline-flex min-h-12 items-center justify-center rounded-lg px-4 text-sm font-semibold";
export const PRIMARY = `${BUTTON} bg-accent-strong text-white disabled:opacity-60`;
export const SECONDARY = `${BUTTON} border border-line-strong hover:bg-surface`;
export const DANGER = `${BUTTON} border border-red-300 text-red-600 dark:border-red-900 dark:text-red-400`;
/** 목록과 카드 안에 여러 개 놓는 작은 버튼 */
const SMALL_BASE = "inline-flex min-h-10 items-center justify-center rounded-lg border px-2.5 text-[13px] font-medium whitespace-nowrap disabled:opacity-60";
export const SMALL = `${SMALL_BASE} border-line-strong text-soft hover:bg-surface`;
export const SMALL_ON = `${SMALL_BASE} border-accent bg-accent-soft text-accent`;
export const SMALL_STAR = `${SMALL_BASE} border-amber-300 text-amber-700 dark:border-amber-900 dark:text-amber-400`;
export const LINK = "font-semibold text-accent";
export const LIST = "divide-y divide-line";
/** 목록 한 줄. 넓은 화면에서 마우스를 올리면 누를 수 있다는 것이 보인다 */
export const ROW = "-mx-4 block px-4 py-3.5 hover:bg-surface active:bg-surface";
export const NOTE = "text-sm leading-relaxed text-muted";

export function Page({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-3xl px-4 pt-5 pb-12">{children}</main>;
}

export function PageTitle({ title, count, guide, children }: { title: string; count?: string; guide?: ScriptId; children?: React.ReactNode }) {
  const heading = (
    <h1 className="text-[22px] leading-tight font-bold">
      {title}
      {count && <span className="ml-2 text-sm font-normal text-muted">{count}</span>}
    </h1>
  );
  return (
    <div>
      {guide ? <Guide id={guide}>{heading}</Guide> : heading}
      {children && <p className={`mt-1.5 ${NOTE}`}>{children}</p>}
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="-mt-2 -ml-2 inline-flex min-h-11 items-center px-2 text-sm text-muted">
      ← {children}
    </Link>
  );
}

/** 옆으로 넘기는 칩 한 줄 */
export function ChipRow({ label, wrap = false, children }: { label: string; wrap?: boolean; children: React.ReactNode }) {
  return (
    <nav aria-label={label} className={wrap ? "flex flex-wrap gap-2" : "no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4"}>
      {children}
    </nav>
  );
}

export function Chip({ href, on = false, count, help, children }: { href: string; on?: boolean; count?: number; help?: TipId; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={on || undefined}
      {...(help && tip(help))}
      className={`flex min-h-10 shrink-0 items-center rounded-full px-3.5 text-sm whitespace-nowrap ${on ? "bg-foreground font-medium text-background" : "bg-surface text-soft"}`}
    >
      <LinkPending>
        {children}
        {count !== undefined && <span className="ml-1 text-[13px] opacity-70">{count.toLocaleString()}</span>}
      </LinkPending>
    </Link>
  );
}

/** 검색칸. hidden 에는 검색해도 유지할 조건을 넣는다 */
export function SearchForm({ action, q, placeholder, hidden }: { action: string; q: string; placeholder: string; hidden: Record<string, string> }) {
  return (
    <form action={action} role="search" className="flex gap-2">
      {Object.entries(hidden).map(([name, value]) => value && <input key={name} type="hidden" name={name} value={value} />)}
      <input key={q} type="search" enterKeyHint="search" name="q" defaultValue={q} aria-label={placeholder} placeholder={placeholder} className={`min-w-0 flex-1 ${FIELD}`} />
      <button className={`shrink-0 ${PRIMARY}`}>검색</button>
    </form>
  );
}

export function Pager({ page, lastPage, href }: { page: number; lastPage: number; href: (page: number) => string }) {
  if (lastPage <= 1) return null;
  return (
    <nav aria-label="페이지" className="mt-6 grid grid-cols-3 items-center text-sm">
      <span>
        {page > 1 && (
          <Link href={href(Math.min(page - 1, lastPage))} className={SECONDARY}>
            <LinkPending>← 이전</LinkPending>
          </Link>
        )}
      </span>
      <span className="text-center text-muted tabular-nums">
        {page} / {lastPage.toLocaleString()}
      </span>
      <span className="text-right">
        {page < lastPage && (
          <Link href={href(page + 1)} className={SECONDARY}>
            <LinkPending>다음 →</LinkPending>
          </Link>
        )}
      </span>
    </nav>
  );
}

export function Empty({
  children,
  action,
  example,
}: {
  children: React.ReactNode;
  action?: { href: string; label: string };
  example?: string;
}) {
  return (
    <div className="py-12 text-center text-sm leading-relaxed text-muted">
      <p>{children}</p>
      {example && (
        <p className="mx-auto mt-3 max-w-md rounded-xl border border-line bg-surface/60 px-4 py-2.5 text-xs text-soft">
          <strong className="font-semibold text-accent">파미 예시 · </strong>
          {example}
        </p>
      )}
      {action && (
        <Link href={action.href} className={`mt-4 ${SECONDARY} text-foreground`}>
          {action.label}
        </Link>
      )}
    </div>
  );
}
