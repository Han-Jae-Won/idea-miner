import { Empty, LIST, Pager } from "./ui";

/** 목록 화면의 아랫부분: 항목들, 없을 때의 안내, 쪽 넘기기 */
export function ResultList<T>({
  rows,
  render,
  empty,
  start,
  resetHref,
  page,
  lastPage,
  href,
}: {
  rows: T[];
  render: (row: T) => React.ReactNode;
  empty: React.ReactNode;
  /** 처음이라 비어 있을 때 안내 대신 보일 예시 */
  start?: React.ReactNode;
  /** 걸어 둔 조건이 있을 때만 준다 */
  resetHref?: string;
  page: number;
  lastPage: number;
  href: (patch: { page: string }) => string;
}) {
  return (
    <>
      <ul className={`mt-2 ${LIST}`}>{rows.map(render)}</ul>
      {rows.length === 0 && (start || <Empty action={resetHref ? { href: resetHref, label: "조건 지우기" } : undefined}>{empty}</Empty>)}
      <Pager page={page} lastPage={lastPage} href={(n) => href({ page: String(n) })} />
    </>
  );
}
