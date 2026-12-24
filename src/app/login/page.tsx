import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SubmitButton } from "@/components/submit-button";
import { FIELD, PRIMARY } from "@/components/ui";
import { AUTH_COOKIE, expectedToken, passwordToken } from "@/lib/auth";
import { safePath } from "@/lib/path";

async function login(formData: FormData) {
  "use server";
  const expected = await expectedToken();
  const next = String(formData.get("next") || "/");
  const token = await passwordToken(String(formData.get("password") ?? ""));
  if (expected && token !== expected) redirect(`/login?error=1&next=${encodeURIComponent(next)}`);
  (await cookies()).set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
  redirect(safePath(next));
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-xl font-bold">idea-miner</h1>
      <form action={login} className="flex flex-col gap-3">
        <input type="hidden" name="next" value={next ?? "/"} />
        <input
          type="password"
          name="password"
          placeholder="비밀번호"
          aria-label="비밀번호"
          autoComplete="current-password"
          autoFocus
          className={FIELD}
        />
        {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">비밀번호가 틀렸습니다.</p>}
        <SubmitButton pendingText="확인 중…" className={PRIMARY}>
          들어가기
        </SubmitButton>
      </form>
    </main>
  );
}
