"use client";

import { useFormStatus } from "react-dom";

/** 보내는 동안 다시 눌리지 않게 잠그고 진행 중임을 보여 준다 */
export function SubmitButton({ pendingText, className, children }: { pendingText: string; className: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}
