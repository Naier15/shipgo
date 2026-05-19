/** Снимает фокус с поля ввода (на мобильных blur часто не успевает до «Сохранить»). */
export function flushActiveFormField(): void {
  const active = document.activeElement;
  if (active instanceof HTMLElement) {
    active.blur();
  }
}

/** Даёт браузеру обработать blur/onBlur перед сохранением. */
export async function waitForFieldCommit(): Promise<void> {
  flushActiveFormField();
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}
