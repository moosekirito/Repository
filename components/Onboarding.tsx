import React, { useState } from 'react';
import { UserProfile, Gender, ActivityLevel, Goal } from '../types';
import { Activity, Target, User } from 'lucide-react';

interface Props {
  onComplete: (profile: UserProfile) => void;
}

const Onboarding: React.FC<Props> = ({ onComplete }) => {
  const [formData, setFormData] = useState<Partial<UserProfile>>({
    gender: Gender.MALE,
    activityLevel: ActivityLevel.SEDENTARY,
    goal: Goal.MAINTAIN,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'age' || name === 'height' || name === 'weight' ? Number(value) : value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.age && formData.height && formData.weight) {
      onComplete({
        ...formData,
        completedOnboarding: true,
      } as UserProfile);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 p-4">
      <div className="max-w-md w-full bg-slate-800 rounded-xl shadow-2xl border border-slate-700 p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">Rational<span className="text-indigo-500">Fit</span></h1>
          <p className="text-slate-400 text-sm">初始化數據核心。請輸入您的基礎參數。</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">AGE (YRS)</label>
                <input
                  type="number"
                  name="age"
                  required
                  placeholder="25"
                  className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white focus:border-indigo-500 focus:outline-none"
                  onChange={handleChange}
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">GENDER</label>
                <select
                  name="gender"
                  className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white focus:border-indigo-500 focus:outline-none"
                  onChange={handleChange}
                  value={formData.gender}
                >
                  {Object.values(Gender).map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">HEIGHT (CM)</label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="number"
                    name="height"
                    required
                    placeholder="175"
                    className="w-full pl-9 bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white focus:border-indigo-500 focus:outline-none"
                    onChange={handleChange}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">WEIGHT (KG)</label>
                <div className="relative">
                  <Activity className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="number"
                    name="weight"
                    required
                    placeholder="70"
                    className="w-full pl-9 bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white focus:border-indigo-500 focus:outline-none"
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">ACTIVITY LEVEL</label>
              <select
                name="activityLevel"
                className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white focus:border-indigo-500 focus:outline-none text-sm"
                onChange={handleChange}
                value={formData.activityLevel}
              >
                {Object.values(ActivityLevel).map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">GOAL</label>
              <div className="relative">
                <Target className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <select
                  name="goal"
                  className="w-full pl-9 bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white focus:border-indigo-500 focus:outline-none"
                  onChange={handleChange}
                  value={formData.goal}
                >
                  {Object.values(Goal).map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            初始化數據模型
          </button>
        </form>
      </div>
    </div>
  );
};

export default Onboarding;
