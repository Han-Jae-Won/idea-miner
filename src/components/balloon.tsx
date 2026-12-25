"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Pami } from "./pami";

const ID = "help-balloon";
const OPEN_MS = 250; // 지나가는 마우스에는 뜨지 않게
const CLOSE_MS = 180; // 풍선으로 마우스를 옮길 틈
const GAP = 10; // 풍선과 버튼 사이
const EDGE = 8; // 풍선과 화면 끝 사이

type Shown = { anchor: HTMLElement; text: string; more?: string };

/** 버튼 위에, 자리가 없으면 아래에 둔다. 화면 밖으로 나가지 않게 밀고 꼬리는 버튼을 가리킨다 */
function putNear(anchor: HTMLElement, box: HTMLElement, arrow: HTMLElement) {
  const r = anchor.getBoundingClientRect();
  const center = r.left + r.width / 2;
  const left = Math.max(EDGE, Math.min(center - box.offsetWidth / 2, document.documentElement.clientWidth - box.offsetWidth - EDGE));
  const above = r.top - box.offsetHeight - GAP;
  const below = above < EDGE;
  box.style.left = `${left}px`;
  box.style.top = `${below ? r.bottom + GAP : above}px`;
  arrow.style.left = `${Math.max(12, Math.min(center - left, box.offsetWidth - 12))}px`;
  arrow.style.top = below ? "-5px" : "auto";
  arrow.style.bottom = below ? "auto" : "-5px";
}

/**
 * 풍선 도움말. data-tip 이 붙은 것에 마우스를 올리거나 키보드로 옮겨 가면 뜬다.
 * data-tip-more 가 있는 ? 버튼은 눌러서도 열리고(휴대폰), 도움말 센터로 가는 링크가 함께 나온다.
 * 화면 전체에 하나만 두어 서버에서 그린 버튼에도 속성만 붙이면 된다.
 */
export function Balloon() {
  // 화면을 옮기면 떠 있던 풍선을 지운다
  return <BalloonOnPage key={usePathname()} />;
}

function BalloonOnPage() {
  const [shown, setShown] = useState<Shown | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const arrow = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!shown) return;
    const { anchor } = shown;
    const place = () => box.current && arrow.current && putNear(anchor, box.current, arrow.current);
    const follow = () => {
      const r = anchor.getBoundingClientRect();
      if (!anchor.isConnected || r.bottom < 0 || r.top > window.innerHeight) setShown(null);
      else place();
    };
    place();
    anchor.setAttribute("aria-describedby", ID);
    window.addEventListener("scroll", follow, { capture: true, passive: true });
    window.addEventListener("resize", follow);
    return () => {
      anchor.removeAttribute("aria-describedby");
      window.removeEventListener("scroll", follow, { capture: true });
      window.removeEventListener("resize", follow);
    };
  }, [shown]);

  useEffect(() => {
    let current: HTMLElement | null = null; // 떠 있거나 곧 뜰 버튼
    let pinned = false; // 눌러서 연 풍선은 마우스가 떠나도 남는다
    let dismissed: HTMLElement | null = null; // 방금 누른 버튼. 마우스가 떠날 때까지 다시 띄우지 않는다
    let timer: ReturnType<typeof setTimeout> | undefined;

    const find = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>("[data-tip]") : null);
    const inBalloon = (t: EventTarget | null) => t instanceof Node && Boolean(box.current?.contains(t));
    const open = (el: HTMLElement) => {
      clearTimeout(timer);
      current = el;
      setShown({ anchor: el, text: el.dataset.tip ?? "", more: el.dataset.tipMore });
    };
    const close = () => {
      clearTimeout(timer);
      current = null;
      pinned = false;
      setShown(null);
    };

    const onOver = (e: globalThis.PointerEvent) => {
      if (e.pointerType === "touch") return;
      const el = find(e.target);
      if (el !== dismissed) dismissed = null;
      if (pinned || (el && el === dismissed)) return;
      if (inBalloon(e.target)) return clearTimeout(timer);
      clearTimeout(timer);
      if (el) timer = setTimeout(() => open(el), OPEN_MS);
      else if (current) timer = setTimeout(close, CLOSE_MS);
    };
    const onLeaveWindow = () => {
      if (pinned) return;
      clearTimeout(timer);
      timer = setTimeout(close, CLOSE_MS);
    };
    const onDown = (e: globalThis.PointerEvent) => {
      if (inBalloon(e.target)) return;
      const el = find(e.target);
      if (el?.dataset.tipMore) return; // ? 버튼은 onClick 에서 여닫는다
      dismissed = el;
      close();
    };
    const onClick = (e: MouseEvent) => {
      if (inBalloon(e.target)) {
        if (e.target instanceof Element && e.target.closest("a")) close();
        return;
      }
      const el = find(e.target);
      if (!el?.dataset.tipMore) return;
      if (pinned && el === current) {
        dismissed = el;
        close();
        return;
      }
      open(el);
      pinned = true;
    };
    const onFocus = (e: FocusEvent) => {
      const el = find(e.target);
      if (el?.matches(":focus-visible")) {
        pinned = false;
        open(el);
      } else if (current && el !== current && !inBalloon(e.target)) close(); // 누르면 사라지는 버튼(파미)에서 옮겨 온 경우
    };
    const onBlur = (e: FocusEvent) => {
      if (current && find(e.target) === current && !inBalloon(e.relatedTarget)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        dismissed = current;
        close();
      }
    };

    const root = document.documentElement;
    document.addEventListener("pointerover", onOver);
    root.addEventListener("pointerleave", onLeaveWindow);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("click", onClick);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onBlur);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerover", onOver);
      root.removeEventListener("pointerleave", onLeaveWindow);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("click", onClick);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onBlur);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!shown) return null;
  return (
    <div
      ref={box}
      id={ID}
      role="tooltip"
      className="fixed top-0 left-0 z-50 w-max max-w-[min(18rem,calc(100vw-1rem))] rounded-xl bg-foreground px-3.5 py-2.5 text-left text-sm leading-relaxed font-normal text-background shadow-lg"
    >
      <div className="flex items-start gap-2.5">
        {shown.more && <Pami size={32} />}
        <div>
          {shown.text}
          {shown.more && (
            <Link href={shown.more} className="-mb-1.5 block py-1.5 font-semibold underline underline-offset-2">
              더 알아보기
            </Link>
          )}
        </div>
      </div>
      <span ref={arrow} aria-hidden className="absolute h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-foreground" />
    </div>
  );
}
