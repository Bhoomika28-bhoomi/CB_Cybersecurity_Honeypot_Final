export type Lang = 'en' | 'kn' | 'hi';
const D: Record<string, Record<Lang, string>> = {
  dashboard: { en: 'Dashboard', kn: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', hi: 'डैशबोर्ड' },
  chat: { en: 'Citris Assistant', kn: 'Citris ಸಹಾಯಕ', hi: 'Citris सहायक' },
  accounts: { en: 'Accounts', kn: 'ಖಾತೆಗಳು', hi: 'खाते' },
  transfer: { en: 'Money Transfer', kn: 'ಹಣ ವರ್ಗಾವಣೆ', hi: 'मनी ट्रांसफर' },
  bills: { en: 'Bill Payments', kn: 'ಬಿಲ್ ಪಾವತಿ', hi: 'बिल भुगतान' },
  cards: { en: 'Card Services', kn: 'ಕಾರ್ಡ್ ಸೇವೆಗಳು', hi: 'कार्ड सेवाएँ' },
  loans: { en: 'Loans & Deposits', kn: 'ಸಾಲ ಮತ್ತು ಠೇವಣಿ', hi: 'लोन और जमा' },
  analytics: { en: 'Analytics', kn: 'ವಿಶ್ಲೇಷಣೆ', hi: 'विश्लेषण' },
  support: { en: 'Support', kn: 'ಬೆಂಬಲ', hi: 'सहायता' },
  profile: { en: 'Profile', kn: 'ಪ್ರೊಫೈಲ್', hi: 'प्रोफ़ाइल' },
  logout: { en: 'Sign out', kn: 'ಸೈನ್ ಔಟ್', hi: 'साइन आउट' },
  search: { en: 'Search pages, transactions, help', kn: 'ಹುಡುಕಿ', hi: 'खोजें' },
  welcome: { en: 'Welcome back', kn: 'ಮರಳಿ ಸ್ವಾಗತ', hi: 'वापसी पर स्वागत है' },
};
export const tr = (k: string, l: Lang) => D[k]?.[l] || D[k]?.en || k;
export const SPEECH: Record<Lang, string> = { en: 'en-IN', kn: 'kn-IN', hi: 'hi-IN' };
