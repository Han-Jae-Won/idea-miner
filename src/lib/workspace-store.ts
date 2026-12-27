import type { Tracked } from "./activity-store";
import { asList, createStore, newId } from "./browser-store";
import { kstToday } from "./format";
import type { PhraseKind } from "./phrases";

/** 오늘 할 일. 공모전이나 통찰에서 넣은 것은 id 가 "contest:12" 처럼 정해져 있어 두 번 들어가지 않는다 */
export type Todo = { id: string; text: string; href?: string; doneOn?: string };

/** 아직 한 번도 적지 않았으면 null. 그때는 예전 방식(tracked 의 inToday)으로 담아 둔 공모전을 이어받는다 */
export const todoStore = createStore<Todo[] | null>("idea-miner:todos:v1", (v) => (Array.isArray(v) ? (v as Todo[]) : null));

/** 화면에 보일 할 일. 어제까지 끝낸 것은 뺀다 */
export function todosOf(stored: Todo[] | null, tracked: Tracked, today: string): Todo[] {
  const list = stored ?? Object.values(tracked).filter((t) => t.inToday).map((t) => ({ id: t.key, text: t.title, href: t.href }));
  return list.filter((t: Todo) => !t.doneOn || t.doneOn >= today);
}

export function addTodo(list: Todo[], todo: { id?: string; text: string; href?: string }): Todo[] {
  const text = todo.text.trim().slice(0, 200);
  if (!text || (todo.id && list.some((t) => t.id === todo.id))) return list;
  return [...list, { id: todo.id ?? newId(), text, ...(todo.href && { href: todo.href }) }];
}

export function toggleDone(list: Todo[], id: string, today: string = kstToday()): Todo[] {
  return list.map((t) => (t.id === id ? { ...t, doneOn: t.doneOn ? undefined : today } : t));
}

/** 이름을 붙여 저장한 프롬프트 */
export type SavedPrompt = { id: string; name: string; text: string; createdAt: string };
export const promptStore = createStore("idea-miner:saved-prompts:v1", asList<SavedPrompt>);

/** 신청할 때 되풀이해 쓰는 문장. 처음에는 소개 문구만 있어서 저장칸 이름이 intros 다. kind 가 없으면 자기소개 */
export type Intro = { id: string; name: string; text: string; kind?: PhraseKind };
export const introStore = createStore("idea-miner:intros:v1", asList<Intro>);

/** 내가 만든 앱·웹과 그 시작점 */
export const ORIGINS = ["공모전", "불편", "외주 공고", "뉴스", "내 생각"] as const;
export type Origin = (typeof ORIGINS)[number];
export type Work = { id: string; name: string; url: string; origin: Origin; from: string; memo: string; createdAt: string };
export const workStore = createStore("idea-miner:works:v1", asList<Work>);

/** "my-app.vercel.app" 처럼 https 를 빼고 적어도 열리는 주소로 바꾼다. 주소가 아니면 빈칸 */
export function webAddress(input: string): string {
  const s = input.trim();
  if (!s) return "";
  const url = /^[a-z][a-z0-9+.-]*:/i.test(s) && !/^[^/]+:\d/.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : "";
  } catch {
    return "";
  }
}
