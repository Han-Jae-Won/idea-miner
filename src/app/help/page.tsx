import type { Metadata } from "next";
import Link from "next/link";
import { GuideSwitch } from "@/components/guide";
import { Pami } from "@/components/pami";
import { ScriptDetails, ScriptSummary } from "@/components/script-details";
import { Chip, ChipRow, Empty, LINK, NOTE, Page, PageTitle, SearchForm } from "@/components/ui";
import { SCRIPTS } from "@/lib/pami";
import { STEPS, TUTORIAL, searchHelp } from "@/lib/help-guide";

export const metadata: Metadata = { title: "도움말 · idea-miner" };

const CARD = "rounded-xl border border-line p-4 target:border-accent";

export default async function HelpPage({ searchParams }: PageProps<"/help">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const { guides, terms, faqs } = searchHelp(q);
  const count = guides.length + terms.length + faqs.length;

  return (
    <Page>
      <PageTitle title="도움말" guide="help" count={q ? `${count}건` : undefined} />
      <div className="mt-4 space-y-3">
        <SearchForm action="/help" q={q} placeholder="도움말 검색" hidden={{}} />
        {!q && (
          <ChipRow label="이 화면의 차례">
            <Chip href="#start">처음이라면</Chip>
            <Chip href="#tutorial">따라 하기</Chip>
            <Chip href="#screens">화면별 안내</Chip>
            <Chip href="#terms">낱말 풀이</Chip>
            <Chip href="#faq">자주 묻는 질문</Chip>
          </ChipRow>
        )}
      </div>

      {!q && (
        <section id="start" className="mt-6">
          <h2 className="text-lg font-bold">처음이라면 이렇게 해 보세요</h2>
          <ol className="mt-3 space-y-1">
            {STEPS.map((s, i) => (
              <li key={s.href}>
                <Link href={s.href} className="-mx-2 flex gap-3 rounded-lg px-2 py-2.5 hover:bg-surface active:bg-surface">
                  <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-bold text-accent">
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{s.title}</span>
                    <span className={`block ${NOTE}`}>{s.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <div className="mt-4">
            <GuideSwitch />
          </div>
        </section>
      )}

      {!q && (
        <section id="tutorial" className="mt-10">
          <h2 className="text-lg font-bold">따라 하기: {TUTORIAL.title}</h2>
          <div className="mt-3 flex items-end gap-3">
            <Pami size={60} />
            <p className="relative min-w-0 flex-1 rounded-2xl bg-accent-soft px-4 py-3 text-[15px] leading-relaxed">{TUTORIAL.intro}</p>
          </div>
          <ol className="mt-4 space-y-3">
            {TUTORIAL.steps.map((s, i) => (
              <li key={s.title} className="rounded-xl border border-line p-4">
                <h3 className="font-bold">
                  <span className="mr-1.5 text-accent">{i + 1}.</span>
                  {s.title}
                </h3>
                <p className="mt-1 text-[15px] leading-relaxed">{s.do}</p>
                <p className="mt-2 border-l-2 border-line-strong pl-3 text-sm leading-relaxed text-muted">예) {s.example}</p>
                <Link href={s.href} className={`mt-1 inline-flex min-h-11 items-center text-sm ${LINK}`}>
                  {s.go} →
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {guides.length > 0 && (
        <section id="screens" className="mt-10">
          <h2 className="text-lg font-bold">화면별 안내</h2>
          <div className="mt-3 space-y-3">
            {guides.map((g) => (
              <section key={g.id} id={g.id} className={CARD}>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-bold">{g.title}</h3>
                  <Link href={g.href} aria-label={`${g.title} 화면 열기`} className={`-my-2 shrink-0 py-2 text-sm ${LINK}`}>
                    화면 열기 →
                  </Link>
                </div>
                <div className="mt-3">
                  <ScriptSummary script={SCRIPTS[g.id]} />
                </div>
                {/* 화면이 길어 보이지 않게 접어 둔다. 검색했을 때는 찾은 말이 보이게 펼친다 */}
                <details key={q} open={Boolean(q)} className="mt-2">
                  <summary className="cursor-pointer py-2 text-sm text-muted">누가·언제·어디서·왜·어떻게</summary>
                  <div className="mt-1">
                    <ScriptDetails script={SCRIPTS[g.id]} />
                  </div>
                <p className="mt-3 text-sm font-semibold">알아 두세요</p>
                <ul className={`mt-1 list-disc space-y-1 pl-4 ${NOTE}`}>
                  {g.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                </details>
              </section>
            ))}
          </div>
        </section>
      )}

      {terms.length > 0 && (
        <section id="terms" className="mt-10">
          <h2 className="text-lg font-bold">낱말 풀이</h2>
          <dl className="mt-1 divide-y divide-line">
            {terms.map((t) => (
              <div key={t.id} id={t.id} className="-mx-2 rounded px-2 py-3 target:bg-accent-soft sm:flex sm:gap-4">
                <dt className="shrink-0 font-semibold sm:w-32">{t.name}</dt>
                <dd className={`mt-0.5 sm:mt-0 ${NOTE}`}>{t.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {faqs.length > 0 && (
        <section id="faq" className="mt-10">
          <h2 className="text-lg font-bold">자주 묻는 질문</h2>
          <div className="mt-1 divide-y divide-line">
            {faqs.map((f) => (
              <details key={`${f.id}|${q}`} id={f.id} open={Boolean(q)}>
                <summary className="cursor-pointer py-3 font-medium">{f.q}</summary>
                <p className={`pb-3 ${NOTE}`}>
                  {f.a}
                  {f.link && (
                    <Link href={f.link.href} className={`mt-1 block py-1 ${LINK}`}>
                      {f.link.label} →
                    </Link>
                  )}
                </p>
              </details>
            ))}
          </div>
        </section>
      )}

      {count === 0 && <Empty action={{ href: "/help", label: "모든 도움말 보기" }}>&lsquo;{q}&rsquo;에 관한 도움말이 없어요.</Empty>}
    </Page>
  );
}
