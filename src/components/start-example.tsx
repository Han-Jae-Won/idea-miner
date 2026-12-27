import Link from "next/link";
import type { StartExampleData } from "@/lib/examples";
import type { ScriptId } from "@/lib/pami";
import { LinkPending } from "./nav";
import { Pami } from "./pami";
import { Tags } from "./tags";
import { LINK, PRIMARY } from "./ui";

/** 화면이 비어 있을 때: 파미가 예시 한 건을 보여 주고, 처음 누를 버튼을 하나만 권한다 */
export function StartExample({ example: x, action, help }: { example: StartExampleData; action: { href: string; label: string }; help: Exclude<ScriptId, "idea" | "help"> }) {
  return (
    <section aria-label="예시로 시작하기" className="mt-6">
      <div className="flex items-end gap-3">
        <Pami size={60} />
        <p className="relative min-w-0 flex-1 rounded-2xl bg-accent-soft px-4 py-3 text-[15px] leading-relaxed font-semibold">
          <span aria-hidden className="absolute bottom-6 -left-1.5 h-3.5 w-3.5 rotate-45 bg-accent-soft" />
          <span className="relative">{x.say}</span>
        </p>
      </div>
      <div className="mt-4 rounded-xl border border-dashed border-line-strong p-4">
        <p className="text-xs font-semibold text-accent">예시</p>
        <p className="mt-1 leading-snug font-medium break-words">{x.title}</p>
        {x.tags && <Tags tags={x.tags} />}
        <p className="mt-2 text-sm leading-relaxed text-muted">{x.text}</p>
      </div>
      <Link href={action.href} prefetch={false} className={`mt-4 w-full ${PRIMARY}`}>
        <LinkPending>{action.label}</LinkPending>
      </Link>
      <Link href={`/help#${help}`} className={`mt-1 inline-flex min-h-11 items-center text-sm ${LINK}`}>
        이 화면 도움말 보기 →
      </Link>
    </section>
  );
}
