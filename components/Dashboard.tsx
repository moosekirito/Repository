import React from 'react';
import { DailyStats, UserProfile, RiskLevel } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip as RechartsTooltip, CartesianGrid } from 'recharts';
import { Flame, Dumbbell, Droplets, ShieldAlert, TrendingDown, Beer, Brain, Crosshair, Zap } from 'lucide-react';

interface Props {
  stats: DailyStats;
  profile: UserProfile;
  onAddWater: (amount: number) => void;
  onToggleSocialMode: () => void;
}

const Dashboard: React.FC<Props> = ({ stats, profile, onAddWater, onToggleSocialMode }) => {
  // --- Data Preparation ---
  const calPercent = stats.targetCalories > 0 ? (stats.consumedCalories / stats.targetCalories) * 100 : 0;
  const proteinPercent = stats.targetProtein > 0 ? (stats.consumedProtein / stats.targetProtein) * 100 : 0;
  const waterPercent = stats.targetWater > 0 ? (stats.consumedWater / stats.targetWater) * 100 : 0;

  const calData = [
    { name: 'Consumed', value: stats.consumedCalories },
    { name: 'Remaining', value: Math.max(0, stats.targetCalories - stats.consumedCalories) },
  ];
  const proteinData = [
    { name: 'Consumed', value: stats.consumedProtein },
    { name: 'Remaining', value: Math.max(0, stats.targetProtein - stats.consumedProtein) },
  ];

  const COLORS = ['#6366f1', '#1e293b'];
  const PROTEIN_COLORS = ['#10b981', '#1e293b'];
  const OVER_COLORS = ['#ef4444', '#1e293b'];

  const isCalOver = stats.consumedCalories > stats.targetCalories;

  // --- Risk Logic for UI ---
  const getRiskColor = (risk: RiskLevel) => {
    switch (risk) {
        case RiskLevel.HIGH: return 'text-red-500 bg-red-500/10 border-red-500/30';
        case RiskLevel.MODERATE: return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30';
        default: return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30';
    }
  };
  const riskStyle = getRiskColor(stats.muscleLossRisk);

  // --- Score Color Logic ---
  const getScoreColor = (score: number) => {
      if (score >= 80) return "text-emerald-400 border-emerald-500/30 bg-emerald-500/10";
      if (score >= 50) return "text-yellow-400 border-yellow-500/30 bg-yellow-500/10";
      return "text-red-400 border-red-500/30 bg-red-500/10";
  };

  return (
    <div className="space-y-4 mb-6">
      
      {/* Top Status Bar: Risk & Social Mode */}
      <div className="grid grid-cols-2 gap-4">
          {/* Muscle Loss Risk Index */}
          <div className={`rounded-xl border p-3 flex flex-col justify-between ${riskStyle}`}>
              <div className="flex items-center gap-2 mb-1">
                  <ShieldAlert className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-wide">掉肌風險</span>
              </div>
              <div className="text-lg font-bold">
                  {stats.muscleLossRisk === RiskLevel.HIGH ? "HIGH ALERT" : 
                   stats.muscleLossRisk === RiskLevel.MODERATE ? "CAUTION" : "SAFE"}
              </div>
              <div className="text-[10px] opacity-80 leading-tight">
                  {stats.muscleLossRisk === RiskLevel.HIGH 
                    ? "蛋白質不足或熱量赤字過大" 
                    : stats.muscleLossRisk === RiskLevel.MODERATE 
                    ? "請注意蛋白質攝取" 
                    : "狀態維持良好"}
              </div>
          </div>

          {/* Social Mode Toggle */}
          <button 
            onClick={onToggleSocialMode}
            className={`rounded-xl border p-3 flex flex-col justify-between transition-all ${
                stats.isSocialMode 
                ? 'bg-purple-600 border-purple-400 text-white shadow-[0_0_15px_rgba(147,51,234,0.3)]' 
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-750'
            }`}
          >
              <div className="flex items-center gap-2 mb-1">
                  <Beer className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-wide">社交 / 補救日</span>
              </div>
              <div className="text-lg font-bold text-left">
                  {stats.isSocialMode ? "ON" : "OFF"}
              </div>
              <div className="text-[10px] text-left opacity-80 leading-tight">
                  {stats.isSocialMode ? "止血模式：蛋白優先，不計較熱量" : "點擊開啟外食防禦機制"}
              </div>
          </button>
      </div>

      {/* Behavioral Score Cards */}
      <div className="grid grid-cols-3 gap-2">
          {/* Dietary Discipline */}
          <div className={`rounded-lg border p-2 flex flex-col items-center justify-center text-center ${getScoreColor(stats.behaviorScores?.dietaryDiscipline ?? 100)}`}>
              <Crosshair className="h-4 w-4 mb-1 opacity-70" />
              <span className="text-[10px] font-bold uppercase opacity-80">飲食紀律</span>
              <span className="text-lg font-bold font-mono leading-none mt-1">{stats.behaviorScores?.dietaryDiscipline ?? 100}</span>
          </div>
          {/* Workout Execution */}
          <div className={`rounded-lg border p-2 flex flex-col items-center justify-center text-center ${getScoreColor(stats.behaviorScores?.workoutExecution ?? 0)}`}>
              <Zap className="h-4 w-4 mb-1 opacity-70" />
              <span className="text-[10px] font-bold uppercase opacity-80">運動執行</span>
              <span className="text-lg font-bold font-mono leading-none mt-1">{stats.behaviorScores?.workoutExecution ?? 0}</span>
          </div>
          {/* Decision Quality */}
          <div className={`rounded-lg border p-2 flex flex-col items-center justify-center text-center ${getScoreColor(stats.behaviorScores?.decisionQuality ?? 0)}`}>
              <Brain className="h-4 w-4 mb-1 opacity-70" />
              <span className="text-[10px] font-bold uppercase opacity-80">決策品質</span>
              <span className="text-lg font-bold font-mono leading-none mt-1">{stats.behaviorScores?.decisionQuality ?? 0}</span>
          </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Calories Card */}
        <div className={`bg-slate-800 p-5 rounded-xl border relative overflow-hidden ${stats.isSocialMode ? 'border-purple-500/30 opacity-70' : 'border-slate-700'}`}>
          <div className="flex justify-between items-start mb-2">
            <div>
              <h3 className="text-slate-400 text-xs font-mono uppercase">Daily Calories</h3>
              <div className="flex items-baseline gap-1 mt-1">
                <span className={`text-2xl font-bold ${isCalOver && !stats.isSocialMode ? 'text-red-500' : 'text-white'}`}>
                  {stats.consumedCalories}
                </span>
                {!stats.isSocialMode && <span className="text-slate-500 text-sm">/ {Math.round(stats.targetCalories)}</span>}
              </div>
            </div>
            <div className="p-2 bg-slate-900 rounded-lg">
              <Flame className={`h-5 w-5 ${isCalOver ? 'text-red-500' : 'text-indigo-500'}`} />
            </div>
          </div>
          
          <div className="h-32 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={calData}
                    cx="50%"
                    cy="50%"
                    innerRadius={35}
                    outerRadius={50}
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                    stroke="none"
                  >
                    {calData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={isCalOver && index === 0 ? OVER_COLORS[0] : COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center pointer-events-none">
                  {stats.isSocialMode ? (
                      <span className="text-xs font-bold text-purple-400">Relaxed</span>
                  ) : (
                      <span className="text-xs font-bold text-slate-300">{Math.round(calPercent)}%</span>
                  )}
              </div>
          </div>
        </div>

        {/* Protein Card */}
        <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
          <div className="flex justify-between items-start mb-2">
            <div>
              <h3 className="text-slate-400 text-xs font-mono uppercase">Daily Protein</h3>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-bold text-white">
                  {stats.consumedProtein}
                </span>
                <span className="text-slate-500 text-sm">/ {Math.round(stats.targetProtein)} g</span>
              </div>
            </div>
            <div className="p-2 bg-slate-900 rounded-lg">
              <Dumbbell className="h-5 w-5 text-emerald-500" />
            </div>
          </div>

          <div className="h-32 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={proteinData}
                    cx="50%"
                    cy="50%"
                    innerRadius={35}
                    outerRadius={50}
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                    stroke="none"
                  >
                    {proteinData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PROTEIN_COLORS[index % PROTEIN_COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center pointer-events-none">
                  <span className="text-xs font-bold text-slate-300">{Math.round(proteinPercent)}%</span>
              </div>
          </div>
        </div>
      </div>

      {/* Prediction & Water Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Prediction Card */}
          <div className="md:col-span-1 bg-slate-900/50 border border-slate-800 p-4 rounded-xl flex flex-col justify-center">
             <div className="flex items-center gap-2 mb-2 text-slate-400">
                <TrendingDown className="h-4 w-4 text-sky-400" />
                <span className="text-xs font-mono uppercase">Prediction</span>
             </div>
             {stats.predictionDays ? (
                 <div>
                     <span className="text-2xl font-bold text-white">{stats.predictionDays}</span>
                     <span className="text-xs text-slate-500 ml-1">days to lose 5kg</span>
                 </div>
             ) : (
                 <div className="text-xs text-slate-500">
                     Collect 3+ days of data to see weight prediction.
                 </div>
             )}
          </div>

          {/* Hydration Card */}
          <div className="md:col-span-2 bg-slate-800 p-4 rounded-xl border border-slate-700">
            <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-2">
                    <Droplets className="h-4 w-4 text-sky-500" />
                    <span className="text-slate-400 text-xs font-mono uppercase">Water</span>
                </div>
                <div className="text-sm font-bold text-sky-400">
                    {stats.consumedWater} <span className="text-slate-600 font-normal">/ {stats.targetWater} ml</span>
                </div>
            </div>
            
            <div className="w-full bg-slate-900 rounded-full h-3 mb-3 overflow-hidden border border-slate-700">
                <div 
                    className="bg-sky-500 h-full rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${Math.min(100, waterPercent)}%` }}
                ></div>
            </div>

            <div className="flex gap-2">
                <button onClick={() => onAddWater(250)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-sky-300 py-1.5 rounded text-xs font-medium transition-colors flex items-center justify-center gap-1">+250ml</button>
                <button onClick={() => onAddWater(500)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-sky-300 py-1.5 rounded text-xs font-medium transition-colors flex items-center justify-center gap-1">+500ml</button>
            </div>
          </div>
      </div>

       {/* Weight Prediction Curve Chart */}
       {stats.predictionCurve && stats.predictionCurve.length > 0 && (
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
          <h3 className="text-slate-400 text-xs font-mono uppercase mb-4 flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-sky-500" />
            14-Day Weight Projection (Based on current deficit)
          </h3>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.predictionCurve}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis 
                    dataKey="dayOffset" 
                    tick={{ fontSize: 10, fill: '#64748b' }} 
                    axisLine={false} 
                    tickLine={false}
                    tickFormatter={(val) => `+${val}d`}
                />
                <YAxis 
                    domain={['auto', 'auto']} 
                    tick={{ fontSize: 10, fill: '#64748b' }} 
                    axisLine={false} 
                    tickLine={false}
                    unit="kg"
                />
                <RechartsTooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '6px', fontSize: '12px' }}
                    itemStyle={{ color: '#bae6fd' }}
                />
                <Line 
                    type="monotone" 
                    dataKey="weight" 
                    stroke="#38bdf8" 
                    strokeWidth={2} 
                    dot={{ fill: '#38bdf8', r: 3 }} 
                    activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

    </div>
  );
};

export default Dashboard;