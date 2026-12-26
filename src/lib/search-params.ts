/** 목록 화면들이 함께 쓰는 주소(검색·필터·쪽) 읽기와 만들기 */
export type SearchParams = Record<string, string | string[] | undefined>;

export function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

/** ?page= 값. 숫자가 아니거나 1보다 작으면 1 */
export function pageOf(v: string | string[] | undefined): number {
  return Math.max(1, Math.floor(Number(one(v))) || 1);
}

/** 아는 값일 때만 돌려주고, 모르는 값이면 fallback */
export function pickKey<K extends string, F extends string>(v: string | string[] | undefined, allowed: Record<K, unknown>, fallback: F): K | F {
  const value = one(v);
  return Object.hasOwn(allowed, value) ? (value as K) : fallback;
}

/** 필터 링크를 만드는 함수. 빈 값과 기본값은 주소에 적지 않고, page 는 따로 주지 않으면 처음으로 돌아간다 */
export function hrefMaker<S extends Record<string, string | undefined>>(path: string, base: S, defaults: Partial<Record<keyof S, string>> = {}) {
  return (patch: Partial<Record<keyof S | "page", string>> = {}): string => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...base, page: "", ...patch })) {
      if (v && v !== defaults[k as keyof S] && !(k === "page" && v === "1")) p.set(k, v);
    }
    const s = p.toString();
    return s ? `${path}?${s}` : path;
  };
}

/**
 * 검색어 → PostgREST or() 안에 넣어도 되는 ilike 조각.
 * 쉼표·괄호·따옴표는 조건을 깨뜨리므로 아무 글자 하나(_)로 바꾼다. 빈칸으로 바꾸면 "(긴급) 앱 개발" 같은 제목을 제목 그대로 찾지 못한다.
 */
export function likePattern(q: string): string {
  return q.trim().replace(/[%,()"\\*]/g, "_");
}
