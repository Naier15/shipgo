"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const DEFAULT_IDLE_MS = 2000;

type TurnstileWindow = Window & {
  turnstile?: { reset: (widgetId: string) => void };
};

export function useDebouncedTurnstile(isFormReady: boolean, idleMs = DEFAULT_IDLE_MS) {
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [isCaptchaVerified, setIsCaptchaVerified] = useState(false);
  const [turnstileWidgetId, setTurnstileWidgetId] = useState<string | null>(null);
  const [showCaptcha, setShowCaptcha] = useState(false);
  const [captchaMountKey, setCaptchaMountKey] = useState(0);

  const isFormReadyRef = useRef(isFormReady);
  const scheduleRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isFormReadyRef.current = isFormReady;
  }, [isFormReady]);

  const clearScheduledShow = useCallback(() => {
    if (scheduleRef.current) {
      clearTimeout(scheduleRef.current);
      scheduleRef.current = null;
    }
  }, []);

  const hideCaptcha = useCallback(() => {
    setShowCaptcha(false);
    setCaptchaToken(null);
    setIsCaptchaVerified(false);
  }, []);

  const scheduleCaptchaShow = useCallback(() => {
    clearScheduledShow();
    scheduleRef.current = setTimeout(() => {
      scheduleRef.current = null;
      if (!isFormReadyRef.current) return;
      setShowCaptcha(true);
      setCaptchaMountKey((key) => key + 1);
    }, idleMs);
  }, [clearScheduledShow, idleMs]);

  /** Вызывать при каждом изменении полей формы. */
  const onAuthFieldChange = useCallback(() => {
    hideCaptcha();
    scheduleCaptchaShow();
  }, [hideCaptcha, scheduleCaptchaShow]);

  useEffect(() => {
    if (!isFormReady) {
      clearScheduledShow();
      hideCaptcha();
    }
  }, [clearScheduledShow, hideCaptcha, isFormReady]);

  useEffect(() => () => {
    clearScheduledShow();
  }, [clearScheduledShow]);

  const resetCaptcha = useCallback(() => {
    if (turnstileWidgetId && typeof window !== "undefined") {
      (window as TurnstileWindow).turnstile?.reset(turnstileWidgetId);
    }
    hideCaptcha();
    if (isFormReadyRef.current) {
      scheduleCaptchaShow();
    }
  }, [hideCaptcha, scheduleCaptchaShow, turnstileWidgetId]);

  return {
    captchaToken,
    isCaptchaVerified,
    showCaptcha,
    captchaMountKey,
    onAuthFieldChange,
    resetCaptcha,
    turnstileHandlers: {
      onLoad: setTurnstileWidgetId,
      onVerify: (token: string) => {
        setCaptchaToken(token);
        setIsCaptchaVerified(true);
      },
      onExpire: () => {
        setCaptchaToken(null);
        setIsCaptchaVerified(false);
      },
      onError: () => {
        setCaptchaToken(null);
        setIsCaptchaVerified(false);
      },
    },
  };
}
