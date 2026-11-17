export type WorkoutType =
  | 'PUSH'
  | 'PULL'
  | 'LEGS'
  | 'UPPER'
  | 'LOWER'
  | 'FULL_BODY'
  | 'CARDIO'
  | 'SPORTS'
  | 'REST';

export interface ExerciseSet {
  setNumber: number;
  weightKg: number;
  reps: number;
  rpe?: number;
}

export interface ExerciseEntry {
  id: string;
  exerciseName: string;
  sets: ExerciseSet[];
  notes?: string;
  estimatedOneRepMaxKg?: number;
}

export interface WorkoutLog {
  id: string;
  date: string; // YYYY-MM-DD
  type: WorkoutType;
  title: string;
  durationMinutes: number;
  exercises: ExerciseEntry[];
  notes?: string;
}

export interface StrengthPR {
  exerciseName: string;
  maxWeightKg: number;
  maxReps: number;
  estimatedOneRepMaxKg: number;
  achievedDate: string;
}
