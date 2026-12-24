"use client";

import { useEffect } from "react";
import { PRIMARY, Page } from "@/components/ui";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Page>
      <div className="py-16 text-center">
        <h1 className="text-lg font-bold">화면을 불러오지 못했습니다</h1>
        <p className="mt-2 text-sm text-muted">잠시 뒤에 다시 시도해 주세요.</p>
        <button onClick={() => retry()} className={`mt-5 ${PRIMARY}`}>
          다시 시도
        </button>
      </div>
    </Page>
  );
}
