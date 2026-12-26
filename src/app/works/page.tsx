import type { Metadata } from "next";
import { Page, PageTitle } from "@/components/ui";
import { WorkList } from "./work-list";

export const metadata: Metadata = { title: "내가 만든 것 · idea-miner" };

export default function WorksPage() {
  return (
    <Page>
      <PageTitle title="내가 만든 것" guide="works" />
      <WorkList />
    </Page>
  );
}
