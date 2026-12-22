export const PRESET_EXERCISES = ["Agachamento", "Supino", "Terra"] as const;

export type PresetExercise = (typeof PRESET_EXERCISES)[number];

export const TRAINING_PERCENTAGES = [60, 70, 75, 80, 85, 90, 95] as const;

export type TrainingPercentage = (typeof TRAINING_PERCENTAGES)[number];

export interface PercentageRow {
  percentage: TrainingPercentage;
  exactKg: number;
  roundedKg: number;
  zoneLabel: string;
}

export interface CalculationRecord {
  id: string;
  exercise: string;
  weightKg: number;
  reps: number;
  estimated1RM: number;
  createdAt: string;
}

export interface CalculationInputRaw {
  exercise: string;
  weight: string;
  reps: string;
}

export interface CalculationInputErrors {
  exercise?: string;
  weight?: string;
  reps?: string;
}

export type ValidationResult =
  | {
      valid: true;
      data: {
        exercise: string;
        weightKg: number;
        reps: number;
      };
    }
  | {
      valid: false;
      errors: CalculationInputErrors;
    };

const PERCENTAGE_ZONE_LABELS: Record<TrainingPercentage, string> = {
  60: "Aquecimento / técnica",
  70: "Volume / resistência",
  75: "Hipertrofia (8–10 reps)",
  80: "Força / hipertrofia (6–8)",
  85: "Força (4–5 reps)",
  90: "Força alta (2–3 reps)",
  95: "Pico / single pesada",
};

/**
 * Fórmula de Epley: 1RM = peso * (1 + reps / 30)
 */
export function calculateEpley1RM(weightKg: number, reps: number): number {
  return weightKg * (1 + reps / 30);
}

/**
 * Arredonda qualquer carga em kg para o múltiplo de 2 kg mais próximo.
 */
export function roundToMultipleOf2Kg(weightKg: number): number {
  return Math.round(weightKg / 2) * 2;
}

/**
 * Gera a tabela de porcentagens úteis (60% a 95%) com cargas arredondadas para múltiplos de 2 kg.
 */
export function buildPercentageTable(estimated1RM: number): PercentageRow[] {
  return TRAINING_PERCENTAGES.map((percentage) => {
    const exactKg = estimated1RM * (percentage / 100);
    return {
      percentage,
      exactKg,
      roundedKg: roundToMultipleOf2Kg(exactKg),
      zoneLabel: PERCENTAGE_ZONE_LABELS[percentage],
    };
  });
}

/**
 * Converte texto numérico aceitando vírgula ou ponto como separador decimal.
 * Retorna NaN se contiver caracteres inválidos.
 */
export function parseLocaleNumber(raw: string): number {
  const normalized = raw.trim().replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
    return Number.NaN;
  }
  return Number(normalized);
}

/**
 * Valida exercício, peso e repetições, bloqueando vazios, zero, negativos e formatos inválidos.
 */
export function validateCalculationInput(
  input: CalculationInputRaw,
): ValidationResult {
  const errors: CalculationInputErrors = {};

  const trimmedExercise = input.exercise.trim();
  if (!trimmedExercise) {
    errors.exercise = "Informe o nome do exercício.";
  } else if (trimmedExercise.length > 48) {
    errors.exercise = "Use no máximo 48 caracteres para o exercício.";
  }

  const trimmedWeight = input.weight.trim();
  let parsedWeight = Number.NaN;
  if (!trimmedWeight) {
    errors.weight = "Informe o peso levantado.";
  } else {
    parsedWeight = parseLocaleNumber(trimmedWeight);
    if (!Number.isFinite(parsedWeight)) {
      errors.weight = "Digite um peso numérico válido.";
    } else if (parsedWeight <= 0) {
      errors.weight = "O peso deve ser maior que zero.";
    } else if (parsedWeight > 1000) {
      errors.weight = "Informe um peso de até 1000 kg.";
    }
  }

  const trimmedReps = input.reps.trim();
  let parsedReps = Number.NaN;
  if (!trimmedReps) {
    errors.reps = "Informe o número de repetições.";
  } else {
    parsedReps = parseLocaleNumber(trimmedReps);
    if (!Number.isFinite(parsedReps)) {
      errors.reps = "Digite um número válido de repetições.";
    } else if (parsedReps <= 0) {
      errors.reps = "As repetições devem ser maiores que zero.";
    } else if (!Number.isInteger(parsedReps)) {
      errors.reps = "Use um número inteiro de repetições.";
    } else if (parsedReps > 100) {
      errors.reps = "Informe até 100 repetições.";
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      exercise: trimmedExercise,
      weightKg: parsedWeight,
      reps: parsedReps,
    },
  };
}

export function formatKg(value: number, maxFractionDigits = 1): string {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

export function formatRecordDate(isoDate: string): string {
  try {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) {
      return "";
    }
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return "";
  }
}

export function formatTimerClock(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
