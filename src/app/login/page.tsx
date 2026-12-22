import { cookies } from "next/headers";
import { redirect } from "next/navigation";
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
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-xl font-bold">idea-miner</h1>
      <form action={login} className="flex flex-col gap-3">
        <input type="hidden" name="next" value={next ?? "/"} />
        <input
          type="password"
          name="password"
          placeholder="비밀번호"
          autoFocus
          className="rounded-lg border border-zinc-300 px-3 py-3 text-base dark:border-zinc-700 dark:bg-zinc-900"
        />
        {error && <p className="text-sm text-red-600">비밀번호가 틀렸습니다.</p>}
        <button className="rounded-lg bg-zinc-900 py-3 font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
          들어가기
        </button>
      </form>
    </main>
  );
}
