"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import type { TipId } from "@/lib/help";
import { NAV_GROUPS, ROUTES } from "@/lib/routes";
import { tip } from "./help-tip";
import { QuickFind } from "./quick-find";

/** 묶음마다의 풍선 도움말과 그림. 묶음에 어떤 화면이 들어가는지는 routes.ts 가 정한다 */
const LOOK: Record<(typeof NAV_GROUPS)[number]["label"], { help: TipId; icon: React.ReactNode }> = {
  홈: { help: "home", icon: <path d="M4 11l8-7 8 7M6 9v11h12V9" /> },
  공모: { help: "groupContests", icon: <path d="M6 21V4M6 5h12l-3 4 3 4H6" /> },
  만들기: { help: "groupMake", icon: <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" /> },
  자료: { help: "groupData", icon: <path d="M5 6h14M5 12h14M5 18h9" /> },
  저장함: { help: "groupSaved", icon: <path d="M6 3h12v18l-6-4-6 4z" /> },
};

/** 묶음은 모바일은 아래, 넓은 화면은 위에 두고, 묶음 안 화면은 그 아래 작은 탭으로 보여 준다 */
const GROUPS = NAV_GROUPS.map(({ label, ids }) => ({
  label,
  ...LOOK[label],
  items: ids.map((id) => ({ href: ROUTES[id].href, label: ROUTES[id].label, help: id as TipId })),
}));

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
      <header className="z-20 bg-background/95 sm:sticky sm:top-0 sm:border-b sm:border-line sm:backdrop-blur">
        <nav aria-label="메뉴" className="mx-auto flex h-14 w-full max-w-3xl items-center gap-1 px-4 pt-1 text-sm sm:pt-0">
          <Link href="/" className="mr-auto hidden text-base font-bold sm:block">
            idea-miner
          </Link>
          {GROUPS.map((g) => {
            const on = g === group;
            return (
              <Link
                key={g.label}
                href={g.items[0].href}
                aria-current={on ? "true" : undefined}
                {...tip(g.help)}
                className={`hidden min-h-11 items-center rounded-lg px-3 whitespace-nowrap sm:inline-flex ${on ? "bg-accent-soft font-semibold text-accent" : "text-muted hover:bg-surface hover:text-foreground"}`}
              >
                <LinkPending>{g.label}</LinkPending>
              </Link>
            );
          })}
          <QuickFind className="flex h-11 min-w-0 flex-1 sm:ml-1 sm:h-9 sm:flex-none" />
          <Link
            href={ROUTES.help.href}
            aria-label="도움말"
            aria-current={path === ROUTES.help.href ? "page" : undefined}
            {...tip("help")}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-semibold ${path === ROUTES.help.href ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface hover:text-foreground"}`}
          >
            <LinkPending>
              <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-full border-[1.5px] border-current text-[13px] leading-none">
                ?
              </span>
            </LinkPending>
          </Link>
        </nav>
      </header>

      {subTabs && (
        <nav aria-label={group?.label} className="sticky top-0 z-20 border-b border-line bg-background/95 px-2 backdrop-blur sm:top-14">
          <div className="mx-auto flex w-full max-w-3xl">
            {subTabs.map((item) => {
              const on = item.href === path;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  {...tip(item.help)}
                  className={`-mb-px flex h-12 flex-1 items-center justify-center border-b-2 text-center text-[15px] leading-tight ${on ? "border-accent font-semibold text-foreground" : "border-transparent text-muted"}`}
                >
                  <LinkPending>{item.label}</LinkPending>
                </Link>
              );
            })}
          </div>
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
