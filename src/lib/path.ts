/** 앱 안의 경로("/…")만 통과시킨다. "//evil.com" 같은 바깥 주소는 "/" 로. */
export function safePath(path: string | string[] | undefined | null): string {
  if (typeof path !== "string" || !/^\/(?![/\\])/.test(path)) return "/";
  return path;
}

/** 글 상세 주소. from = 돌아갈 화면 (검색·필터·페이지 포함) */
export function articleHref(id: number, from: string): string {
  return from === "/" ? `/articles/${id}` : `/articles/${id}?from=${encodeURIComponent(from)}`;
}
