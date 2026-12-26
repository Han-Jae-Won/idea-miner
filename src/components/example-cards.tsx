import Link from "next/link";
import { EXAMPLES, exampleHref } from "@/lib/examples";
import { LinkPending } from "./nav";

/** 화면이 비어 있을 때, 누르면 그 내용으로 프롬프트가 만들어지는 예시 카드 */
export function ExampleCards() {
  return (
    <section aria-label="예시로 시작하기" className="mt-6">
      <h2 className="text-lg font-bold">예시로 시작해 보세요</h2>
      <p className="mt-1 text-sm text-muted">카드를 누르면 이 내용으로 AI에게 시킬 말이 만들어져요.</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {EXAMPLES.map((x) => (
          <li key={x.title}>
            <Link href={exampleHref(x)} prefetch={false} className="block h-full rounded-xl border border-line p-4 hover:bg-surface active:bg-surface">
              <LinkPending className="block">
                <span className="block font-semibold">{x.title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">“{x.pain}”</span>
                <span className="mt-2 block text-sm font-semibold text-accent">이걸로 시작하기 →</span>
              </LinkPending>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
