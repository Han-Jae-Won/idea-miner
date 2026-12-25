import { TIPS, helpHref, type TipId } from "@/lib/help";

/** 마우스를 올리면 풍선 도움말이 뜨게 하는 속성. 버튼·링크에 펼쳐 넣는다. 띄우는 일은 balloon.tsx 가 한다 */
export function tip(id: TipId) {
  return { "data-tip": TIPS[id].text };
}

/** ? 버튼. 마우스는 올리기만 해도, 휴대폰은 누르면 풍선 도움말이 뜬다 */
export function HelpTip({ id }: { id: TipId }) {
  return (
    <button
      type="button"
      aria-label={`${TIPS[id].title} 도움말`}
      data-tip={TIPS[id].text}
      data-tip-more={helpHref(id)}
      // 눌리는 자리는 40px, 보이는 동그라미는 20px. 위아래 여백은 줄 높이를 밀지 않게 도로 뺀다
      className="group/tip -my-2.5 -mr-2.5 inline-flex h-10 w-10 cursor-help items-center justify-center align-middle"
    >
      <span
        aria-hidden
        className="flex h-5 w-5 items-center justify-center rounded-full border border-line-strong text-xs leading-none font-semibold text-muted group-hover/tip:border-accent group-hover/tip:text-accent"
      >
        ?
      </span>
    </button>
  );
}

/** 뜻풀이가 달린 낱말. 점선 밑줄로 누를 수 있다는 것을 보인다 */
export function TermTip({ id, className = "", children }: { id: TipId; className?: string; children: React.ReactNode }) {
  return (
    <button type="button" data-tip={TIPS[id].text} data-tip-more={helpHref(id)} className={`cursor-help underline decoration-dotted underline-offset-4 ${className}`}>
      {children}
    </button>
  );
}
