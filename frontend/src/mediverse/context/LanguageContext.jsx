import React, { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext();

const translations = {
  en: {
    // Navbar
    navHome: "Home",
    navScan: "Scan Medicine",
    navDetails: "Medicine Details",
    navEmergency: "Emergency Info",
    navAdmin: "Admin Panel",
    navSearch: "Search",
    navDashboard: "AI Dev Console",
    
    // Home
    heroTitle: "Bilingual AI Medicine Scanner",
    heroSubtitle: "Scan medicine labels or barcodes to get detailed, reliable usage guides in Tamil and English instantly.",
    btnScanNow: "Scan Medicine",
    btnSearchNow: "Search Medicine",
    whyChooseUs: "Why Choose MediVerse?",
    featureOcrTitle: "Advanced OCR Scan",
    featureOcrDesc: "Read drug names directly from packages using Tesseract OCR.",
    featureBilingualTitle: "Tamil & English Guides",
    featureBilingualDesc: "All usage warnings, side effects, and prices in both languages.",
    featureChatbotTitle: "AI Pharmacist Chat",
    featureChatbotDesc: "Ask custom questions about usage, dosages, and safety.",

    // General labels
    currencySymbol: "Rs.",
    price: "Price",
    manufacturer: "Manufacturer",
    genericName: "Generic Name",
    usage: "Usage",
    dosage: "Dosage",
    sideEffects: "Side Effects",
    warnings: "Warnings / Precautions",
    ageLimit: "Age Suitability",
    pregnancySafety: "Pregnancy Safety",
    storageInstructions: "Storage",
    expiryAwareness: "Expiry Awareness",
    dangerAlert: "PRESCRIPTION ONLY / DANGEROUS DRUG",
    dangerSub: "Consult a qualified doctor before consuming this medication. Do not self-medicate.",
    readAloud: "Read Aloud",
    readAloudStop: "Stop Voice",
    bodyHowItWorks: "How this medicine works inside the body",
    foodRelation: "Food Relation",
    howItWorksText: "Mechanism (How it works)",
    formFoodRelation: "Food Relation (e.g. Take after food)",
    formHowItWorks: "How it Works (Mechanism)",
    
    // Chatbot
    chatTitle: "AI Pharmacist Bot",
    chatPlaceholder: "Ask me a question (e.g. Can I take this after food?)...",
    chatDisclaimer: "Disclaimer: AI answers are for educational purposes. Consult a doctor.",

    // Search Page
    searchPlaceholder: "Search medicines manually by brand or generic name...",
    recentSearches: "Recent Searches",
    noResults: "No medicines found matching that name.",
    autoSuggestions: "Suggestions",

    // Admin Panel
    adminTitle: "Medicine Repository Manager",
    adminAddBtn: "Add New Medicine",
    formName: "Medicine Brand Name",
    formGeneric: "Generic Name / Ingredients",
    formMfg: "Manufacturer",
    formPrice: "Price (INR)",
    formDangerous: "Dangerous / Prescription Only?",
    formImage: "Medicine Image File",
    formSave: "Save Medicine",
    formCancel: "Cancel",
    formDetailsEn: "Details (English)",
    formDetailsTa: "Details (Tamil)",
    formOrgSystem: "Body System Highlight",
    formUsage: "Usage / Indicaiton",
    formDosage: "Standard Dosage",
    formSideEffects: "Common Side Effects",
    formWarnings: "Contraindications & Warnings",
    formAgeLimit: "Age Limit Restrictions",
    formPregnancy: "Pregnancy Safety Status",
    formStorage: "Storage Instructions",
    formExpiry: "Expiry Date Awareness Tips"
  },
  ta: {
    // Navbar
    navHome: "முகப்பு",
    navScan: "மருந்து ஸ்கேன்",
    navDetails: "மருந்து விவரங்கள்",
    navEmergency: "அவசர தகவல்",
    navAdmin: "நிர்வாகக் குழு",
    navSearch: "தேடல்",
    navDashboard: "AI கன்சோல்",

    // Home
    heroTitle: "இருமொழி AI மருந்து ஸ்கேனர்",
    heroSubtitle: "தமிழ் மற்றும் ஆங்கிலத்தில் விரிவான, நம்பகமான மருந்து வழிகாட்டிகளை உடனடியாகப் பெற லேபிள்கள் அல்லது பார்கோடுகளை ஸ்கேன் செய்யவும்.",
    btnScanNow: "மருந்து ஸ்கேன் செய்க",
    btnSearchNow: "கைமுறையாகத் தேடுக",
    whyChooseUs: "ஏன் மெடிவெர்ஸ்-ஐ தேர்ந்தெடுக்க வேண்டும்?",
    featureOcrTitle: "மேம்பட்ட OCR ஸ்கேன்",
    featureOcrDesc: "Tesseract OCR ஐப் பயன்படுத்தி மருந்து அட்டைப் பேக்குகளிலிருந்து நேரடியாக பெயர்களை வாசியுங்கள்.",
    featureBilingualTitle: "தமிழ் & ஆங்கில வழிகாட்டிகள்",
    featureBilingualDesc: "அனைத்து பயன்பாட்டு எச்சரிக்கைகள், பக்கவிளைவுகள் மற்றும் விலைகள் இரு மொழிகளிலும் கிடைக்கின்றன.",
    featureChatbotTitle: "AI மருந்தாளர் அரட்டை",
    featureChatbotDesc: "பயன்பாடு, அளவுகள் மற்றும் பாதுகாப்பு பற்றிய தனிப்பயன் கேள்விகளைக் கேளுங்கள்.",

    // General labels
    currencySymbol: "ரூ.",
    price: "விலை",
    manufacturer: "உற்பத்தியாளர்",
    genericName: "பொதுவான வேதிப்பெயர்",
    usage: "பயன்கள்",
    dosage: "அளவு முறை",
    sideEffects: "பக்க விளைவுகள்",
    warnings: "எச்சரிக்கைகள் / முன்னெச்சரிக்கைகள்",
    ageLimit: "வயது வரம்பு",
    pregnancySafety: "கர்ப்பகால பாதுகாப்பு",
    storageInstructions: "சேமிப்பு முறை",
    expiryAwareness: "காலாவதி விழிப்புணர்வு",
    dangerAlert: "மருத்துவர் பரிந்துரை மட்டுமே / அபாயகரமான மருந்து",
    dangerSub: "இந்த மருந்தை உட்கொள்ளும் முன் தகுதியான மருத்துவரை அணுகவும். சுய மருந்து செய்ய வேண்டாம்.",
    readAloud: "வாசித்துக் காட்டு",
    readAloudStop: "குரலை நிறுத்து",
    bodyHowItWorks: "இந்த மருந்து உடலுக்குள் எவ்வாறு செயல்படுகிறது",
    foodRelation: "உணவுடனான தொடர்பு",
    howItWorksText: "வேலை செய்யும் முறை",
    formFoodRelation: "உணவுடனான தொடர்பு (எ.கா. உணவுக்கு பின்)",
    formHowItWorks: "செயல்படும் விதம்",

    // Chatbot
    chatTitle: "AI மருத்துவ உதவியாளர்",
    chatPlaceholder: "என்னிடம் கேள்வி கேளுங்கள் (எ.கா. இதை உணவுக்கு பின் எடுக்கலாமா?)...",
    chatDisclaimer: "குறிப்பு: AI பதில்கள் கல்வி நோக்கத்திற்காக மட்டுமே. மருத்துவரை அணுகவும்.",

    // Search Page
    searchPlaceholder: "மருந்தின் பெயர் அல்லது மூலப்பொருள் கொண்டு தேடவும்...",
    recentSearches: "சமீபத்திய தேடல்கள்",
    noResults: "அந்த பெயரில் மருந்துகள் எதுவும் கிடைக்கவில்லை.",
    autoSuggestions: "பரிந்துரைகள்",

    // Admin Panel
    adminTitle: "மருந்து களஞ்சிய மேலாளர்",
    adminAddBtn: "புதிய மருந்தைச் சேர்",
    formName: "மருந்தின் பெயர்",
    formGeneric: "பொதுவான வேதிப்பெயர்",
    formMfg: "உற்பத்தியாளர்",
    formPrice: "விலை (ரூபாய்)",
    formDangerous: "அபாயகரமானதா / மருத்துவர் பரிந்துரை மட்டுமா?",
    formImage: "மருந்து புகைப்படம்",
    formSave: "மருந்தைச் சேமி",
    formCancel: "ரத்து செய்",
    formDetailsEn: "விவரங்கள் (ஆங்கிலம்)",
    formDetailsTa: "விவரங்கள் (தமிழ்)",
    formOrgSystem: "உடல் உறுப்பு பகுதி",
    formUsage: "பயன்கள் / அறிகுறிகள்",
    formDosage: "பரிந்துரைக்கப்படும் அளவு",
    formSideEffects: "பக்க விளைவுகள்",
    formWarnings: "எச்சரிக்கைகள்",
    formAgeLimit: "வயது வரம்பு கட்டுப்பாடுகள்",
    formPregnancy: "கர்ப்பகால பாதுகாப்பு நிலை",
    formStorage: "சேமிப்பு வழிமுறைகள்",
    formExpiry: "காலாவதி விழிப்புணர்வு குறிப்புகள்"
  }
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('language') || 'en';
  });

  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  const toggleLanguage = () => {
    setLanguage((prev) => (prev === 'en' ? 'ta' : 'en'));
  };

  const t = (key) => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t, isTamil: language === 'ta' }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
