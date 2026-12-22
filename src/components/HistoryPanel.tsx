"use client";

import { useState } from "react";
import {
  formatKg,
  formatRecordDate,
  type CalculationRecord,
} from "@/lib/epley";
import { MAX_HISTORY_RECORDS } from "@/lib/storage";

interface HistoryPanelProps {
  records: CalculationRecord[];
  activeResultId: string | null;
  onSelectRecord: (record: CalculationRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
  onGoToCalculator: () => void;
}

export function HistoryPanel({
  records,
  activeResultId,
  onSelectRecord,
  onDeleteRecord,
  onClearAll,
  onGoToCalculator,
}: HistoryPanelProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);

  function handleConfirmClear() {
    onClearAll();
    setConfirmingClear(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#262932] bg-[#121317] px-4 py-3.5">
        <div>
          <h2 className="text-sm font-bold text-zinc-100">
            Histórico local
          </h2>
          <p className="font-mono text-xs tabular-nums text-zinc-400">
            {records.length}/{MAX_HISTORY_RECORDS} registros salvos
          </p>
        </div>

        {records.length > 0 && !confirmingClear && (
          <button
            id="clear-history-btn"
            type="button"
            onClick={() => setConfirmingClear(true)}
            className="min-h-11 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/20 active:scale-[0.98]"
          >
            Limpar tudo
          </button>
        )}
      </div>

      {confirmingClear && records.length > 0 && (
        <div
          role="alertdialog"
          aria-label="Confirmar limpeza do histórico"
          className="rounded-2xl border border-red-500/50 bg-red-950/40 p-4 space-y-3"
        >
          <p className="text-sm font-semibold text-red-200">
            {records.length === 1
              ? "Apagar o registro salvo neste dispositivo?"
              : `Apagar todos os ${records.length} registros salvos neste dispositivo?`}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              id="cancel-clear-history-btn"
              type="button"
              onClick={() => setConfirmingClear(false)}
              className="min-h-12 rounded-xl border border-[#343946] bg-[#1a1c22] text-sm font-semibold text-zinc-200"
            >
              Cancelar
            </button>
            <button
              id="confirm-clear-history-btn"
              type="button"
              onClick={handleConfirmClear}
              className="min-h-12 rounded-xl bg-red-600 text-sm font-bold text-white hover:bg-red-500"
            >
              Apagar histórico
            </button>
          </div>
        </div>
      )}

      {records.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#2c303b] bg-[#101115] px-5 py-10 text-center space-y-4">
          <div className="space-y-1">
            <p className="text-base font-semibold text-zinc-200">
              Nenhum cálculo salvo ainda
            </p>
            <p className="text-sm text-zinc-400">
              Os últimos {MAX_HISTORY_RECORDS} cálculos de 1RM ficam salvos
              automaticamente neste aparelho.
            </p>
          </div>
          <button
            id="empty-history-goto-calc-btn"
            type="button"
            onClick={onGoToCalculator}
            className="min-h-13 w-full rounded-xl bg-amber-500 px-4 text-base font-bold text-zinc-950 hover:bg-amber-400"
          >
            Calcular primeiro 1RM
          </button>
        </div>
      ) : (
        <ul className="space-y-2.5" aria-label="Últimos registros calculados">
          {records.map((record) => {
            const isSelected = activeResultId === record.id;
            return (
              <li
                key={record.id}
                className={`flex items-stretch overflow-hidden rounded-2xl border transition-colors ${
                  isSelected
                    ? "border-amber-500/60 bg-[#171920]"
                    : "border-[#262932] bg-[#121317]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectRecord(record)}
                  className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3.5 text-left active:bg-[#1c1f28]"
                  aria-label={`Carregar ${record.exercise}, ${formatKg(record.weightKg)} kg por ${record.reps} repetições, 1RM estimado ${formatKg(record.estimated1RM, 1)} kg`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-zinc-100">
                      {record.exercise}
                    </p>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-zinc-400">
                      {formatKg(record.weightKg)} kg × {record.reps} reps
                      {record.createdAt
                        ? ` · ${formatRecordDate(record.createdAt)}`
                        : ""}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-mono text-xl font-extrabold tabular-nums text-amber-400">
                      {formatKg(record.estimated1RM, 1)}
                    </p>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      kg 1RM
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteRecord(record.id)}
                  aria-label={`Apagar registro de ${record.exercise}`}
                  title="Apagar registro"
                  className="flex w-13 shrink-0 items-center justify-center border-l border-[#232630] bg-[#15171d] text-zinc-400 transition-colors hover:bg-red-500/15 hover:text-red-300 active:bg-red-500/25"
                >
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 6h18" />
                    <path d="M8 6V4h8v2" />
                    <path d="M19 6l-1 14H6L5 6" />
                    <path d="M10 11v6" />
                    <path d="M14 11v6" />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
