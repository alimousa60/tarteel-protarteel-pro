import React, { useState, useEffect, useRef } from 'react';

// 1. استيراد الملفات المحلية لـ 114 سورة وبنك الأسئلة من مجلد data الخاص بك
import quranSurahs from './data/quranSurahs.json';
import quranQuestionsBank from './data/quranQuestionsBank.json';

// تنبيه صوتي فوري عند الخطأ
const playAlertSound = () => {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(450, audioCtx.currentTime); 
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.12); 
  } catch (e) {}
};

function TarteelAIEngine({ questionData, onNext, isLast, isDarkMode, onWordsSuccess }) {
  const [isLive, setIsLive] = useState(false);
  const [appearedWords, setAppearedWords] = useState([]); // الكلمات التي ظهرت بنجاح
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const expectedWordsRef = useRef([]);
  const currentWordIndexRef = useRef(0);

  // تجهيز الكلمات المطلوب قراءتها عند بدء السؤال
  useEffect(() => {
    if (questionData && questionData.correct) {
      // تنظيف النص وتفكيكه إلى كلمات منفردة لتدفقها
      expectedWordsRef.current = questionData.correct.trim().split(/\s+/);
      currentWordIndexRef.current = 0;
      setAppearedWords([]);
      setErrorMessage("");
    }
  }, [questionData]);

  const startStreamingAudio = async () => {
    try {
      setErrorMessage("");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
          sendAudioChunk();
        }
      };

      // تقطيع الصوت دورياً كل ثانية ونصف للفحص الفوري
      mediaRecorder.start(1500); 
      setIsLive(true);
    } catch (err) {
      setErrorMessage("يرجى إعطاء المتصفح صلاحية الوصول للميكروفون.");
    }
  };

  const sendAudioChunk = async () => {
    if (audioChunksRef.current.length === 0) return;
    
    const nextTargetWord = expectedWordsRef.current[currentWordIndexRef.current];
    if (!nextTargetWord) return; // تم إنهاء الآية كاملة

    const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
    const formData = new FormData();
    formData.append("audio", audioBlob, "chunk.webm");
    formData.append("expected_text", nextTargetWord);

    try {
      setIsProcessing(true);
      const response = await fetch('https://afraid-donkeys-notice.loca.lt/api/audio-check', {
        body: formData,
      });
      const result = await response.json();
      
      if (result.status === "strict_success" || result.success) {
        // ظهور الكلمة فوراً عند نطقها بشكل صحيح
        setAppearedWords(prev => [...prev, nextTargetWord]);
        currentWordIndexRef.current += 1;
        onWordsSuccess(1);
        setErrorMessage("");
      }
    } catch (err) {
      // تجاهل أخطاء الشبكة العابرة لضمان استمرارية المايك
    } finally {
      setIsProcessing(false);
    }
  };

  const stopStreamingAudio = () => {
    if (mediaRecorderRef.current && isLive) {
      mediaRecorderRef.current.stop();
      setIsLive(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      
      if (currentWordIndexRef.current < expectedWordsRef.current.length) {
        playAlertSound();
        setErrorMessage("⚠️ توقفت التلاوة قبل إتمام الكلمات المطلوبة، يرجى المتابعة بدقة.");
      }
    }
  };

  return (
    <div className="space-y-6 text-right">
      <div className={`p-5 rounded-2xl border ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-emerald-50 border-emerald-100'}`}>
        <p className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>{questionData.question}</p>
      </div>

      <div className={`p-4 rounded-xl border border-dashed text-center ${isDarkMode ? 'bg-amber-950/20 border-amber-800 text-amber-400' : 'bg-amber-50/60 border-amber-200 text-amber-900'}`}>
        مفتاح الربط (الآية السابقة): <span className="font-serif text-xl block mt-2">﴿ {questionData.promptVerse} ﴾</span>
      </div>

      {/* الشاشة التفاعلية المخفية */}
      <div className={`p-8 rounded-2xl border text-center min-h-[160px] flex flex-col items-center justify-center transition-all ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
        {appearedWords.length === 0 && !isLive && (
          <p className="text-slate-400 text-sm">الآية التالية مخفية تماماً الآن.. بمجرد البدء في الترتيل ستتدفق الكلمات هنا فور نطقها صحيحة 🌟</p>
        )}
        
        <div className="flex flex-wrap gap-x-3 gap-y-4 justify-center items-center w-full" style={{ direction: 'rtl' }}>
          {appearedWords.map((word, idx) => (
            <span key={idx} className="text-3xl font-serif font-bold text-emerald-600 drop-shadow-sm animate-scaleIn">
              {word}
            </span>
          ))}
          {isLive && (
            <span className="w-2 h-8 bg-emerald-500 animate-pulse inline-block rounded-full mr-1"></span>
          )}
        </div>

        {isProcessing && (
          <p className="text-xs text-amber-600 font-medium mt-4 animate-pulse">⏳ جاري فحص ومطابقة نبرة الصوت لحظياً...</p>
        )}
      </div>

      {errorMessage && (
        <div className="p-3 text-sm text-center font-bold bg-rose-50 text-rose-600 border border-rose-200 rounded-xl">
          {errorMessage}
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={isLive ? stopStreamingAudio : startStreamingAudio} className={`flex-1 py-4 rounded-xl font-bold text-white transition-all shadow-sm ${isLive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}>
          {isLive ? '⏹️ إنهاء التسميع وحفظ التقدم' : '🎤 ابدأ التلاوة والتدفق اللحظي الآن'}
        </button>
        <button onClick={onNext} className={`px-6 rounded-xl font-bold transition-colors ${isDarkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-200 text-slate-700'}`}>
          {isLast ? 'إنهاء' : 'التالي'}
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState('setup'); 
  const [selectedSurahs, setSelectedSurahs] = useState([]);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [totalWordsCount, setTotalWordsCount] = useState(0);
  const [generatedQuestions, setGeneratedQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  // استخدام السور الممتدة من ملف JSON الخاص بك (يدعم حتى 114 سورة كاملة)
  const surahList = quranSurahs || [];

  const handleSurahCheckbox = (id) => {
    setSelectedSurahs(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleSelectAll = () => {
    if (selectedSurahs.length === surahList.length) {
      setSelectedSurahs([]); // إلغاء تحديد الكل
    } else {
      setSelectedSurahs(surahList.map(s => s.id)); // تحديد الـ 114 سورة كاملة
    }
  };

  const handleGenerateExam = () => {
    if (selectedSurahs.length === 0) return alert("الرجاء تحديد سورة واحدة على الأقل لبدء التسميع!");

    const examPool = [];
    
    selectedSurahs.forEach(surahId => {
      // 1. البحث عن الأسئلة المخصصة لهذه السورة في بنك الأسئلة الخاص بك
      const matchedQuestions = quranQuestionsBank.filter(q => q.surahId === surahId);
      
      if (matchedQuestions.length > 0) {
        examPool.push(...matchedQuestions);
      } else {
        // 2. إذا لم يجد سؤال جاهز في البنك، يصنع سؤالاً تلقائياً من بيانات السورة نفسها لضمان عمل الـ 114 سورة
        const surahData = surahList.find(s => s.id === surahId);
        if (surahData && surahData.verses && surahData.verses.length > 1) {
          examPool.push({
            id: `auto-${surahId}`,
            surahId: surahId,
            question: `تسميع غيبي تفاعلي متقدم لسورة: ${surahData.name}`,
            promptVerse: surahData.verses[0],
            correct: surahData.verses.slice(1).join(' ')
          });
        }
      }
    });

    if (examPool.length === 0) {
      return alert("عذراً، لم يتم العثور على آيات كافية للتسميع في السور المختارة.");
    }

    setGeneratedQuestions(examPool);
    setCurrentQuestionIndex(0);
    setScreen('quiz'); 
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-950'}`} style={{ direction: 'rtl' }}>
      <header className={`max-w-4xl mx-auto py-5 px-4 flex justify-between items-center border-b sticky top-0 z-50 backdrop-blur ${isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-white/80 border-slate-200/60'}`}>
        <div className="flex items-center gap-4">
          <h1 className="text-base font-black">TARTEEL <span className="text-emerald-600">PRO</span></h1>
          <button onClick={() => setIsDarkMode(!isDarkMode)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${isDarkMode ? 'bg-slate-800 border-slate-700 text-yellow-400' : 'bg-slate-100 border-slate-200 text-slate-700'}`}>
            {isDarkMode ? '☀️ الوضع الفاتح' : '🌙 الوضع الداكن'}
          </button>
        </div>
        <div className="text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-4 py-2 rounded-xl shadow-sm">
          🎯 رصيد الكلمات المرتلة بنجاح: {totalWordsCount}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {screen === 'setup' ? (
          <div className={`p-6 rounded-2xl border shadow-sm transition-all ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
             <div className="mb-6 flex justify-between items-center flex-wrap gap-3">
                <div className="text-right">
                  <h2 className="text-base font-bold text-emerald-600">نظام المراجعة الشامل (114 سورة)</h2>
                  <span className="text-xs text-slate-400 block mt-0.5">الآيات مخفية تماماً وتتدفق فورا عند صحة النطق الغيبي</span>
                </div>
                <button onClick={handleSelectAll} className="px-3 py-1.5 rounded-xl border text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all">
                  {selectedSurahs.length === surahList.length ? "❌ إلغاء تحديد الكل" : "✅ اختيار الـ 114 سورة كاملة"}
                </button>
             </div>
             
             {/* حاوية السور المرنة - تعرض الـ 114 سورة بالكامل من ملفك */}
             <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-[380px] overflow-y-auto p-1 border border-slate-100 rounded-xl bg-slate-50/30">
                {surahList.map((surah) => (
                  <label key={surah.id} className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${selectedSurahs.includes(surah.id) ? 'border-emerald-500 bg-emerald-500/5 font-bold' : isDarkMode ? 'border-slate-800 bg-slate-900/40 hover:border-slate-700' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                    <input type="checkbox" checked={selectedSurahs.includes(surah.id)} onChange={() => handleSurahCheckbox(surah.id)} className="w-4 h-4 accent-emerald-600" />
                    <span className={`text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>{surah.name}</span>
                  </label>
                ))}
             </div>
             
             <button onClick={handleGenerateExam} className="w-full mt-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl font-bold text-sm shadow-md transition-all">
               ⚡ إطلاق محرك الاستماع والتدفق اللحظي الشامل
             </button>
          </div>
        ) : (
          <div className={`p-6 rounded-2xl border shadow-sm ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
            <TarteelAIEngine 
              isDarkMode={isDarkMode} 
              questionData={generatedQuestions[currentQuestionIndex]} 
              isLast={currentQuestionIndex === generatedQuestions.length - 1} 
              onWordsSuccess={(c) => setTotalWordsCount(prev => prev + c)} 
              onNext={() => {
                if (currentQuestionIndex < generatedQuestions.length - 1) {
                  setCurrentQuestionIndex(prev => prev + 1);
                } else {
                  alert("🎉 هنيئاً لك! أتممت جلسة التسميع اللحظي الشاملة بنجاح.");
                  setScreen('setup');
                }
              }} 
            />
          </div>
        )}
      </main>
    </div>
  );
}