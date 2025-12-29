export enum Gender {
  MALE = 'Male',
  FEMALE = 'Female',
}

export enum ActivityLevel {
  SEDENTARY = 'Sedentary (Little/no exercise)',
  LIGHT = 'Light (Exercise 1-3 days/week)',
  MODERATE = 'Moderate (Exercise 3-5 days/week)',
  ACTIVE = 'Active (Exercise 6-7 days/week)',
  VERY_ACTIVE = 'Very Active (Hard exercise & physical job)',
}

export enum Goal {
  CUT = 'Cut (Lose Weight)',
  MAINTAIN = 'Maintain',
  BULK = 'Bulk (Gain Muscle)',
}

export interface UserProfile {
  age: number;
  height: number; // cm
  weight: number; // kg
  gender: Gender;
  activityLevel: ActivityLevel;
  goal: Goal;
  completedOnboarding: boolean;
}

export interface FoodLog {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  timestamp: number;
}

export interface ExerciseLog {
  id: string;
  name: string;
  durationMinutes: number;
  caloriesBurned: number;
  type: 'Cardio' | 'Resistance' | 'HIIT' | 'Other';
  intensity: 'Low' | 'Medium' | 'High';
  timestamp: number;
}

export enum RiskLevel {
  LOW = 'Low',
  MODERATE = 'Moderate',
  HIGH = 'High',
}

export interface WeightProjectionPoint {
  dayOffset: number; // 0 (today), 1 (tomorrow), etc.
  weight: number;
}

export interface BehaviorScores {
  dietaryDiscipline: number; // 0-100: Adherence to calorie limit
  workoutExecution: number; // 0-100: Activity volume
  decisionQuality: number; // 0-100: Protein & Water prioritization
}

export interface DailyStats {
  date: string; // YYYY-MM-DD
  targetCalories: number;
  targetProtein: number;
  consumedCalories: number;
  consumedProtein: number;
  burnedCalories: number;
  targetWater: number; // ml
  consumedWater: number; // ml
  isSocialMode: boolean; // Cheat/Social Day Mode
  muscleLossRisk: RiskLevel; // Calculated Risk
  predictionDays: number | null; // Estimated days to goal
  predictionCurve: WeightProjectionPoint[] | null; // Future weight projection
  behaviorScores: BehaviorScores; // New: Behavioral scoring
}

export interface WeeklyDayData {
  date: string;
  dayName: string; // Mon, Tue...
  calories: number;
  protein: number;
  targetCalories: number;
  targetProtein: number;
  hasExercise: boolean;
}

export interface WeeklyStats {
  days: WeeklyDayData[];
  avgCalories: number;
  avgProtein: number;
  exerciseFrequency: number; // days with exercise / 7
  insight: string;
}

export interface CoachResponse {
  feedback: string;
  timestamp: number;
}