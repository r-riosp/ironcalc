/**
 * Verifica se a Web Vibration API está disponível no navegador atual.
 */
export function isVibrationSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.vibrate === "function"
  );
}

/**
 * Dispara padrão de vibração seguro ao final do descanso, sem lançar erro
 * em navegadores ou plataformas sem suporte (ex.: iOS Safari / desktop).
 */
export function triggerRestCompleteVibration(): boolean {
  if (!isVibrationSupported()) {
    return false;
  }

  try {
    return navigator.vibrate([260, 120, 260, 120, 420]);
  } catch {
    return false;
  }
}

/**
 * Feedback tátil leve opcional para ações de botão em dispositivos compatíveis.
 */
export function triggerLightTapVibration(): boolean {
  if (!isVibrationSupported()) {
    return false;
  }

  try {
    return navigator.vibrate(15);
  } catch {
    return false;
  }
}
