import { deadlineTag } from "@/lib/item-tags";
import { Tags } from "./tags";

/** 마감까지 남은 날. 목록의 꼬리표와 같은 색을 쓴다 */
export function DeadlineBadge({ dDay }: { dDay: number | null }) {
  return (
    <span className="-mt-1.5 inline-block shrink-0">
      <Tags tags={[deadlineTag(dDay)]} />
    </span>
  );
}
