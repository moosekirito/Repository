import React from 'react';
import { WeeklyStats } from '../types';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from 'recharts';
import { TrendingUp, Activity, Dumbbell, AlertCircle } from 'lucide-react';

interface Props {
  stats: WeeklyStats;
  loading: boolean;
}

const WeeklyTrends: React.FC<Props> = ({ stats, loading }) => {
  const targetCal = stats.days[stats.days.length - 1]?.targetCalories || 2000;

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden mb-6 p-5">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-slate-400 text-xs font-mono uppercase flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-indigo-500" />
          7-Day Trend
        </h3>
        {loading && <span className="text-xs text-slate-500 animate-pulse">Updating analysis...</span>}
      </div>

      <div className="h-40 w-full mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={stats.days} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
            <XAxis 
              dataKey="dayName" 
              tick={{ fontSize: 10, fill: '#64748b' }} 
              axisLine={false} 
              tickLine={false} 
            />
            <YAxis 
              tick={{ fontSize: 10, fill: '#64748b' }} 
              axisLine={false} 
              tickLine={false} 
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '6px', fontSize: '12px' }}
              itemStyle={{ color: '#e2e8f0' }}
              cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
            />
            <ReferenceLine y={targetCal} stroke="#6366f1" strokeDasharray="3 3" strokeOpacity={0.5} />
            <Bar dataKey="calories" radius={[4, 4, 0, 0]}>
                {stats.days.map((entry, index) => {
                    const isOver = entry.calories > entry.targetCalories * 1.1; // 10% buffer
                    return <Cell key={`cell-${index}`} fill={isOver ? '#ef4444' : '#6366f1'} />;
                })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4 text-center">
        <div className="bg-slate-900/50 p-2 rounded-lg">
            <div className="text-xs text-slate-500 mb-1">Avg Cal</div>
            <div className="font-mono text-white font-bold">{Math.round(stats.avgCalories)}</div>
        </div>
        <div className="bg-slate-900/50 p-2 rounded-lg">
            <div className="text-xs text-slate-500 mb-1">Avg Protein</div>
            <div className="font-mono text-emerald-400 font-bold">{Math.round(stats.avgProtein)}g</div>
        </div>
        <div className="bg-slate-900/50 p-2 rounded-lg">
            <div className="text-xs text-slate-500 mb-1">Exercise</div>
            <div className="font-mono text-sky-400 font-bold">{Math.round(stats.exerciseFrequency * 100)}%</div>
        </div>
      </div>

      <div className="bg-indigo-900/20 border border-indigo-500/30 rounded-lg p-3 flex gap-3 items-start">
        <Activity className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
        <div>
            <div className="text-xs font-bold text-indigo-300 mb-1 uppercase tracking-wider">Rational Insight</div>
            <p className="text-sm text-slate-200 leading-snug">
                {stats.insight || "蒐集足夠數據後將顯示每週預測。"}
            </p>
        </div>
      </div>
    </div>
  );
};

export default WeeklyTrends;
