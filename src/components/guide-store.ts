import { createStore } from "@/lib/browser-store";

/** 파미의 말을 어디까지 봤는지. 이 기기에만 적어 둔다 */
type State = { seen: string[]; off: boolean };

const store = createStore<State>("pami", (saved) => {
  const v = (saved ?? {}) as Partial<State>;
  return { seen: Array.isArray(v.seen) ? v.seen : [], off: v.off === true };
});

/** 서버와 첫 그림에서는 null. 이미 본 화면에서 말풍선이 번쩍이지 않게 한다 */
export const useGuideState = store.useValue;

export const markSeen = (id: string) => store.set({ ...store.get(), seen: [...new Set([...store.get().seen, id])] });
export const setAuto = (on: boolean) => store.set(on ? { off: false, seen: [] } : { ...store.get(), off: true });
