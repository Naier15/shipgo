"use client";

import Turnstile from "react-turnstile";

type AuthTurnstileProps = {
  siteKey: string;
  show: boolean;
  mountKey: number;
  isFormReady: boolean;
  waitingHint?: string;
  notReadyHint?: string;
  onLoad: (widgetId: string) => void;
  onVerify: (token: string) => void;
  onExpire: () => void;
  onError: () => void;
};

export default function AuthTurnstile({
  siteKey,
  show,
  mountKey,
  isFormReady,
  waitingHint = "Проверка появится через пару секунд после того, как вы закончите ввод.",
  notReadyHint,
  onLoad,
  onVerify,
  onExpire,
  onError,
}: AuthTurnstileProps) {
  if (!siteKey) {
    return (
      <p className="text-xs text-red-500">
        Добавьте `TURNSTILE_SITE_KEY`, чтобы включить проверку.
      </p>
    );
  }

  if (!isFormReady) {
    return notReadyHint ? (
      <p className="text-xs text-w-second">{notReadyHint}</p>
    ) : null;
  }

  if (!show) {
    return <p className="text-xs text-w-second">{waitingHint}</p>;
  }

  return (
    <Turnstile
      key={mountKey}
      sitekey={siteKey}
      theme="light"
      size="flexible"
      onLoad={onLoad}
      onVerify={onVerify}
      onExpire={onExpire}
      onError={onError}
    />
  );
}
