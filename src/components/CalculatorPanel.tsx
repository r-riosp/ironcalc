"use client";

import { useRef, useState } from "react";
import {
  PRESET_EXERCISES,
  buildPercentageTable,
  calculateEpley1RM,
  formatKg,
  parseLocaleNumber,
  validateCalculationInput,
  type CalculationInputErrors,
  type CalculationRecord,
} from "@/lib/epley";
import { triggerLightTapVibration } from "@/lib/haptics";

interface CalculatorPanelProps {
  activeResult: CalculationRecord | null;
  selectedPreset: string;
  customExercise: string;
  weightInput: string;
  repsInput: string;
  onSelectPreset: (value: string) => void;
  onChangeCustomExercise: (value: string) => void;
  onChangeWeight: (value: string) => void;
  onChangeReps: (value: string) => void;
  onCalculated: (record: CalculationRecord) => void;
  onQuickStartRest: (seconds: number) => void;
}

export function CalculatorPanel({
  activeResult,
  selectedPreset,
  customExercise,
  weightInput,
  repsInput,
  onSelectPreset,
  onChangeCustomExercise,
  onChangeWeight,
  onChangeReps,
  onCalculated,
  onQuickStartRest,
}: CalculatorPanelProps) {
  const [errors, setErrors] = useState<CalculationInputErrors>({});
  const customInputRef = useRef<HTMLInputElement | null>(null);

  const isCustomMode = selectedPreset === "Outro";
  const resolvedExercise = isCustomMode ? customExercise : selectedPreset;

  function clearFieldError(field: keyof CalculationInputErrors) {
    setErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handlePresetClick(preset: string) {
    triggerLightTapVibration();
    onSelectPreset(preset);
    clearFieldError("exercise");
    if (preset === "Outro") {
      setTimeout(() => customInputRef.current?.focus(), 0);
    }
  }

  function stepWeight(delta: number) {
    triggerLightTapVibration();
    const current = parseLocaleNumber(weightInput);
    const base = Number.isFinite(current) && current > 0 ? current : 0;
    const next = Math.max(2, Math.round((base + delta) * 10) / 10);
    onChangeWeight(String(next));
    clearFieldError("weight");
  }

  function stepReps(delta: number) {
    triggerLightTapVibration();
    const current = parseLocaleNumber(repsInput);
    const base =
      Number.isFinite(current) && current > 0 ? Math.trunc(current) : 0;
    const next = Math.max(1, Math.min(100, base + delta));
    onChangeReps(String(next));
    clearFieldError("reps");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateCalculationInput({
      exercise: resolvedExercise,
      weight: weightInput,
      reps: repsInput,
    });

    if (!result.valid) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    triggerLightTapVibration();

    const estimated1RM = calculateEpley1RM(
      result.data.weightKg,
      result.data.reps,
    );

    const id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    onCalculated({
      id,
      exercise: result.data.exercise,
      weightKg: result.data.weightKg,
      reps: result.data.reps,
      estimated1RM,
      createdAt: new Date().toISOString(),
    });
  }

  const percentageRows = activeResult
    ? buildPercentageTable(activeResult.estimated1RM)
    : [];

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-[#262932] bg-[#121317] p-4 space-y-5"
      >
        {/* Seleção de exercício */}
        <fieldset className="space-y-2.5">
          <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Exercício
          </legend>
          <div className="grid grid-cols-2 gap-2.5">
            {[...PRESET_EXERCISES, "Outro"].map((option) => {
              const active = selectedPreset === option;
              return (
                <button
                  key={option}
                  id={`exercise-preset-${option.toLowerCase()}`}
                  type="button"
                  onClick={() => handlePresetClick(option)}
                  aria-pressed={active}
                  className={`min-h-13 rounded-xl border px-3 py-2.5 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                    active
                      ? "border-amber-400 bg-amber-500 text-zinc-950"
                      : "border-[#2a2e38] bg-[#1a1c22] text-zinc-100 active:bg-zinc-800"
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          {isCustomMode && (
            <div className="pt-1">
              <label
                htmlFor="custom-exercise-input"
                className="sr-only"
              >
                Nome do exercício customizado
              </label>
              <input
                ref={customInputRef}
                id="custom-exercise-input"
                type="text"
                maxLength={48}
                placeholder="Ex.: Desenvolvimento Militar"
                value={customExercise}
                onChange={(e) => {
                  onChangeCustomExercise(e.target.value);
                  clearFieldError("exercise");
                }}
                aria-invalid={Boolean(errors.exercise)}
                aria-describedby={
                  errors.exercise ? "exercise-error-msg" : undefined
                }
                className={`min-h-13 w-full rounded-xl border bg-[#0d0e12] px-4 text-base text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 ${
                  errors.exercise
                    ? "border-red-500 focus:ring-red-500/40"
                    : "border-[#323642] focus:border-amber-400 focus:ring-amber-400/30"
                }`}
              />
            </div>
          )}

          {errors.exercise && (
            <p
              id="exercise-error-msg"
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-300"
            >
              <span aria-hidden="true">!</span>
              <span>{errors.exercise}</span>
            </p>
          )}
        </fieldset>

        {/* Entrada de peso */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <label
              htmlFor="weight-input"
              className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
            >
              Peso levantado (kg)
            </label>
            <span className="text-xs text-zinc-500">Ajuste ±2 kg</span>
          </div>

          <div className="grid grid-cols-[64px_1fr_64px] gap-2">
            <button
              id="weight-minus-btn"
              type="button"
              onClick={() => stepWeight(-2)}
              aria-label="Diminuir peso em 2 kg"
              className="min-h-14 rounded-xl border border-[#2d313c] bg-[#1a1c22] font-mono text-lg font-bold text-zinc-100 active:scale-[0.98] active:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              -2
            </button>

            <input
              id="weight-input"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="100"
              value={weightInput}
              onChange={(e) => {
                onChangeWeight(e.target.value);
                clearFieldError("weight");
              }}
              aria-invalid={Boolean(errors.weight)}
              aria-describedby={errors.weight ? "weight-error-msg" : undefined}
              className={`min-h-14 w-full rounded-xl border bg-[#0d0e12] px-3 text-center font-mono text-2xl font-bold tabular-nums text-zinc-50 placeholder:text-zinc-600 focus:outline-none focus:ring-2 ${
                errors.weight
                  ? "border-red-500 focus:ring-red-500/40"
                  : "border-[#323642] focus:border-amber-400 focus:ring-amber-400/30"
              }`}
            />

            <button
              id="weight-plus-btn"
              type="button"
              onClick={() => stepWeight(2)}
              aria-label="Aumentar peso em 2 kg"
              className="min-h-14 rounded-xl border border-[#2d313c] bg-[#1a1c22] font-mono text-lg font-bold text-zinc-100 active:scale-[0.98] active:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              +2
            </button>
          </div>

          {errors.weight && (
            <p
              id="weight-error-msg"
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-300"
            >
              <span aria-hidden="true">!</span>
              <span>{errors.weight}</span>
            </p>
          )}
        </div>

        {/* Entrada de repetições */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <label
              htmlFor="reps-input"
              className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
            >
              Repetições realizadas
            </label>
            <span className="text-xs text-zinc-500">Ajuste ±1 rep</span>
          </div>

          <div className="grid grid-cols-[64px_1fr_64px] gap-2">
            <button
              id="reps-minus-btn"
              type="button"
              onClick={() => stepReps(-1)}
              aria-label="Diminuir 1 repetição"
              className="min-h-14 rounded-xl border border-[#2d313c] bg-[#1a1c22] font-mono text-lg font-bold text-zinc-100 active:scale-[0.98] active:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              -1
            </button>

            <input
              id="reps-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="5"
              value={repsInput}
              onChange={(e) => {
                onChangeReps(e.target.value);
                clearFieldError("reps");
              }}
              aria-invalid={Boolean(errors.reps)}
              aria-describedby={errors.reps ? "reps-error-msg" : undefined}
              className={`min-h-14 w-full rounded-xl border bg-[#0d0e12] px-3 text-center font-mono text-2xl font-bold tabular-nums text-zinc-50 placeholder:text-zinc-600 focus:outline-none focus:ring-2 ${
                errors.reps
                  ? "border-red-500 focus:ring-red-500/40"
                  : "border-[#323642] focus:border-amber-400 focus:ring-amber-400/30"
              }`}
            />

            <button
              id="reps-plus-btn"
              type="button"
              onClick={() => stepReps(1)}
              aria-label="Aumentar 1 repetição"
              className="min-h-14 rounded-xl border border-[#2d313c] bg-[#1a1c22] font-mono text-lg font-bold text-zinc-100 active:scale-[0.98] active:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              +1
            </button>
          </div>

          {errors.reps && (
            <p
              id="reps-error-msg"
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-300"
            >
              <span aria-hidden="true">!</span>
              <span>{errors.reps}</span>
            </p>
          )}
        </div>

        {/* Botão principal */}
        <button
          id="calculate-1rm-btn"
          type="submit"
          className="min-h-15 w-full rounded-xl bg-amber-500 px-5 text-lg font-bold tracking-tight text-zinc-950 transition-colors hover:bg-amber-400 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
        >
          Calcular 1RM
        </button>
      </form>

      {/* Resultado e Tabela de Porcentagens */}
      {activeResult ? (
        <section
          aria-label="Resultado do 1RM estimado"
          className="space-y-4"
        >
          <div className="rounded-2xl border border-[#2b2f3a] bg-[#121317] p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  1RM Estimado · Epley
                </p>
                <h2 className="mt-1 truncate text-lg font-bold text-zinc-100">
                  {activeResult.exercise}
                </h2>
              </div>
              <span className="shrink-0 rounded-lg border border-[#2e323e] bg-[#1a1c22] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-zinc-300">
                {formatKg(activeResult.weightKg)} kg × {activeResult.reps}
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <span
                id="estimated-1rm-value"
                className="font-mono text-5xl font-extrabold tracking-tight tabular-nums text-amber-400"
              >
                {formatKg(activeResult.estimated1RM, 1)}
              </span>
              <span className="font-mono text-xl font-semibold text-zinc-400">
                kg
              </span>
            </div>

            <button
              id="quick-rest-90s-btn"
              type="button"
              onClick={() => onQuickStartRest(90)}
              className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#343946] bg-[#1a1c22] px-4 text-sm font-semibold text-zinc-100 transition-colors hover:border-amber-500/60 hover:text-amber-300 active:bg-zinc-800"
            >
              <svg
                className="h-4 w-4 text-amber-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2.5 2.5" />
                <path d="M9 2h6" />
              </svg>
              <span>Iniciar descanso rápido (90s)</span>
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#262932] bg-[#121317]">
            <div className="flex items-center justify-between border-b border-[#262932] px-4 py-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Cargas por porcentagem
              </h3>
              <span className="text-xs text-zinc-500">Múltiplos de 2 kg</span>
            </div>

            <ul className="divide-y divide-[#1f222a]">
              {percentageRows.map((row) => (
                <li
                  key={row.percentage}
                  className="flex items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex w-13 shrink-0 items-center justify-center rounded-lg bg-[#1c1f27] py-1 font-mono text-sm font-bold tabular-nums text-amber-400">
                      {row.percentage}%
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-200">
                        {row.zoneLabel}
                      </p>
                      <p className="font-mono text-xs tabular-nums text-zinc-500">
                        Exato: {formatKg(row.exactKg, 1)} kg
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 font-mono text-xl font-bold tabular-nums text-zinc-50">
                    {row.roundedKg} kg
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : (
        <section
          aria-label="Instruções iniciais"
          className="rounded-2xl border border-dashed border-[#2c303b] bg-[#101115] p-5 text-center"
        >
          <p className="text-sm font-semibold text-zinc-200">
            Pronto para sua série
          </p>
          <p className="mt-1 text-sm text-zinc-400">
            Informe o peso e as repetições acima para calcular o 1RM estimado e
            a tabela de cargas de 60% a 95%.
          </p>
        </section>
      )}
    </div>
  );
}
