import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { HOME_QUICK_LINKS, NAV_GROUPS, ROUTE_IDS, ROUTES, to } from "./routes";

const APP = join(process.cwd(), "src/app");
const hasPage = (path: string) => existsSync(join(APP, path, "page.tsx"));
const pathOf = (href: string) => href.split(/[?#]/)[0];

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) && !name.includes(".test.") ? [path] : [];
  });
}

test("이동할 곳의 목록: 주소마다 실제 화면이 있고 겹치지 않는다", () => {
  for (const id of ROUTE_IDS) assert.ok(hasPage(ROUTES[id].href), `${id} → ${ROUTES[id].href}`);
  for (const l of HOME_QUICK_LINKS) assert.ok(hasPage(pathOf(l.href)), l.href);
  assert.equal(new Set(ROUTE_IDS.map((id) => ROUTES[id].href)).size, ROUTE_IDS.length);
});

test("'기타'가 아닌 화면은 모두 메뉴에 한 번씩 나온다", () => {
  const inMenu = NAV_GROUPS.flatMap((g) => g.ids);
  assert.deepEqual([...inMenu].sort(), ROUTE_IDS.filter((id) => ROUTES[id].group !== "기타").sort());
});

test("코드에 직접 적은 링크도 실제 화면으로 이어진다", () => {
  const broken: string[] = [];
  for (const file of sources(join(process.cwd(), "src"))) {
    // href="/…", href: "/…", href={`/…`}, action="/…" 의 첫 부분만 본다. ${…} 가 섞인 상세 주소는 앞 폴더까지 확인한다
    for (const m of readFileSync(file, "utf8").matchAll(/(?:href|action)\s*[=:]\s*\{?\s*["'`](\/[^"'`]*)["'`]/g)) {
      const path = pathOf(m[1].replace(/\/?\$\{[^]*$/, ""));
      if (!hasPage(path)) broken.push(`${file}: ${m[1]}`);
    }
  }
  assert.deepEqual(broken, []);
});

test("to: 빈 값은 빼고 한글과 기호를 안전하게 넣는다", () => {
  assert.equal(to("contests"), "/contests");
  assert.equal(to("bids", { q: "", work: "all" }), "/bids?work=all");
  assert.equal(new URL(to("bids", { q: "(긴급) A&B" }), "http://x").searchParams.get("q"), "(긴급) A&B");
});
