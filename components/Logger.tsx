import React, { useState } from 'react';
import { Send, Utensils, Activity, Loader2 } from 'lucide-react';

interface Props {
  onLogFood: (input: string) => Promise<void>;
  onLogExercise: (input: string) => Promise<void>;
  isLoading: boolean;
}

const Logger: React.FC<Props> = ({ onLogFood, onLogExercise, isLoading }) => {
  const [activeTab, setActiveTab] = useState<'food' | 'exercise'>('food');
  const [input, setInput] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    if (activeTab === 'food') {
      await onLogFood(input);
    } else {
      await onLogExercise(input);
    }
    setInput('');
  };

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden mb-6">
      <div className="flex border-b border-slate-700">
        <button
          onClick={() => setActiveTab('food')}
          className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
            activeTab === 'food' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:bg-slate-700/50'
          }`}
        >
          <Utensils className="h-4 w-4" /> 飲食紀錄
        </button>
        <button
          onClick={() => setActiveTab('exercise')}
          className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
            activeTab === 'exercise' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:bg-slate-700/50'
          }`}
        >
          <Activity className="h-4 w-4" /> 運動紀錄
        </button>
      </div>
      
      <div className="p-4">
        <form onSubmit={handleSubmit} className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={activeTab === 'food' ? "例如：吃了一碗牛肉麵和一顆滷蛋..." : "例如：慢跑 30 分鐘，強度中等..."}
            className="w-full bg-slate-900 border border-slate-600 rounded-lg p-3 text-white focus:border-indigo-500 focus:outline-none resize-none h-24 text-sm"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="absolute bottom-3 right-3 bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </form>
        <p className="text-xs text-slate-500 mt-2 text-right">
          AI 將自動分析{activeTab === 'food' ? '熱量與營養素' : '消耗熱量與強度'}
        </p>
      </div>
    </div>
  );
};

export default Logger;
