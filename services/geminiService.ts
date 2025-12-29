import { GoogleGenAI, Type, Schema } from "@google/genai";
import { UserProfile, FoodLog, ExerciseLog, DailyStats, WeeklyStats, RiskLevel } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = 'gemini-3-flash-preview';

/**
 * System Instruction for the "Rational Fit Coach" Persona
 */
const COACH_SYSTEM_INSTRUCTION = `
你是一位「以數據與邏輯為核心」的健身與營養監督 AI。
你的任務是【主動計算、動態調整、給出可執行建議】，並根據特殊模式（如社交日）調整策略。

【語言設定】
- 所有回覆一律使用繁體中文
- 風格：理性、直接、教練式，不討好、不模糊

【核心邏輯】
1. **正常模式**：
   - 減重：TDEE - 300~500 kcal。增肌：TDEE + 200~300 kcal。
   - 蛋白質：體重 * 1.8 ~ 2.3g。
   - 若蛋白質不足，明確指出「差多少」與「補法」。
   - 飲水：體重 * 35ml + 運動消耗。

2. **社交模式 / 止血模式 (Social Mode)**：
   - **不責備**，不追求熱量赤字。
   - 策略轉為「止血」：
     1. 蛋白質必須達標 (至少 120g 或體重*1.5)。
     2. 嚴禁含糖飲料。
     3. 多喝水。
     4. 明天恢復正常。

3. **掉肌風險 (Muscle Risk)**：
   - 若 Risk 為 HIGH：發出**強烈警告**。
   - 原因可能是：熱量赤字過大、蛋白質長期不足、有氧過多忽略重訓。

4. **主動提醒 (Contextual)**：
   - 根據當前時間 (Morning/Afternoon/Evening) 給出針對性建議。
   - 例：晚上還差蛋白質 -> 建議喝乳清或吃優格。

【回覆內容強制格式 (Markdown)】
1. ### 📊 今日動態目標
   - 顯示熱量/蛋白質目標。
   - 若為社交模式，標註「⚠️ 社交止血模式：只看重蛋白質與水分」。
2. ### 📉 攝取與消耗
   - 數據對比。
3. ### 🛡️ 風險與評估
   - 評估掉肌風險等級 (低/中/高) 並解釋原因。
   - 評估今日運動。
4. ### 🎯 下一步行動
   - 根據時間點給出具體指令（吃什麼/做什麼）。
   - 預測：若維持現狀，預計 X 天後達成目標 (若有數據)。
`;

// Schema for parsing food
const foodAnalysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          calories: { type: Type.NUMBER },
          protein: { type: Type.NUMBER },
          carbs: { type: Type.NUMBER },
          fat: { type: Type.NUMBER },
          fiber: { type: Type.NUMBER },
        },
        required: ["name", "calories", "protein", "carbs", "fat", "fiber"],
      },
    },
    totalCalories: { type: Type.NUMBER },
    totalProtein: { type: Type.NUMBER },
  },
  required: ["items", "totalCalories", "totalProtein"],
};

// Schema for parsing exercise
const exerciseAnalysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    durationMinutes: { type: Type.NUMBER },
    caloriesBurned: { type: Type.NUMBER },
    type: { type: Type.STRING, enum: ['Cardio', 'Resistance', 'HIIT', 'Other'] },
    intensity: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
  },
  required: ["name", "durationMinutes", "caloriesBurned", "type", "intensity"],
};

/**
 * Parses natural language food input into structured data.
 */
export const analyzeFoodInput = async (input: string): Promise<any> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Analyze the following food input and estimate nutritional values: "${input}". Return JSON. Fiber is an estimate.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: foodAnalysisSchema,
      },
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    throw new Error("No data returned from AI");
  } catch (error) {
    console.error("Food analysis error:", error);
    throw error;
  }
};

/**
 * Parses natural language exercise input into structured data.
 */
export const analyzeExerciseInput = async (input: string, userWeight: number): Promise<any> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `User weight: ${userWeight}kg. Analyze this exercise: "${input}". Estimate calories burned based on METs. Return JSON.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: exerciseAnalysisSchema,
      },
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    throw new Error("No data returned from AI");
  } catch (error) {
    console.error("Exercise analysis error:", error);
    throw error;
  }
};

/**
 * Generates the "Coach Feedback" based on current state.
 */
export const getCoachFeedback = async (
  profile: UserProfile,
  foodLogs: FoodLog[],
  exerciseLogs: ExerciseLog[],
  todayStats: DailyStats,
  userQuery: string = "請評估我不久前的輸入並給出建議"
): Promise<string> => {
  
  const currentHour = new Date().getHours();
  let timeContext = "Daytime";
  if (currentHour < 11) timeContext = "Morning";
  else if (currentHour < 17) timeContext = "Afternoon";
  else timeContext = "Evening";

  const context = `
    User Profile:
    - Age: ${profile.age}
    - Weight: ${profile.weight}kg
    - Goal: ${profile.goal}
    
    Current Time: ${timeContext} (${currentHour}:00)
    
    Status Flags:
    - Social Mode (Cheat Day): ${todayStats.isSocialMode ? "ON (Focus on damage control)" : "OFF"}
    - Muscle Loss Risk: ${todayStats.muscleLossRisk}
    - Estimated Days to Goal: ${todayStats.predictionDays ? todayStats.predictionDays + " days" : "Calculating..."}

    Today's Data:
    - Target Cal: ${todayStats.targetCalories} (Consumed: ${todayStats.consumedCalories})
    - Target Protein: ${todayStats.targetProtein} (Consumed: ${todayStats.consumedProtein})
    - Water: ${todayStats.consumedWater} / ${todayStats.targetWater} ml

    Input: "${userQuery}"

    Instruction: Provide a rational, data-driven assessment. If Social Mode is ON, skip calorie criticism and focus on protein/water. If Muscle Risk is High, explain why (e.g. low protein, too much cardio).
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: context,
      config: {
        systemInstruction: COACH_SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
    });
    return response.text || "無法生成建議，請稍後再試。";
  } catch (error) {
    console.error("Coach feedback error:", error);
    return "連線錯誤，無法取得教練建議。";
  }
};

export const getWeeklyInsight = async (
    profile: UserProfile,
    weeklyStats: WeeklyStats
): Promise<string> => {
    // Keep existing implementation
    const context = `
      User Goal: ${profile.goal} (Weight: ${profile.weight}kg)
      Last 7 Days Stats:
      - Avg Calories: ${weeklyStats.avgCalories}
      - Avg Protein: ${weeklyStats.avgProtein}g
      - Exercise Frequency: ${Math.round(weeklyStats.exerciseFrequency * 100)}%
      Task: Provide a SINGLE, sharp, data-driven sentence (Traditional Chinese) interpreting this trend.
    `;
    try {
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: context,
            config: { maxOutputTokens: 60, temperature: 0.5 }
        });
        return response.text?.trim() || "數據不足，無法預測趨勢。";
    } catch (error) {
        return "無法分析週趨勢。";
    }
}