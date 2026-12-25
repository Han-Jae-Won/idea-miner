"use client";

import { useFormStatus } from "react-dom";
import type { TipId } from "@/lib/help";
import { tip } from "./help-tip";

/** 보내는 동안 다시 눌리지 않게 잠그고 진행 중임을 보여 준다. pressed = 켜고 끄는 버튼일 때 지금 상태 */
export function SubmitButton({
  pendingText,
  className,
  pressed,
  help,
  children,
}: {
  pendingText: string;
  className: string;
  pressed?: boolean;
  help?: TipId;
  children: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} aria-pressed={pressed} {...(help && tip(help))} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}
