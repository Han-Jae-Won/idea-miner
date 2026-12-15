/** 혼자 쓰는 앱용 간단 비밀번호 잠금. APP_PASSWORD 의 SHA-256 을 쿠키에 담는다. */
export const AUTH_COOKIE = "im_auth";

export async function passwordToken(password: string): Promise<string> {
  const data = new TextEncoder().encode(`idea-miner:${password}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function expectedToken(): Promise<string | null> {
  const pw = process.env.APP_PASSWORD;
  return pw ? passwordToken(pw) : null;
}
