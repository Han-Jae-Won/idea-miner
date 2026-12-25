import { Empty, Page } from "@/components/ui";

export default function NotFound() {
  return (
    <Page>
      <Empty action={{ href: "/articles", label: "글 목록으로" }}>찾는 화면이 없거나 지워졌습니다.</Empty>
    </Page>
  );
}
