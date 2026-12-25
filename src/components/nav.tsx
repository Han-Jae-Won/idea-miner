"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string };
type Group = { label: string; icon: React.ReactNode; items: Item[] };

/** 홈은 컨트롤 센터, 나머지는 공모 신청·앱/웹 제작·자료 3축과 저장함으로 나눈다 */
const GROUPS: Group[] = [
  { label: "홈", icon: <path d="M4 11l8-7 8 7M6 9v11h12V9" />, items: [{ href: "/", label: "홈" }] },
  {
    label: "공모",
    icon: <path d="M6 21V4M6 5h12l-3 4 3 4H6" />,
    items: [
      { href: "/contests", label: "공모" },
      { href: "/bids", label: "외주" },
    ],
  },
  {
    label: "만들기",
    icon: <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />,
    items: [
      { href: "/topics", label: "주제 뽑기" },
      { href: "/ideas", label: "아이디어" },
      { href: "/prompt", label: "AI에게 시킬 말" },
      { href: "/insights", label: "노려볼 분야" },
      { href: "/pains", label: "불편 모음" },
    ],
  },
  {
    label: "자료",
    icon: <path d="M5 6h14M5 12h14M5 18h9" />,
    items: [
      { href: "/articles", label: "글 찾기" },
      { href: "/trends", label: "흐름" },
      { href: "/news", label: "뉴스 실마리" },
    ],
  },
  {
    label: "저장함",
    icon: <path d="M6 3h12v18l-6-4-6 4z" />,
    items: [{ href: "/saved", label: "저장함" }],
  },
];

const HIDDEN = ["/login"];

function isAt(path: string, href: string): boolean {
  if (href === "/") return path === "/";
  return path === href || path.startsWith(`${href}/`);
}

/** 누른 링크의 화면을 불러오는 동안 바로 반응을 보여 준다 */
export function LinkPending({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useLinkStatus();
  return <span className={`${className} transition-opacity ${pending ? "animate-pulse opacity-50" : ""}`}>{children}</span>;
}

export function TopNav() {
  const path = usePathname();
  if (HIDDEN.includes(path)) return null;
  const group = GROUPS.find((g) => g.items.some((i) => isAt(path, i.href)));
  // 상세 화면(/ideas/3 등)에서는 그 화면의 '뒤로'가 먼저라 작은 탭을 감춘다
  const subTabs = group && group.items.length > 1 && group.items.some((i) => i.href === path) ? group.items : null;

  return (
    <>
      <header className="sticky top-0 z-20 hidden border-b border-line bg-background/95 backdrop-blur sm:block">
        <nav aria-label="메뉴" className="mx-auto flex h-14 w-full max-w-3xl items-center gap-1 px-4 text-sm">
          <Link href="/" className="mr-auto text-base font-bold">
            idea-miner
          </Link>
          {GROUPS.map((g, i) => (
            <span key={g.label} className={`flex ${i > 0 ? "ml-1 border-l border-line pl-1" : ""}`}>
              {g.items.map((item) => {
                const on = isAt(path, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={on ? "page" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-lg px-2 py-2 whitespace-nowrap md:px-2.5 ${on ? "bg-accent-soft font-semibold text-accent" : "text-muted hover:bg-surface hover:text-foreground"}`}
                  >
                    <LinkPending>{item.label}</LinkPending>
                  </Link>
                );
              })}
            </span>
          ))}
        </nav>
      </header>

      {subTabs && (
        <nav aria-label={group?.label} className="sticky top-0 z-20 flex border-b border-line bg-background/95 px-2 backdrop-blur sm:hidden">
          {subTabs.map((item) => {
            const on = item.href === path;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={`-mb-px flex h-12 flex-1 items-center justify-center border-b-2 text-[15px] ${on ? "border-accent font-semibold text-foreground" : "border-transparent text-muted"}`}
              >
                <LinkPending>{item.label}</LinkPending>
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}

export function BottomNav() {
  const path = usePathname();
  if (HIDDEN.includes(path)) return null;
  return (
    <>
      {/* 아래에 붙은 메뉴가 마지막 줄을 가리지 않게 같은 높이를 비운다 */}
      <div aria-hidden className="h-[calc(3.5rem+env(safe-area-inset-bottom))] shrink-0 sm:hidden" />
      <nav
        aria-label="메뉴"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
      >
        {GROUPS.map((g) => {
          const on = g.items.some((i) => isAt(path, i.href));
          return (
            <Link
              key={g.label}
              href={g.items[0].href}
              aria-current={on ? "true" : undefined}
              className={`flex h-14 flex-1 items-center justify-center text-xs ${on ? "font-semibold text-accent" : "text-muted"}`}
            >
              <LinkPending className="flex flex-col items-center gap-0.5">
                <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="currentColor" strokeWidth={on ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {g.icon}
                </svg>
                {g.label}
              </LinkPending>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
