import { collectNews } from "@/lib/collect-news";

// Vercel 함수 최대 실행 시간 (Hobby 기본 한도 내)
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    return Response.json(await collectNews({ deadlineMs: 55_000 }));
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof Error ? e.message : "수집 실패" }, { status: 500 });
  }
}
