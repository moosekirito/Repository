import React, { useState, useEffect, useCallback } from 'react';
import { UserProfile, FoodLog, ExerciseLog, DailyStats, ActivityLevel, Gender, Goal, WeeklyStats, WeeklyDayData, RiskLevel, WeightProjectionPoint, BehaviorScores } from './types';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import WeeklyTrends from './components/WeeklyTrends';
import Logger from './components/Logger';
import CoachPanel from './components/CoachPanel';
import { analyzeFoodInput, analyzeExerciseInput, getCoachFeedback, getWeeklyInsight } from './services/geminiService';

// Constants for TDEE Calculation
const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  [ActivityLevel.SEDENTARY]: 1.2,
  [ActivityLevel.LIGHT]: 1.375,
  [ActivityLevel.MODERATE]: 1.55,
  [ActivityLevel.ACTIVE]: 1.725,
  [ActivityLevel.VERY_ACTIVE]: 1.9,
};

const App: React.FC = () => {
  // --- State with Persistence ---
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('rationalfit_profile');
    return saved ? JSON.parse(saved) : null;
  });

  const [foodLogs, setFoodLogs] = useState<FoodLog[]>(() => {
    const saved = localStorage.getItem('rationalfit_foodLogs');
    return saved ? JSON.parse(saved) : [];
  });

  const [exerciseLogs, setExerciseLogs] = useState<ExerciseLog[]>(() => {
    const saved = localStorage.getItem('rationalfit_exerciseLogs');
    return saved ? JSON.parse(saved) : [];
  });

  const [waterIntake, setWaterIntake] = useState<number>(() => {
    const savedDate = localStorage.getItem('rationalfit_water_date');
    const today = new Date().toISOString().split('T')[0];
    if (savedDate === today) {
        return Number(localStorage.getItem('rationalfit_water_amount') || 0);
    }
    return 0;
  });

  const [isSocialMode, setIsSocialMode] = useState<boolean>(() => {
    const savedDate = localStorage.getItem('rationalfit_social_date');
    const today = new Date().toISOString().split('T')[0];
    if (savedDate === today) {
        return localStorage.getItem('rationalfit_social_mode') === 'true';
    }
    return false;
  });

  const [coachFeedback, setCoachFeedback] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats | null>(null);
  const [loadingWeekly, setLoadingWeekly] = useState(false);

  // --- Persistence Effects ---
  useEffect(() => {
      localStorage.setItem('rationalfit_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
      localStorage.setItem('rationalfit_foodLogs', JSON.stringify(foodLogs));
  }, [foodLogs]);

  useEffect(() => {
      localStorage.setItem('rationalfit_exerciseLogs', JSON.stringify(exerciseLogs));
  }, [exerciseLogs]);

  useEffect(() => {
      const today = new Date().toISOString().split('T')[0];
      localStorage.setItem('rationalfit_water_date', today);
      localStorage.setItem('rationalfit_water_amount', String(waterIntake));
  }, [waterIntake]);

  useEffect(() => {
      const today = new Date().toISOString().split('T')[0];
      localStorage.setItem('rationalfit_social_date', today);
      localStorage.setItem('rationalfit_social_mode', String(isSocialMode));
  }, [isSocialMode]);


  // --- Calculations ---
  
  const calculateTargets = useCallback((user: UserProfile) => {
    // Mifflin-St Jeor Equation
    let bmr = (10 * user.weight) + (6.25 * user.height) - (5 * user.age);
    if (user.gender === Gender.MALE) {
      bmr += 5;
    } else {
      bmr -= 161;
    }

    const tdee = bmr * ACTIVITY_MULTIPLIERS[user.activityLevel];
    
    let dailyCalories = tdee;
    if (user.goal === Goal.CUT) dailyCalories -= 400; // Deficit
    if (user.goal === Goal.BULK) dailyCalories += 300; // Surplus

    // Protein: 2g per kg
    const dailyProtein = user.weight * 2.0;

    // Water: 35ml per kg
    const dailyWater = user.weight * 35;

    return { tdee, dailyCalories, dailyProtein, dailyWater };
  }, []);

  // --- Advanced Analysis Logic (Risk, Prediction, Scores) ---
  const calculateAdvancedMetrics = useCallback(() => {
    if (!profile) return { risk: RiskLevel.LOW, predictionDays: null, predictionCurve: null };

    // 1. Muscle Loss Risk Calculation
    const today = new Date().toISOString().split('T')[0];
    let lowProteinDays = 0;
    let severeDeficitDays = 0;
    
    for (let i = 0; i < 3; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        
        const dayFood = foodLogs.filter(l => new Date(l.timestamp).toISOString().split('T')[0] === dateStr);
        const dayPro = dayFood.reduce((acc, l) => acc + l.protein, 0);
        const dayCal = dayFood.reduce((acc, l) => acc + l.calories, 0);
        
        if (dayCal === 0) continue;

        const { dailyCalories, dailyProtein, tdee } = calculateTargets(profile);
        
        if (dayPro < dailyProtein * 0.75) lowProteinDays++;
        if (dayCal < tdee * 0.7) severeDeficitDays++; // Too little food
    }

    let risk = RiskLevel.LOW;
    if (lowProteinDays >= 2 || (lowProteinDays >= 1 && severeDeficitDays >= 1)) {
        risk = RiskLevel.MODERATE;
    }
    if (lowProteinDays >= 2 && severeDeficitDays >= 2) {
        risk = RiskLevel.HIGH;
    }

    // 2. Weight Prediction
    let totalDeficit = 0;
    let validDays = 0;
    
    for (let i = 0; i < 7; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        
        const dayFood = foodLogs.filter(l => new Date(l.timestamp).toISOString().split('T')[0] === dateStr);
        const dayEx = exerciseLogs.filter(l => new Date(l.timestamp).toISOString().split('T')[0] === dateStr);
        
        const consumed = dayFood.reduce((acc, l) => acc + l.calories, 0);
        const burned = dayEx.reduce((acc, l) => acc + l.caloriesBurned, 0);
        
        if (consumed > 0) {
            const { tdee } = calculateTargets(profile);
            const dailyDeficit = (tdee + burned) - consumed;
            totalDeficit += dailyDeficit;
            validDays++;
        }
    }

    let predictionDays = null;
    let predictionCurve: WeightProjectionPoint[] | null = null;

    if (validDays >= 3) {
        const avgDailyDeficit = totalDeficit / validDays;
        
        if (avgDailyDeficit > 0 && profile.goal === Goal.CUT) {
             const kgPerDay = avgDailyDeficit / 7700;
             const targetLoss = 5; 
             predictionDays = Math.round(targetLoss / kgPerDay);
             if (predictionDays < 0 || predictionDays > 999) predictionDays = null;

             if (kgPerDay > 0) {
                 predictionCurve = [];
                 let currentWeight = profile.weight;
                 for (let i = 0; i <= 14; i++) {
                     predictionCurve.push({
                         dayOffset: i,
                         weight: parseFloat((currentWeight - (kgPerDay * i)).toFixed(2))
                     });
                 }
             }
        }
        else if (avgDailyDeficit < 0 && profile.goal === Goal.BULK) {
             const surplus = Math.abs(avgDailyDeficit);
             const kgGainPerDay = surplus / 7700;
             predictionCurve = [];
             let currentWeight = profile.weight;
             for (let i = 0; i <= 14; i++) {
                 predictionCurve.push({
                     dayOffset: i,
                     weight: parseFloat((currentWeight + (kgGainPerDay * i)).toFixed(2))
                 });
             }
        }
    }

    return { risk, predictionDays, predictionCurve };
  }, [profile, foodLogs, exerciseLogs, calculateTargets]);

  // --- Behavior Score Calculation ---
  const calculateBehaviorScores = useCallback((
      currentConsumedCal: number, 
      currentTargetCal: number,
      currentConsumedPro: number,
      currentTargetPro: number,
      currentBurned: number,
      currentWater: number,
      targetWater: number
  ): BehaviorScores => {
      
      // 1. Dietary Discipline (0-100)
      // Logic: Starts at 100. Penalized for exceeding calorie target.
      // In Social Mode: penalized only if Protein is low.
      let dietScore = 100;
      if (isSocialMode) {
          // In social mode, discipline is about hitting protein min (120g hardcoded or target)
          // If < 50% target protein, score drops.
          const proRatio = currentConsumedPro / Math.max(1, currentTargetPro);
          dietScore = Math.min(100, proRatio * 100); 
      } else {
          // Normal mode: Penalty for overeating
          if (currentConsumedCal > currentTargetCal) {
              const excessRatio = (currentConsumedCal - currentTargetCal) / currentTargetCal;
              // 10% excess = -20 points.
              dietScore = Math.max(0, 100 - (excessRatio * 200));
          } else {
              // Bonus: If very low calories (starvation), also reduce score slightly to discourage starving?
              // No, let's keep "Discipline" as "Adherence to Limit" for simplicity.
              dietScore = 100;
          }
      }

      // 2. Workout Execution (0-100)
      // Logic: Based on burned calories. Target 300kcal active burn for 100 points.
      const workoutScore = Math.min(100, Math.round((currentBurned / 300) * 100));

      // 3. Decision Quality (0-100)
      // Logic: Weighted average of Water % and Protein %
      const waterScore = Math.min(100, (currentWater / Math.max(1, targetWater)) * 100);
      const proteinScore = Math.min(100, (currentConsumedPro / Math.max(1, currentTargetPro)) * 100);
      
      // Decision is 40% Water, 60% Protein choice
      const decisionScore = Math.round((waterScore * 0.4) + (proteinScore * 0.6));

      return {
          dietaryDiscipline: Math.round(dietScore),
          workoutExecution: Math.round(workoutScore),
          decisionQuality: decisionScore
      };

  }, [isSocialMode]);


  // Compute Daily Stats
  const today = new Date().toISOString().split('T')[0];
  const [dailyStats, setDailyStats] = useState<DailyStats>({
    date: today,
    targetCalories: 0,
    targetProtein: 0,
    consumedCalories: 0,
    consumedProtein: 0,
    burnedCalories: 0,
    targetWater: 0,
    consumedWater: 0,
    isSocialMode: false,
    muscleLossRisk: RiskLevel.LOW,
    predictionDays: null,
    predictionCurve: null,
    behaviorScores: { dietaryDiscipline: 100, workoutExecution: 0, decisionQuality: 0 }
  });

  // Update stats effect
  useEffect(() => {
    if (profile) {
      const { dailyCalories, dailyProtein, dailyWater } = calculateTargets(profile);
      
      const todaysFood = foodLogs.filter(log => {
          return new Date(log.timestamp).toISOString().split('T')[0] === today;
      });
      const todaysExercise = exerciseLogs.filter(log => {
          return new Date(log.timestamp).toISOString().split('T')[0] === today;
      });

      const totalFoodCal = todaysFood.reduce((acc, log) => acc + log.calories, 0);
      const totalFoodPro = todaysFood.reduce((acc, log) => acc + log.protein, 0);
      const totalBurn = todaysExercise.reduce((acc, log) => acc + log.caloriesBurned, 0);

      const adjustedTargetCal = dailyCalories + totalBurn;
      
      const { risk, predictionDays, predictionCurve } = calculateAdvancedMetrics();
      
      const scores = calculateBehaviorScores(
          totalFoodCal, 
          adjustedTargetCal, 
          totalFoodPro, 
          dailyProtein, 
          totalBurn, 
          waterIntake, 
          dailyWater
      );

      setDailyStats({
        date: today,
        targetCalories: adjustedTargetCal,
        targetProtein: dailyProtein,
        consumedCalories: totalFoodCal,
        consumedProtein: totalFoodPro,
        burnedCalories: totalBurn,
        targetWater: dailyWater,
        consumedWater: waterIntake,
        isSocialMode: isSocialMode,
        muscleLossRisk: risk,
        predictionDays: predictionDays,
        predictionCurve: predictionCurve,
        behaviorScores: scores,
      });
    }
  }, [profile, foodLogs, exerciseLogs, waterIntake, isSocialMode, calculateTargets, today, calculateAdvancedMetrics, calculateBehaviorScores]);

  // Compute Weekly Stats
  useEffect(() => {
    if (profile && !loadingWeekly) {
        computeWeeklyData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, foodLogs.length, exerciseLogs.length]); 

  const computeWeeklyData = async () => {
    if (!profile) return;
    setLoadingWeekly(true);

    const days: WeeklyDayData[] = [];
    const { dailyCalories, dailyProtein } = calculateTargets(profile);
    
    let totalCal = 0;
    let totalPro = 0;
    let daysWithExercise = 0;

    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });

        const dayFood = foodLogs.filter(l => new Date(l.timestamp).toISOString().split('T')[0] === dateStr);
        const dayExercise = exerciseLogs.filter(l => new Date(l.timestamp).toISOString().split('T')[0] === dateStr);

        const dCal = dayFood.reduce((acc, l) => acc + l.calories, 0);
        const dPro = dayFood.reduce((acc, l) => acc + l.protein, 0);
        const dBurn = dayExercise.reduce((acc, l) => acc + l.caloriesBurned, 0);
        
        if (dCal > 0) {
            totalCal += dCal;
            totalPro += dPro;
        }
        if (dayExercise.length > 0) daysWithExercise++;

        days.push({
            date: dateStr,
            dayName,
            calories: dCal,
            protein: dPro,
            targetCalories: dailyCalories + dBurn,
            targetProtein: dailyProtein,
            hasExercise: dayExercise.length > 0
        });
    }

    const avgCalories = totalCal / 7;
    const avgProtein = totalPro / 7;
    const exerciseFrequency = daysWithExercise / 7;

    const stats: WeeklyStats = {
        days,
        avgCalories,
        avgProtein,
        exerciseFrequency,
        insight: weeklyStats?.insight || "分析中..." 
    };

    const insightText = await getWeeklyInsight(profile, stats);
    setWeeklyStats({ ...stats, insight: insightText });
    setLoadingWeekly(false);
  };


  // --- Handlers ---

  const handleOnboardingComplete = (newProfile: UserProfile) => {
    setProfile(newProfile);
    handleGetCoachAdvice(newProfile, [], [], {
        date: today,
        targetCalories: 0, 
        targetProtein: 0,
        consumedCalories: 0,
        consumedProtein: 0,
        burnedCalories: 0,
        targetWater: 0,
        consumedWater: 0,
        isSocialMode: false,
        muscleLossRisk: RiskLevel.LOW,
        predictionDays: null,
        predictionCurve: null,
        behaviorScores: { dietaryDiscipline: 100, workoutExecution: 0, decisionQuality: 0 }
    }, "初次見面，請根據我的數據建立今天的計畫");
  };

  const handleLogFood = async (input: string) => {
    setIsProcessing(true);
    try {
      const data = await analyzeFoodInput(input);
      const newLogs = data.items.map((item: any) => ({
        id: Date.now().toString() + Math.random(),
        ...item,
        timestamp: Date.now(),
      }));
      
      const updatedFoodLogs = [...foodLogs, ...newLogs];
      setFoodLogs(updatedFoodLogs);
      
      const todaysLogs = updatedFoodLogs.filter(log => new Date(log.timestamp).toISOString().split('T')[0] === today);
      const todaysExercise = exerciseLogs.filter(log => new Date(log.timestamp).toISOString().split('T')[0] === today);

      await handleGetCoachAdvice(profile!, todaysLogs, todaysExercise, dailyStats, `我剛吃了：${input}`);
    } catch (e) {
      alert("無法分析食物，請重試");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLogExercise = async (input: string) => {
    setIsProcessing(true);
    try {
      if (!profile) return;
      const data = await analyzeExerciseInput(input, profile.weight);
      
      const newLog: ExerciseLog = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        name: data.name,
        durationMinutes: data.durationMinutes,
        caloriesBurned: data.caloriesBurned,
        type: data.type,
        intensity: data.intensity,
      };

      const updatedExerciseLogs = [...exerciseLogs, newLog];
      setExerciseLogs(updatedExerciseLogs);

      const todaysFood = foodLogs.filter(log => new Date(log.timestamp).toISOString().split('T')[0] === today);
      const todaysExercise = updatedExerciseLogs.filter(log => new Date(log.timestamp).toISOString().split('T')[0] === today);

      await handleGetCoachAdvice(profile, todaysFood, todaysExercise, dailyStats, `我剛做了運動：${input}`);
    } catch (e) {
      alert("無法分析運動，請重試");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddWater = (amount: number) => {
    setWaterIntake(prev => prev + amount);
  };

  const handleToggleSocialMode = () => {
      const newMode = !isSocialMode;
      setIsSocialMode(newMode);
      // Trigger AI update to reflect mode change
      handleGetCoachAdvice(profile!, foodLogs, exerciseLogs, { ...dailyStats, isSocialMode: newMode }, newMode ? "我切換到了社交止血模式" : "我關閉了社交模式，恢復正常");
  };

  const handleGetCoachAdvice = async (
    currentProfile: UserProfile, 
    fLogs: FoodLog[], 
    eLogs: ExerciseLog[], 
    stats: DailyStats,
    query: string
  ) => {
     const { dailyCalories, dailyProtein, dailyWater } = calculateTargets(currentProfile);
     
     // Filter Today's Logs for stat calculation passed to AI
     const todaysFood = fLogs.filter(l => new Date(l.timestamp).toISOString().split('T')[0] === today);
     const todaysEx = eLogs.filter(l => new Date(l.timestamp).toISOString().split('T')[0] === today);

     const totalFoodCal = todaysFood.reduce((acc, log) => acc + log.calories, 0);
     const totalFoodPro = todaysFood.reduce((acc, log) => acc + log.protein, 0);
     const totalBurn = todaysEx.reduce((acc, log) => acc + log.caloriesBurned, 0);
     
     const { risk, predictionDays, predictionCurve } = calculateAdvancedMetrics();
     const behaviorScores = calculateBehaviorScores(totalFoodCal, dailyCalories + totalBurn, totalFoodPro, dailyProtein, totalBurn, waterIntake, dailyWater);


     const currentStats = {
         ...stats,
         targetCalories: dailyCalories + totalBurn,
         targetProtein: dailyProtein,
         consumedCalories: totalFoodCal,
         consumedProtein: totalFoodPro,
         burnedCalories: totalBurn,
         targetWater: dailyWater,
         consumedWater: waterIntake,
         isSocialMode: isSocialMode,
         muscleLossRisk: risk,
         predictionDays: predictionDays,
         predictionCurve: predictionCurve,
         behaviorScores: behaviorScores
     };

     const feedback = await getCoachFeedback(currentProfile, fLogs, eLogs, currentStats, query);
     setCoachFeedback(feedback);
  };

  // --- Render ---

  if (!profile || !profile.completedOnboarding) {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  const todaysFoodList = foodLogs.filter(l => new Date(l.timestamp).toISOString().split('T')[0] === today);
  const todaysExerciseList = exerciseLogs.filter(l => new Date(l.timestamp).toISOString().split('T')[0] === today);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 pb-20">
      <header className={`backdrop-blur-md sticky top-0 z-50 border-b transition-colors ${isSocialMode ? 'bg-purple-900/80 border-purple-500/30' : 'bg-slate-900/80 border-slate-800'}`}>
        <div className="max-w-3xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold tracking-tight text-white">Rational<span className="text-indigo-500">Fit</span></h1>
          <div className={`text-xs font-mono px-2 py-1 rounded ${isSocialMode ? 'bg-purple-600 text-white' : 'text-slate-500'}`}>
             {isSocialMode ? 'SOCIAL MODE ON' : `${profile.goal.split(' ')[0]} MODE`}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        
        <Dashboard 
          stats={dailyStats} 
          profile={profile} 
          onAddWater={handleAddWater}
          onToggleSocialMode={handleToggleSocialMode}
        />

        {weeklyStats && <WeeklyTrends stats={weeklyStats} loading={loadingWeekly} />}

        <CoachPanel feedback={coachFeedback} isThinking={isProcessing} />

        <Logger 
          onLogFood={handleLogFood} 
          onLogExercise={handleLogExercise} 
          isLoading={isProcessing} 
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-800/50 rounded-lg p-4">
                <h4 className="text-xs font-bold text-slate-500 uppercase mb-3">Today's Food</h4>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                    {todaysFoodList.length === 0 && <span className="text-xs text-slate-600">No logs yet.</span>}
                    {todaysFoodList.slice().reverse().map(log => (
                        <div key={log.id} className="flex justify-between text-sm border-b border-slate-700/50 pb-1">
                            <span>{log.name}</span>
                            <span className="font-mono text-indigo-400">{log.calories}kcal</span>
                        </div>
                    ))}
                </div>
            </div>
             <div className="bg-slate-800/50 rounded-lg p-4">
                <h4 className="text-xs font-bold text-slate-500 uppercase mb-3">Today's Activity</h4>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                     {todaysExerciseList.length === 0 && <span className="text-xs text-slate-600">No logs yet.</span>}
                     {todaysExerciseList.slice().reverse().map(log => (
                        <div key={log.id} className="flex justify-between text-sm border-b border-slate-700/50 pb-1">
                            <span>{log.name}</span>
                            <span className="font-mono text-emerald-400">-{log.caloriesBurned}kcal</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>

      </main>
    </div>
  );
};

export default App;