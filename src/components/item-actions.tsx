import Link from "next/link";
import { CopyLinkButton } from "./copy-link-button";
import { tip } from "./help-tip";
import { LinkPending } from "./nav";
import { SubmitButton } from "./submit-button";

const SMALL = "inline-flex min-h-10 items-center justify-center rounded-lg border px-3 text-[13px] font-medium whitespace-nowrap disabled:opacity-60";
const PLAIN = `${SMALL} border-line-strong text-soft hover:bg-surface`;
const SAVED = `${SMALL} border-amber-300 text-amber-700 dark:border-amber-900 dark:text-amber-400`;

type Action = (formData: FormData) => Promise<void>;

/** 목록 한 건 아래에 붙는 버튼 줄. copyUrl(원문 주소)과 promptHref 는 있을 때만 버튼이 나온다 */
export function ItemActions({
  title,
  ids,
  saved,
  save,
  unsave,
  copyUrl,
  promptHref,
}: {
  title: string;
  ids: (string | number)[];
  saved: boolean;
  save: Action;
  unsave: Action;
  copyUrl?: string;
  promptHref?: string;
}) {
  return (
    <div role="group" aria-label={`${title} 버튼`} className="flex flex-wrap gap-2 pb-3.5">
      <form action={saved ? unsave : save}>
        {ids.map((id) => (
          <input key={id} type="hidden" name="id" value={id} />
        ))}
        <SubmitButton pendingText={saved ? "취소 중…" : "표시 중…"} pressed={saved} help="save" className={saved ? SAVED : PLAIN}>
          {saved ? "★ 관심됨" : "☆ 관심"}
        </SubmitButton>
      </form>
      {copyUrl && <CopyLinkButton url={copyUrl} className={PLAIN} />}
      {promptHref && (
        <Link href={promptHref} prefetch={false} {...tip("toPrompt")} className={PLAIN}>
          <LinkPending>AI에게 시킬 말</LinkPending>
        </Link>
      )}
    </div>
  );
}
