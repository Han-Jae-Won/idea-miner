import Link from "next/link";
import { tip } from "./help-tip";
import { TodoToggle } from "./todo";
import { SMALL } from "./ui";

/** 통찰의 항목을 오늘 할 일이나 AI에게 시킬 말의 재료로 바로 보내는 버튼 */
export function SendButtons({ id, text, href, promptHref }: { id: string; text: string; href: string; promptHref: string }) {
  return (
    <div role="group" aria-label={`${text} 보내기`} className="flex flex-wrap gap-2">
      <TodoToggle id={id} text={text} href={href} />
      <Link href={promptHref} prefetch={false} {...tip("toPrompt")} className={SMALL}>
        AI에게 시킬 말
      </Link>
    </div>
  );
}
