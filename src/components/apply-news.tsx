import Link from "next/link";
import { safeUrl } from "@/lib/contests";
import { formatDate } from "@/lib/format";
import { APPLY_LABEL } from "@/lib/news";
import type { ApplyNewsRow } from "@/lib/news-data";
import { to } from "@/lib/routes";
import { HelpTip } from "./help-tip";
import { LINK } from "./ui";

/** 홈의 공모·외주 소식. 맞는 소식이 없으면 자리를 차지하지 않는다 */
export function ApplyNews({ items }: { items: readonly ApplyNewsRow[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-label="공모·외주 소식" className="mt-6 rounded-xl border border-line p-4">
      <h2 className="text-lg font-bold">
        공모·외주 소식 <HelpTip id="applyNews" />
      </h2>
      <ul className="mt-1 divide-y divide-line">
        {items.map((n) => (
          <li key={n.id}>
            <a href={safeUrl(n.url)} target="_blank" rel="noopener noreferrer" className="-mx-2 block rounded-lg px-2 py-2.5 hover:bg-surface active:bg-surface">
              <span className="line-clamp-2 text-[15px] leading-snug font-medium break-words">{n.title}</span>
              <span className="mt-1 block text-xs text-muted">
                <span className="font-semibold text-accent">{APPLY_LABEL[n.kind]}</span> · {formatDate(n.published_at)}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-xs text-muted">출처: 대한민국 정책브리핑</p>
      <Link href={to("news")} className={`inline-flex min-h-11 items-center text-sm ${LINK}`}>
        뉴스 실마리 모두 보기 →
      </Link>
    </section>
  );
}
