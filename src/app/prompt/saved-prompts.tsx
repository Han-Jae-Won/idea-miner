"use client";

import { CopyTextButton } from "@/components/copy-text-button";
import { DANGER, FIELD, SMALL } from "@/components/ui";
import { promptStore } from "@/lib/workspace-store";

/** 이름을 붙여 저장한 프롬프트. 이름을 누르면 열리고, 고쳐서 다시 쓸 수 있다 */
export function SavedPrompts() {
  const saved = promptStore.useValue() ?? [];
  if (saved.length === 0) return null;
  return (
    <section id="saved-prompts" className="mt-10 border-t border-line pt-6">
      <h2 className="text-lg font-bold">
        저장한 프롬프트 <span className="text-sm font-normal text-muted">{saved.length}개</span>
      </h2>
      <ul className="mt-2 divide-y divide-line">
        {saved.map((p) => (
          <li key={p.id}>
            <details>
              <summary className="cursor-pointer py-3 font-medium break-words">
                {p.name} <span className="ml-1 text-xs font-normal text-muted">{p.createdAt.replaceAll("-", ".")}</span>
              </summary>
              <div className="flex flex-col gap-2 pb-4">
                <textarea
                  value={p.text}
                  onChange={(e) => promptStore.set(saved.map((x) => (x.id === p.id ? { ...x, text: e.target.value } : x)))}
                  rows={10}
                  aria-label={`${p.name} 내용`}
                  className={`${FIELD} text-sm leading-relaxed`}
                />
                <div className="flex items-start justify-between gap-2">
                  <CopyTextButton text={p.text} notice="AI 대화창에 붙여 넣으세요." className={SMALL} />
                  <button type="button" onClick={() => promptStore.set(saved.filter((x) => x.id !== p.id))} className={`${DANGER} min-h-10 px-3 text-[13px]`}>
                    지우기
                  </button>
                </div>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
