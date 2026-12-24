import { Page } from "@/components/ui";

export default function Loading() {
  return (
    <Page>
      <p role="status" className="sr-only">
        불러오는 중입니다
      </p>
      <div aria-hidden className="animate-pulse">
        <div className="h-7 w-36 rounded bg-surface" />
        <div className="mt-3 h-4 w-3/4 rounded bg-surface" />
        <div className="mt-5 h-11 rounded-lg bg-surface" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="mt-6">
            <div className="h-5 w-11/12 rounded bg-surface" />
            <div className="mt-2 h-3.5 w-1/2 rounded bg-surface" />
          </div>
        ))}
      </div>
    </Page>
  );
}
