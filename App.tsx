
import React, { useState, useEffect } from 'react';
import { ViewState, AppState, AnalysisHistory, LanguageCode, SUPPORTED_LANGUAGES } from './types';
import HomeView from './components/HomeView';
import AnalysisView from './components/AnalysisView';
import ResultsView from './components/ResultsView';
import HistoryView from './components/HistoryView';
import LanguageSelectView from './components/LanguageSelectView';
import { analyzeCropDisease } from './services/geminiService';
import { TRANSLATIONS } from './constants';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    view: 'LANGUAGE_SELECT',
    selectedCrop: 'Rice',
    language: 'en-US',
    currentAdvisory: null,
    history: [],
    isAnalyzing: false,
    error: null,
  });

  useEffect(() => {
    const savedHistory = localStorage.getItem('krisheye_history');
    const savedLang = localStorage.getItem('krisheye_lang');
    
    if (savedHistory || savedLang) {
      setState(prev => ({ 
        ...prev, 
        history: savedHistory ? JSON.parse(savedHistory) : [],
        language: (savedLang as LanguageCode) || 'en-US',
        view: savedLang ? 'HOME' : 'LANGUAGE_SELECT'
      }));
    }
  }, []);

  const setView = (view: ViewState) => setState(prev => ({ ...prev, view, error: null }));
  
  const handleLanguageSelect = (lang: LanguageCode) => {
    localStorage.setItem('krisheye_lang', lang);
    setState(prev => ({ ...prev, language: lang, view: 'HOME' }));
  };

  const handleStartAnalysis = (base64Image: string, voiceText?: string) => {
    setState(prev => ({ ...prev, isAnalyzing: true, error: null }));
    
    analyzeCropDisease(base64Image, state.selectedCrop, state.language, voiceText)
      .then(advisory => {
        const newHistoryItem: AnalysisHistory = {
          id: Date.now().toString(),
          timestamp: Date.now(),
          cropType: state.selectedCrop,
          imageUrl: `data:image/jpeg;base64,${base64Image}`,
          advisory
        };

        const updatedHistory = [newHistoryItem, ...state.history].slice(0, 20);
        localStorage.setItem('krisheye_history', JSON.stringify(updatedHistory));

        setState(prev => ({
          ...prev,
          currentAdvisory: advisory,
          isAnalyzing: false,
          view: 'RESULTS',
          history: updatedHistory
        }));
      })
      .catch(err => {
        console.error(err);
        const errorMessages: Record<LanguageCode, string> = {
          'en-US': "Something went wrong. Please try again with a clearer picture.",
          'hi-IN': "कुछ गलत हो गया। कृपया साफ़ फोटो के साथ फिर से कोशिश करें।",
          'ta-IN': "ஏதோ தவறு நடந்துவிட்டது. தெளிவான படத்துடன் மீண்டும் முயற்சிக்கவும்.",
          'te-IN': "ఏదో తప్పు జరిగింది. దయచేసి స్పష్టమైన ఫోటోతో మళ్ళీ ప్రయత్నించండి.",
          'pa-IN': "ਕੁਝ ਗਲਤ ਹੋ ਗਿਆ। ਕਿਰਪਾ ਕਰਕੇ ਸਾਫ਼ ਫੋਟੋ ਨਾਲ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
          'es-ES': "Algo salió mal. Por favor, inténtelo de nuevo con una foto más clara."
        };
        setState(prev => ({
          ...prev,
          isAnalyzing: false,
          error: errorMessages[state.language] || errorMessages['en-US']
        }));
      });
  };

  const getTranslation = (key: string) => {
    return TRANSLATIONS[state.language]?.[key] || key;
  };

  if (state.view === 'LANGUAGE_SELECT') {
    return <LanguageSelectView onSelect={handleLanguageSelect} />;
  }

  return (
    <div className="min-h-screen flex flex-col max-w-lg mx-auto bg-white shadow-2xl relative overflow-hidden">
      <header className="bg-emerald-600 text-white p-4 flex justify-between items-center sticky top-0 z-50 shadow-md">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('HOME')}>
          <div className="bg-white p-1 rounded-full shadow-inner">
            <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </div>
          <h1 className="text-xl font-black tracking-tighter">KrishEye</h1>
        </div>
        
        <button 
          onClick={() => setView('LANGUAGE_SELECT')}
          className="bg-emerald-500 hover:bg-emerald-400 p-2 px-3 rounded-lg transition-colors text-sm font-bold flex items-center gap-1 border border-emerald-400 shadow-sm"
        >
          {SUPPORTED_LANGUAGES.find(l => l.code === state.language)?.flag}
          {getTranslation('settings')}
        </button>
      </header>

      <main className="flex-1 pb-24 overflow-y-auto bg-gray-50">
        {state.view === 'HOME' && (
          <HomeView 
            language={state.language}
            selectedCrop={state.selectedCrop} 
            onCropChange={(crop) => setState(p => ({...p, selectedCrop: crop}))}
            onStart={() => setView('ANALYSIS')}
          />
        )}

        {state.view === 'ANALYSIS' && (
          <AnalysisView 
            language={state.language}
            isAnalyzing={state.isAnalyzing}
            onAnalyze={handleStartAnalysis}
            onCancel={() => setView('HOME')}
            error={state.error}
          />
        )}

        {state.view === 'RESULTS' && state.currentAdvisory && (
          <ResultsView 
            language={state.language}
            advisory={state.currentAdvisory}
            onDone={() => setView('HOME')}
          />
        )}

        {state.view === 'HISTORY' && (
          <HistoryView 
            language={state.language}
            history={state.history} 
            onSelect={(item) => setState(prev => ({ ...prev, currentAdvisory: item.advisory, view: 'RESULTS' }))}
            onDelete={(id) => {
              const updated = state.history.filter(i => i.id !== id);
              setState(p => ({...p, history: updated}));
              localStorage.setItem('krisheye_history', JSON.stringify(updated));
            }}
          />
        )}
      </main>

      <footer className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-white border-t border-gray-100 p-3 flex justify-around items-center z-40 backdrop-blur-md bg-white/90">
        <button onClick={() => setView('HOME')} className={`flex flex-col items-center gap-1 transition-colors ${state.view === 'HOME' ? 'text-emerald-600' : 'text-gray-400 hover:text-emerald-500'}`}>
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
          <span className="text-[10px] font-bold uppercase tracking-tighter">{getTranslation('home')}</span>
        </button>
        <button onClick={() => setView('ANALYSIS')} className="flex flex-col items-center gap-1 -mt-10">
          <div className="bg-emerald-600 p-4 rounded-full shadow-2xl text-white ring-[6px] ring-white transform hover:scale-105 active:scale-90 transition-all">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          </div>
          <span className="text-[10px] font-black uppercase mt-1 text-emerald-600">{getTranslation('scan')}</span>
        </button>
        <button onClick={() => setView('HISTORY')} className={`flex flex-col items-center gap-1 transition-colors ${state.view === 'HISTORY' ? 'text-emerald-600' : 'text-gray-400 hover:text-emerald-500'}`}>
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
          <span className="text-[10px] font-bold uppercase tracking-tighter">{getTranslation('reports')}</span>
        </button>
      </footer>
    </div>
  );
};

export default App;
