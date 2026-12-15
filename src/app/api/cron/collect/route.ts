import { collectIncremental } from "@/lib/collect";

// Vercel 함수 최대 실행 시간 (Hobby 기본 한도 내)
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    const result = await collectIncremental({ deadlineMs: 50_000 });
    return Response.json(result);
  } catch (e) {
    console.error(e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
