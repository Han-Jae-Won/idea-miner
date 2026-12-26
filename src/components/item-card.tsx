import { Tags, type Tag } from "./tags";
import { ROW } from "./ui";

/** 공모전·외주·뉴스 목록 한 건의 틀: 누르면 원문이 열리는 제목·꼬리표·설명, 그 아래에 버튼(children) */
export function ItemCard({
  href,
  title,
  tags = [],
  meta,
  body,
  children,
}: {
  href: string | undefined;
  title: string;
  tags?: Tag[];
  meta: (string | null | undefined | false)[];
  body?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <li>
      <a href={href} target="_blank" rel="noopener noreferrer" className={ROW}>
        <span className="block leading-snug font-medium break-words">{title}</span>
        {tags.length > 0 && <Tags tags={tags} />}
        {body}
        <span className="mt-1.5 block text-xs text-muted">{meta.filter(Boolean).join(" · ")}</span>
      </a>
      <div role="group" aria-label={`${title} 버튼`} className="flex flex-wrap gap-2 pb-3.5">
        {children}
      </div>
    </li>
  );
}
