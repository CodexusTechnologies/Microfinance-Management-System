import { createContext, useContext } from 'react';

export const LANGS = [
  { code: 'en', label: 'English' },
  { code: 'si', label: 'සිංහල' },
  { code: 'ta', label: 'தமிழ்' },
];

const T = {
  dashboard: { en: 'Dashboard', si: 'උපකරණ පුවරුව', ta: 'முகப்பு' },
  clients: { en: 'Clients', si: 'ගනුදෙනුකරුවන්', ta: 'வாடிக்கையாளர்கள்' },
  centers: { en: 'Centers and Groups', si: 'මධ්‍යස්ථාන සහ කණ්ඩායම්', ta: 'மையங்கள் மற்றும் குழுக்கள்' },
  loans: { en: 'Loans', si: 'ණය', ta: 'கடன்கள்' },
  newLoan: { en: 'New Application', si: 'නව ණය අයදුම්පත', ta: 'புதிய விண்ணப்பம்' },
  collections: { en: 'Collection Sheet', si: 'එකතු කිරීමේ පත්‍රය', ta: 'வசூல் தாள்' },
  savings: { en: 'Savings', si: 'ඉතිරිකිරීම්', ta: 'சேமிப்பு' },
  arrears: { en: 'Arrears and Recovery', si: 'හිඟ සහ අයකර ගැනීම', ta: 'நிலுவை மற்றும் மீட்பு' },
  products: { en: 'Loan Products', si: 'ණය නිෂ්පාදන', ta: 'கடன் தயாரிப்புகள்' },
  calculator: { en: 'Loan Calculator', si: 'ණය ගණකය', ta: 'கடன் கணிப்பான்' },
  complaints: { en: 'Complaints', si: 'පැමිණිලි', ta: 'புகார்கள்' },
  reports: { en: 'Reports', si: 'වාර්තා', ta: 'அறிக்கைகள்' },
  regulatory: { en: 'Regulatory Return', si: 'නියාමන වාර්තාව', ta: 'ஒழுங்குமுறை அறிக்கை' },
  branches: { en: 'Branches', si: 'ශාඛා', ta: 'கிளைகள்' },
  users: { en: 'Users and Roles', si: 'පරිශීලකයින්', ta: 'பயனர்கள்' },
  audit: { en: 'Audit Trail', si: 'විගණන සටහන', ta: 'தணிக்கை பதிவு' },
  settings: { en: 'Settings', si: 'සැකසුම්', ta: 'அமைப்புகள்' },
  sms: { en: 'SMS Outbox', si: 'කෙටි පණිවිඩ', ta: 'குறுஞ்செய்திகள்' },
  signOut: { en: 'Sign out', si: 'ඉවත් වන්න', ta: 'வெளியேறு' },
  operations: { en: 'Operations', si: 'මෙහෙයුම්', ta: 'செயல்பாடுகள்' },
  portfolio: { en: 'Portfolio', si: 'ණය කළඹ', ta: 'கடன் தொகுப்பு' },
  compliance: { en: 'Compliance', si: 'අනුකූලතාව', ta: 'இணக்கம்' },
  administration: { en: 'Administration', si: 'පරිපාලනය', ta: 'நிர்வாகம்' },
  grossPortfolio: { en: 'Gross loan portfolio', si: 'දළ ණය කළඹ', ta: 'மொத்த கடன் தொகுப்பு' },
  activeBorrowers: { en: 'Active borrowers', si: 'සක්‍රිය ණයගැතියන්', ta: 'செயலில் உள்ள கடனாளிகள்' },
  par30: { en: 'Portfolio at risk over 30 days', si: 'දින 30ට වැඩි අවදානම් කළඹ', ta: '30 நாட்களுக்கு மேல் ஆபத்தில்' },
  collectionEff: { en: 'Collection efficiency', si: 'එකතු කිරීමේ කාර්යක්ෂමතාව', ta: 'வசூல் திறன்' },
  welcome: { en: 'Welcome back', si: 'නැවත සාදරයෙන් පිළිගනිමු', ta: 'மீண்டும் வருக' },
  search: { en: 'Search', si: 'සොයන්න', ta: 'தேடு' },
};

export const LangContext = createContext({ lang: 'en', setLang: () => {} });

export function useT() {
  const { lang } = useContext(LangContext);
  return (key) => (T[key] ? T[key][lang] || T[key].en : key);
}
