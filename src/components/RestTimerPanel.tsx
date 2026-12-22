"use client";

import { formatTimerClock } from "@/lib/epley";

export const REST_PRESETS = [60, 90, 120, 180] as const;

export type TimerStatus = "idle" | "running" | "paused" | "finished";

interface RestTimerPanelProps {
  presetSeconds: number;
  maxDurationSeconds: number;
  remainingSeconds: number;
  status: TimerStatus;
  vibrationAvailable: boolean;
  onSelectPreset: (seconds: number) => void;
  onToggleStartPause: () => void;
  onReset: () => void;
  onAdjustSeconds: (deltaSeconds: number) => void;
  onDismissAlert: () => void;
}

export function RestTimerPanel({
  presetSeconds,
  maxDurationSeconds,
  remainingSeconds,
  status,
  vibrationAvailable,
  onSelectPreset,
  onToggleStartPause,
  onReset,
  onAdjustSeconds,
  onDismissAlert,
}: RestTimerPanelProps) {
  const progressPercent =
    maxDurationSeconds > 0
      ? Math.min(100, Math.max(0, (remainingSeconds / maxDurationSeconds) * 100))
      : 0;

  const isRunning = status === "running";
  const isFinished = status === "finished";

  const statusLabel =
    status === "running"
      ? "Descansando"
      : status === "paused"
        ? "Pausado"
        : status === "finished"
          ? "Tempo esgotado!"
          : "Pronto para iniciar";

  return (
    <div className="space-y-5">
      {/* Display principal do cronômetro */}
      <section
        aria-label="Cronômetro de descanso"
        className={`rounded-2xl border p-5 transition-colors ${
          isFinished
            ? "animate-iron-alert border-2"
            : "border-[#262932] bg-[#121317]"
        }`}
      >
        <div className="flex items-center justify-between">
          <span
            className={`text-xs font-bold uppercase tracking-wider ${
              isFinished ? "text-current" : "text-zinc-400"
            }`}
          >
            {statusLabel}
          </span>
          <span
            className={`font-mono text-xs font-semibold tabular-nums ${
              isFinished ? "text-current" : "text-zinc-500"
            }`}
          >
            Alvo: {presetSeconds}s
          </span>
        </div>

        <div className="my-6 text-center">
          <p
            id="rest-timer-display"
            aria-live="off"
            className={`font-mono text-7xl font-extrabold tracking-tight tabular-nums leading-none ${
              isFinished ? "text-current" : "text-zinc-50"
            }`}
          >
            {formatTimerClock(remainingSeconds)}
          </p>
        </div>

        {/* Barra de progresso */}
        <div
          className={`h-3 w-full overflow-hidden rounded-full ${
            isFinished ? "bg-black/25" : "bg-[#1e212a]"
          }`}
          role="progressbar"
          aria-valuenow={Math.round(progressPercent)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso do tempo de descanso"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-150 ${
              isFinished ? "bg-current" : "bg-amber-500"
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {isFinished && (
          <div className="mt-5 space-y-3 text-center">
            <p className="text-base font-extrabold uppercase tracking-wide">
              Hora da próxima série
            </p>
            <button
              id="timer-dismiss-alert-btn"
              type="button"
              onClick={onDismissAlert}
              className="min-h-13 w-full rounded-xl bg-zinc-950 px-5 text-base font-bold text-zinc-50 shadow-sm active:scale-[0.98]"
            >
              Dispensar alerta e resetar
            </button>
          </div>
        )}
      </section>

      {/* Presets rápidos */}
      <section aria-label="Presets de descanso" className="space-y-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Presets rápidos
        </h2>
        <div className="grid grid-cols-4 gap-2">
          {REST_PRESETS.map((seconds) => {
            const selected = presetSeconds === seconds;
            return (
              <button
                key={seconds}
                id={`timer-preset-${seconds}`}
                type="button"
                onClick={() => onSelectPreset(seconds)}
                aria-pressed={selected}
                className={`min-h-14 rounded-xl border font-mono text-base font-bold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  selected
                    ? "border-amber-400 bg-amber-500 text-zinc-950"
                    : "border-[#2a2e38] bg-[#16181e] text-zinc-100 active:bg-zinc-800"
                }`}
              >
                {seconds}s
              </button>
            );
          })}
        </div>
      </section>

      {/* Ajuste fino -15s / +15s */}
      <section aria-label="Ajuste rápido de tempo" className="grid grid-cols-2 gap-3">
        <button
          id="timer-minus-15-btn"
          type="button"
          onClick={() => onAdjustSeconds(-15)}
          className="min-h-14 rounded-xl border border-[#2d313c] bg-[#16181e] font-mono text-lg font-bold text-zinc-100 transition-colors hover:border-zinc-500 active:scale-[0.98] active:bg-zinc-800"
        >
          -15s
        </button>
        <button
          id="timer-plus-15-btn"
          type="button"
          onClick={() => onAdjustSeconds(15)}
          className="min-h-14 rounded-xl border border-[#2d313c] bg-[#16181e] font-mono text-lg font-bold text-zinc-100 transition-colors hover:border-zinc-500 active:scale-[0.98] active:bg-zinc-800"
        >
          +15s
        </button>
      </section>

      {/* Controles principais: Iniciar/Pausar e Resetar */}
      <section aria-label="Controles do cronômetro" className="grid grid-cols-[1.6fr_1fr] gap-3">
        <button
          id="timer-toggle-btn"
          type="button"
          onClick={onToggleStartPause}
          className={`min-h-16 rounded-xl px-5 text-lg font-bold transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
            isRunning
              ? "border border-amber-400/70 bg-amber-500/15 text-amber-300"
              : "bg-amber-500 text-zinc-950 hover:bg-amber-400"
          }`}
        >
          {isRunning ? "Pausar" : "Iniciar"}
        </button>

        <button
          id="timer-reset-btn"
          type="button"
          onClick={onReset}
          className="min-h-16 rounded-xl border border-[#323642] bg-[#1a1c22] px-4 text-base font-bold text-zinc-200 transition-colors hover:border-zinc-500 active:scale-[0.98] active:bg-zinc-800"
        >
          Resetar
        </button>
      </section>

      {/* Indicação discreta de vibração / fallback */}
      <p className="rounded-xl border border-[#22252e] bg-[#101115] px-3.5 py-2.5 text-center text-xs text-zinc-400">
        {vibrationAvailable
          ? "Ao chegar em 00:00: alerta visual intenso + vibração tátil."
          : "Ao chegar em 00:00: alerta visual intenso (vibração indisponível neste navegador)."}
      </p>
    </div>
  );
}
