import { ASPECTS, type Script } from "@/lib/pami";

/** 뭘 하는지, 하면 어떻게 되는지 */
export function ScriptSummary({ script }: { script: Script }) {
  return (
    <dl className="space-y-2 text-base leading-snug">
      <div>
        <dt className="text-[13px] font-semibold text-muted">뭘 해요?</dt>
        <dd className="font-semibold">{script.what}</dd>
      </div>
      <div>
        <dt className="text-[13px] font-semibold text-muted">하면 어떻게 돼요?</dt>
        <dd>{script.result}</dd>
      </div>
    </dl>
  );
}

/** 육하원칙의 나머지: 누가·언제·어디서·왜·어떻게 */
export function ScriptDetails({ script }: { script: Script }) {
  return (
    <dl className="space-y-1.5 text-sm leading-relaxed">
      {ASPECTS.map((a) => (
        <div key={a.key} className="flex gap-2">
          <dt className="w-13 shrink-0 font-semibold text-accent">{a.label}</dt>
          <dd className="min-w-0 flex-1">{script[a.key]}</dd>
        </div>
      ))}
      <div className="flex gap-2">
        <dt className="w-13 shrink-0 font-semibold text-accent">어떻게</dt>
        <dd className="min-w-0 flex-1">
          <ol className="list-decimal space-y-0.5 pl-4">
            {script.how.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ol>
        </dd>
      </div>
    </dl>
  );
}
