import React, { useState } from 'react';

export default function QuizQuestion({ index, questionData, onNext, isLast }) {
  const [userAnswer, setUserAnswer] = useState('');
  const [showAnswer, setShowAnswer] = useState(false);

  const handleNextClick = () => {
    setUserAnswer('');
    setShowAnswer(false);
    onNext();
  };

  return (
    <div className="space-y-6 animate-fadeIn" style={{ direction: 'rtl' }}>
      
      {/* صندوق نص السؤال القرآني */}
      <div className="p-5 bg-emerald-50/50 dark:bg-slate-950/50 border border-emerald-100 dark:border-slate-800 rounded-2xl shadow-inner">
        <p className="text-lg font-bold text-slate-800 dark:text-slate-100 leading-relaxed text-center font-serif">
          {questionData.question}
        </p>
      </div>

      {/* مساحة كتابة الحافظ للتسميع */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-bold text-slate-500 dark:text-slate-400">اكتب تسميعك للآيات الكريمة هنا:</label>
        <textarea
          value={userAnswer}
          onChange={(e) => setUserAnswer(e.target.value)}
          disabled={showAnswer}
          rows={5}
          className="w-full p-4 border border-slate-200 dark:border-slate-700 rounded-2xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-base shadow-inner focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none resize-none transition-all"
          placeholder="ابتدئ قراءتك مستعيناً بالله..."
        />
      </div>

      {/* عرض الإجابة النموذجية أو المرجعية عند الطلب */}
      {showAnswer && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-2xl animate-slideUp">
          <span className="text-xs font-bold text-amber-700 dark:text-amber-400 block mb-1">💡 التوجيه المرجعي للمراجعة الذاتية:</span>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed">
            {questionData.correct}
          </p>
        </div>
      )}

      {/* أزرار التحكم - معالجة شكل الأيقونة والاتساق */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        <button
          onClick={() => setShowAnswer(!showAnswer)}
          className="w-full py-3.5 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-sm transition-all shadow-sm active:scale-[0.99]"
        >
          {showAnswer ? '👁️ إخفاء المرجع' : '📖 كشف المرجع للتأكيد'}
        </button>

        <button
          onClick={handleNextClick}
          className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all shadow-md active:scale-[0.99] flex items-center justify-center gap-2"
        >
          <span>{isLast ? '🏁 إنهاء ورقة الاختبار' : 'الانتقال للسؤال التالي'}</span>
          <span className="text-base font-sans">➔</span>
        </button>
      </div>

    </div>
  );
}