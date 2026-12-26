import Link from "next/link";
import type { TipId } from "@/lib/help";
import { CopyLinkButton } from "./copy-link-button";
import { tip } from "./help-tip";
import { LinkPending } from "./nav";
import { SubmitButton } from "./submit-button";
import { SMALL, SMALL_STAR } from "./ui";

type Action = (formData: FormData) => Promise<void>;

/** 목록 한 건 아래에 붙는 버튼들. ItemCard 안에 넣는다. 주소(copyUrl)와 넘어갈 곳(promptHref·applyHref)은 있을 때만 버튼이 나온다 */
export function ItemActions({
  ids,
  saved,
  save,
  unsave,
  copyUrl,
  promptHref,
  applyHref,
}: {
  ids: (string | number)[];
  saved: boolean;
  save: Action;
  unsave: Action;
  copyUrl?: string;
  promptHref?: string;
  applyHref?: string;
}) {
  return (
    <>
      <form action={saved ? unsave : save}>
        {ids.map((id) => (
          <input key={id} type="hidden" name="id" value={id} />
        ))}
        <SubmitButton pendingText={saved ? "취소 중…" : "표시 중…"} pressed={saved} help="save" className={saved ? SMALL_STAR : SMALL}>
          {saved ? "★ 관심됨" : "☆ 관심"}
        </SubmitButton>
      </form>
      {copyUrl && <CopyLinkButton url={copyUrl} className={SMALL} />}
      {applyHref && <GoButton href={applyHref} help="toApply" label="신청 글 쓰기" />}
      {promptHref && <GoButton href={promptHref} help="toPrompt" label="AI에게 시킬 말" />}
    </>
  );
}

function GoButton({ href, help, label }: { href: string; help: TipId; label: string }) {
  return (
    <Link href={href} prefetch={false} {...tip(help)} className={SMALL}>
      <LinkPending>{label}</LinkPending>
    </Link>
  );
}
