import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, expectedToken } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const expected = await expectedToken();
  // APP_PASSWORD 가 없으면 (로컬 개발) 잠금 없이 통과
  if (!expected) return NextResponse.next();
  if (request.cookies.get(AUTH_COOKIE)?.value === expected) return NextResponse.next();
  const url = new URL("/login", request.url);
  url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  // 로그인 화면, Cron API(자체 CRON_SECRET 검사), 정적 파일은 제외
  matcher: ["/((?!login|api/cron|_next/static|_next/image|favicon.ico).*)"],
};
