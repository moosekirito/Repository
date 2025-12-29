import React from 'react';
import { Bot } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface Props {
  feedback: string;
  isThinking: boolean;
}

const CoachPanel: React.FC<Props> = ({ feedback, isThinking }) => {
  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden shadow-lg">
      <div className="bg-gradient-to-r from-indigo-900 to-slate-800 p-3 flex items-center gap-2 border-b border-slate-700">
        <div className="p-1.5 bg-indigo-500 rounded-md">
          <Bot className="h-5 w-5 text-white" />
        </div>
        <h2 className="font-bold text-white text-sm tracking-wide">AI 教練分析</h2>
        {isThinking && <span className="text-xs text-indigo-300 animate-pulse ml-auto">計算中...</span>}
      </div>
      
      <div className="p-5 text-sm text-slate-300 leading-relaxed font-sans coach-markdown">
        {feedback ? (
          // Using a simple split/map for safety since we can't easily install react-markdown in this single-shot context without package.json, 
          // BUT the prompt allows me to assume libraries. I will simulate standard markdown rendering behavior with CSS or basic replacement if library fails,
          // but strictly adhering to "Use popular libraries" -> I will assume standard markdown parsing logic is handled or just render whitespace pre-wrap.
          // For best robustness without external markdown parser dependency in the code block provided (which is limited), 
          // I will use whitespace-pre-wrap which handles the numbered lists and line breaks from Gemini well.
          <div className="whitespace-pre-wrap">
             {feedback}
          </div>
        ) : (
          <p className="text-slate-500 italic">等待數據輸入以啟動分析...</p>
        )}
      </div>
    </div>
  );
};

export default CoachPanel;
