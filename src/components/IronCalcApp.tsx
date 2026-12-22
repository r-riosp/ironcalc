"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  PRESET_EXERCISES,
  formatTimerClock,
  type CalculationRecord,
  type PresetExercise,
} from "@/lib/epley";
import {
  isVibrationSupported,
  triggerLightTapVibration,
  triggerRestCompleteVibration,
} from "@/lib/haptics";
import {
  clearHistoryStorage,
  getServerHistorySnapshot,
  loadHistory,
  prependHistoryRecord,
  removeHistoryRecordById,
  saveHistory,
  subscribeHistory,
} from "@/lib/storage";
import { CalculatorPanel } from "./CalculatorPanel";
import { RestTimerPanel, type TimerStatus } from "./RestTimerPanel";
import { HistoryPanel } from "./HistoryPanel";

type AppTab = "calculator" | "timer" | "history";

const DEFAULT_REST_SECONDS = 90;

const noopSubscribe = () => () => {};
const getServerVibrationSnapshot = () => false;

function isPresetExercise(value: string): value is PresetExercise {
  return (PRESET_EXERCISES as readonly string[]).includes(value);
}

export function IronCalcApp() {
  const [activeTab, setActiveTab] = useState<AppTab>("calculator");

  // Estado sincronizado com localStorage (últimos 15 registros)
  const history = useSyncExternalStore(
    subscribeHistory,
    loadHistory,
    getServerHistorySnapshot,
  );

  // Detecção hydration-safe de navigator.vibrate
  const vibrationAvailable = useSyncExternalStore(
    noopSubscribe,
    isVibrationSupported,
    getServerVibrationSnapshot,
  );

  // Estado do formulário e resultado selecionado
  const [selectedPreset, setSelectedPreset] = useState<string>("Agachamento");
  const [customExercise, setCustomExercise] = useState<string>("");
  const [weightInput, setWeightInput] = useState<string>("100");
  const [repsInput, setRepsInput] = useState<string>("5");
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);

  // Estado persistente do cronômetro de descanso (continua ativo entre abas)
  const [presetSeconds, setPresetSeconds] = useState<number>(DEFAULT_REST_SECONDS);
  const [maxDurationSeconds, setMaxDurationSeconds] = useState<number>(
    DEFAULT_REST_SECONDS,
  );
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    DEFAULT_REST_SECONDS,
  );
  const [timerStatus, setTimerStatus] = useState<TimerStatus>("idle");
  const endTimeRef = useRef<number | null>(null);

  // Resultado exibido: registro explicitamente selecionado ou o mais recente salvo
  const activeResult: CalculationRecord | null =
    (selectedRecordId
      ? history.find((item) => item.id === selectedRecordId)
      : history[0]) ?? null;

  // Tick baseado em timestamp real para evitar atraso em background no celular
  useEffect(() => {
    if (timerStatus !== "running") {
      return;
    }

    const intervalId = window.setInterval(() => {
      if (endTimeRef.current === null) {
        return;
      }

      const msLeft = endTimeRef.current - Date.now();
      const secondsLeft = Math.max(0, Math.ceil(msLeft / 1000));

      if (secondsLeft <= 0) {
        endTimeRef.current = null;
        setRemainingSeconds(0);
        setTimerStatus("finished");
        triggerRestCompleteVibration();
      } else {
        setRemainingSeconds(secondsLeft);
      }
    }, 150);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [timerStatus]);

  function handleCalculated(record: CalculationRecord) {
    const nextHistory = prependHistoryRecord(history, record);
    saveHistory(nextHistory);
    setSelectedRecordId(record.id);
  }

  function handleSelectHistoryRecord(record: CalculationRecord) {
    triggerLightTapVibration();
    if (isPresetExercise(record.exercise)) {
      setSelectedPreset(record.exercise);
      setCustomExercise("");
    } else {
      setSelectedPreset("Outro");
      setCustomExercise(record.exercise);
    }
    setWeightInput(String(record.weightKg));
    setRepsInput(String(record.reps));
    setSelectedRecordId(record.id);
    setActiveTab("calculator");
  }

  function handleDeleteHistoryRecord(id: string) {
    triggerLightTapVibration();
    const nextHistory = removeHistoryRecordById(history, id);
    saveHistory(nextHistory);
    if (selectedRecordId === id) {
      setSelectedRecordId(null);
    }
  }

  function handleClearHistory() {
    triggerLightTapVibration();
    clearHistoryStorage();
    setSelectedRecordId(null);
  }

  function handleSelectPreset(seconds: number) {
    triggerLightTapVibration();
    endTimeRef.current = null;
    setPresetSeconds(seconds);
    setMaxDurationSeconds(seconds);
    setRemainingSeconds(seconds);
    setTimerStatus("idle");
  }

  function handleToggleStartPause() {
    triggerLightTapVibration();
    if (timerStatus === "running") {
      if (endTimeRef.current !== null) {
        const msLeft = endTimeRef.current - Date.now();
        setRemainingSeconds(Math.max(0, Math.ceil(msLeft / 1000)));
      }
      endTimeRef.current = null;
      setTimerStatus("paused");
      return;
    }

    const startSeconds =
      remainingSeconds > 0 ? remainingSeconds : presetSeconds;
    const nextMax = Math.max(maxDurationSeconds, startSeconds);
    setMaxDurationSeconds(nextMax);
    setRemainingSeconds(startSeconds);
    endTimeRef.current = Date.now() + startSeconds * 1000;
    setTimerStatus("running");
  }

  function handleResetTimer() {
    triggerLightTapVibration();
    endTimeRef.current = null;
    setMaxDurationSeconds(presetSeconds);
    setRemainingSeconds(presetSeconds);
    setTimerStatus("idle");
  }

  function handleAdjustTimerSeconds(deltaSeconds: number) {
    triggerLightTapVibration();

    if (timerStatus === "running" && endTimeRef.current !== null) {
      const nextEnd = endTimeRef.current + deltaSeconds * 1000;
      const msLeft = nextEnd - Date.now();
      const nextRemaining = Math.max(0, Math.ceil(msLeft / 1000));

      if (nextRemaining <= 0) {
        endTimeRef.current = null;
        setRemainingSeconds(0);
        setTimerStatus("finished");
        triggerRestCompleteVibration();
      } else {
        endTimeRef.current = nextEnd;
        setRemainingSeconds(nextRemaining);
        setMaxDurationSeconds((prev) => Math.max(prev, nextRemaining));
      }
      return;
    }

    const nextRemaining = Math.max(0, remainingSeconds + deltaSeconds);
    setRemainingSeconds(nextRemaining);
    setMaxDurationSeconds((prev) => Math.max(prev, nextRemaining, 1));
    if (timerStatus === "finished" && nextRemaining > 0) {
      setTimerStatus("paused");
    }
  }

  function handleQuickStartRest(seconds: number) {
    triggerLightTapVibration();
    setPresetSeconds(seconds);
    setMaxDurationSeconds(seconds);
    setRemainingSeconds(seconds);
    endTimeRef.current = Date.now() + seconds * 1000;
    setTimerStatus("running");
    setActiveTab("timer");
  }

  const showFloatingMiniTimer =
    activeTab !== "timer" &&
    (timerStatus === "running" || timerStatus === "paused");

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-[#09090b] text-[#f4f4f5]">
      {/* Alerta visual global de alto contraste ao finalizar descanso */}
      {timerStatus === "finished" && (
        <div
          id="global-rest-alert-banner"
          role="alert"
          aria-live="assertive"
          className="animate-iron-alert sticky top-0 z-40 border-b-2 px-4 py-3.5 shadow-lg"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-black uppercase tracking-wide">
                Descanso concluído!
              </p>
              <p className="text-xs font-semibold opacity-90">
                00:00 — Pronto para a próxima série.
              </p>
            </div>
            <button
              id="global-dismiss-alert-btn"
              type="button"
              onClick={handleResetTimer}
              className="min-h-11 shrink-0 rounded-xl bg-zinc-950 px-4 text-sm font-bold text-zinc-50 active:scale-[0.98]"
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* Cabeçalho minimalista */}
      <header className="flex items-center justify-between border-b border-[#1c1f26] px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-zinc-950"
            aria-hidden="true"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6.5 6.5v11" />
              <path d="M17.5 6.5v11" />
              <path d="M3 9v6" />
              <path d="M21 9v6" />
              <path d="M6.5 12h11" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-zinc-50 leading-tight">
              IronCalc
            </h1>
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
              1RM Epley · Descanso
            </p>
          </div>
        </div>

        {/* Status compacto do cronômetro no cabeçalho */}
        <button
          id="header-timer-shortcut-btn"
          type="button"
          onClick={() => setActiveTab("timer")}
          aria-label={`Abrir cronômetro de descanso (${formatTimerClock(remainingSeconds)})`}
          className={`flex min-h-10 items-center gap-2 rounded-xl border px-3 font-mono text-sm font-bold tabular-nums transition-colors ${
            timerStatus === "finished"
              ? "border-red-400 bg-red-600 text-white"
              : timerStatus === "running"
                ? "border-amber-500/60 bg-amber-500/15 text-amber-300"
                : "border-[#272a33] bg-[#14161b] text-zinc-300"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              timerStatus === "running"
                ? "bg-amber-400"
                : timerStatus === "finished"
                  ? "bg-white"
                  : "bg-zinc-600"
            }`}
            aria-hidden="true"
          />
          <span>{formatTimerClock(remainingSeconds)}</span>
        </button>
      </header>

      {/* Conteúdo principal com espaçamento seguro acima da barra inferior */}
      <main
        className={`flex-1 px-4 pt-5 ${
          showFloatingMiniTimer ? "pb-40" : "pb-24"
        }`}
      >
        {activeTab === "calculator" && (
          <CalculatorPanel
            activeResult={activeResult}
            selectedPreset={selectedPreset}
            customExercise={customExercise}
            weightInput={weightInput}
            repsInput={repsInput}
            onSelectPreset={setSelectedPreset}
            onChangeCustomExercise={setCustomExercise}
            onChangeWeight={setWeightInput}
            onChangeReps={setRepsInput}
            onCalculated={handleCalculated}
            onQuickStartRest={handleQuickStartRest}
          />
        )}

        {activeTab === "timer" && (
          <RestTimerPanel
            presetSeconds={presetSeconds}
            maxDurationSeconds={maxDurationSeconds}
            remainingSeconds={remainingSeconds}
            status={timerStatus}
            vibrationAvailable={vibrationAvailable}
            onSelectPreset={handleSelectPreset}
            onToggleStartPause={handleToggleStartPause}
            onReset={handleResetTimer}
            onAdjustSeconds={handleAdjustTimerSeconds}
            onDismissAlert={handleResetTimer}
          />
        )}

        {activeTab === "history" && (
          <HistoryPanel
            records={history}
            activeResultId={activeResult?.id ?? null}
            onSelectRecord={handleSelectHistoryRecord}
            onDeleteRecord={handleDeleteHistoryRecord}
            onClearAll={handleClearHistory}
            onGoToCalculator={() => setActiveTab("calculator")}
          />
        )}
      </main>

      {/* Barra flutuante do cronômetro quando ativo fora da aba Descanso */}
      {showFloatingMiniTimer && (
        <div className="fixed inset-x-0 bottom-[74px] z-30 mx-auto w-full max-w-[430px] px-4">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-[#15171e]/95 px-4 py-2.5 shadow-xl backdrop-blur">
            <button
              type="button"
              onClick={() => setActiveTab("timer")}
              className="flex items-center gap-3 text-left"
            >
              <span className="font-mono text-2xl font-extrabold tabular-nums text-amber-400">
                {formatTimerClock(remainingSeconds)}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                {timerStatus === "running" ? "Descansando" : "Pausado"}
              </span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleStartPause}
                className="min-h-10 rounded-xl bg-amber-500 px-3.5 text-xs font-bold text-zinc-950"
              >
                {timerStatus === "running" ? "Pausar" : "Retomar"}
              </button>
              <button
                type="button"
                onClick={handleResetTimer}
                className="min-h-10 rounded-xl border border-[#323642] bg-[#1f222b] px-3 text-xs font-semibold text-zinc-200"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navegação inferior otimizada para uso com uma mão (zona do polegar) */}
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[430px] border-t border-[#22252e] bg-[#0c0d10]/95 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur"
      >
        <div className="grid grid-cols-3 gap-1.5">
          <button
            id="nav-tab-calculator"
            type="button"
            onClick={() => setActiveTab("calculator")}
            aria-current={activeTab === "calculator" ? "page" : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs font-bold transition-colors ${
              activeTab === "calculator"
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-400 hover:bg-[#16181f] hover:text-zinc-100"
            }`}
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="4" y="2" width="16" height="20" rx="2" />
              <line x1="8" y1="6" x2="16" y2="6" />
              <line x1="8" y1="11" x2="10" y2="11" />
              <line x1="14" y1="11" x2="16" y2="11" />
              <line x1="8" y1="15" x2="10" y2="15" />
              <line x1="14" y1="15" x2="16" y2="15" />
            </svg>
            <span>Calculadora</span>
          </button>

          <button
            id="nav-tab-timer"
            type="button"
            onClick={() => setActiveTab("timer")}
            aria-current={activeTab === "timer" ? "page" : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs font-bold transition-colors ${
              activeTab === "timer"
                ? "bg-amber-500 text-zinc-950"
                : timerStatus === "finished"
                  ? "bg-red-600 text-white"
                  : "text-zinc-400 hover:bg-[#16181f] hover:text-zinc-100"
            }`}
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="13" r="8" />
              <path d="M12 9v4l2.5 2.5" />
              <path d="M9 2h6" />
            </svg>
            <span>Descanso</span>
          </button>

          <button
            id="nav-tab-history"
            type="button"
            onClick={() => setActiveTab("history")}
            aria-current={activeTab === "history" ? "page" : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs font-bold transition-colors ${
              activeTab === "history"
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-400 hover:bg-[#16181f] hover:text-zinc-100"
            }`}
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
              <path d="M12 7v5l3 2" />
            </svg>
            <span>
              Histórico{history.length > 0 ? ` (${history.length})` : ""}
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
