
export type ViewState = 'LANGUAGE_SELECT' | 'HOME' | 'ANALYSIS' | 'RESULTS' | 'HISTORY';

export type LanguageCode = 'en-US' | 'hi-IN' | 'ta-IN' | 'te-IN' | 'pa-IN' | 'es-ES';

export interface Language {
  code: LanguageCode;
  name: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: Language[] = [
  { code: 'en-US', name: 'English', flag: '🇺🇸' },
  { code: 'hi-IN', name: 'हिन्दी (Hindi)', flag: '🇮🇳' },
  { code: 'ta-IN', name: 'தமிழ் (Tamil)', flag: '🇮🇳' },
  { code: 'te-IN', name: 'తెలుగు (Telugu)', flag: '🇮🇳' },
  { code: 'pa-IN', name: 'ਪੰਜਾਬੀ (Punjabi)', flag: '🇮🇳' },
  { code: 'es-ES', name: 'Español (Spanish)', flag: '🇪🇸' },
];

export interface Advisory {
  diseaseName: string;
  confidence: number;
  description: string;
  symptoms: string[];
  organicTreatment: string[];
  chemicalTreatment: string[];
  urgency: 'low' | 'medium' | 'high';
}

export interface AnalysisHistory {
  id: string;
  timestamp: number;
  cropType: string;
  imageUrl: string;
  advisory: Advisory;
}

export interface AppState {
  view: ViewState;
  selectedCrop: string;
  language: LanguageCode;
  currentAdvisory: Advisory | null;
  history: AnalysisHistory[];
  isAnalyzing: false;
  error: string | null;
}
