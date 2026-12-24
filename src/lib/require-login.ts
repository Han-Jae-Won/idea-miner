import { cookies } from "next/headers";
import { AUTH_COOKIE, expectedToken } from "./auth";

/** 서버 액션은 주소만 알면 직접 부를 수 있으므로 proxy 와 별도로 액션 안에서도 로그인을 확인한다. */
export async function requireLogin() {
  const expected = await expectedToken();
  if (expected && (await cookies()).get(AUTH_COOKIE)?.value !== expected) throw new Error("로그인이 필요합니다");
}
