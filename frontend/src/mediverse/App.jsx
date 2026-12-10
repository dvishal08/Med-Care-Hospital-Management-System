import React, { useState, useEffect } from 'react';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import Navbar from './components/Navbar';
import ParticlesBackground from './components/ParticlesBackground';
import ChatbotWindow from './components/ChatbotWindow';
import Onboarding from './components/Onboarding';
import MobileNav from './components/MobileNav';
import NotificationBanner from './components/NotificationBanner';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Cpu, Settings, User, X, Activity, RefreshCw, Sparkles, AlertTriangle } from 'lucide-react';

// Pages
import Home from './pages/Home';
import SearchPage from './pages/SearchPage';
import MedicineDetails from './pages/MedicineDetails';
import AdminPanel from './pages/AdminPanel';
import OCRScanner from './components/OCRScanner';
import DeveloperDashboard from './pages/DeveloperDashboard';

function AppContent() {
  const { isTamil, toggleLanguage, language, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const [activePage, setActivePage] = useState('home');
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [isMobile, setIsMobile] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  
  // Notification States
  const [activeNotification, setActiveNotification] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  // Expose setSelectedMedicine globally
  useEffect(() => {
    window.__setSelectedMedicine = setSelectedMedicine;
    return () => { delete window.__setSelectedMedicine; };
  }, []);

  // Screen Width Monitor
  useEffect(() => {
    const checkViewport = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  // Check Onboarding status
  useEffect(() => {
    const onboardingComplete = localStorage.getItem('mediverse-onboarding-complete');
    if (!onboardingComplete) {
      setShowOnboarding(true);
    }
  }, []);

  // Register PWA Install Event Listener & simulation alerts
  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Trigger a custom glowing app install prompt notification banner
      setActiveNotification({
        isInstallPrompt: true,
        text: "Install MediVerse PWA on your screen for quick offline access!",
        textTa: "பாதுகாப்பான இணையமற்ற பயன்பாட்டிற்கு MediVerse செயலியை உங்கள் திரையில் நிறுவவும்!"
      });
      setUnreadCount(prev => prev + 1);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Simulate a premium clinical warning after a few seconds on launch
    const alertTimer = setTimeout(() => {
      if (!deferredPrompt) {
        setActiveNotification({
          type: 'warning',
          text: "Dosage Advisory: Daily ingestion limits of Paracetamol/Dolo 650 must not exceed 4000mg to prevent hepatic load.",
          textTa: "மருத்துவ எச்சரிக்கை: கல்லீரல் சுமையைத் தவிர்க்க பாராசிட்டமால் மாத்திரைகளின் தினசரி அளவு 4000mg ஐ தாண்டக்கூடாது."
        });
        setUnreadCount(prev => prev + 1);
      }
    }, 8000);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      clearTimeout(alertTimer);
    };
  }, [deferredPrompt]);

  const handleInstallApp = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User installation choice outcome: ${outcome}`);
    setDeferredPrompt(null);
    setActiveNotification(null);
  };

  const handleMedicineFound = (med) => {
    setSelectedMedicine(med);
    setActivePage('details');
  };

  const renderActivePage = () => {
    switch (activePage) {
      case 'home':
        return <Home setActivePage={setActivePage} />;
      case 'scan':
        return (
          <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2">
                <Sparkles className="h-6 w-6 text-medical-500 animate-pulse" />
                <span>{isTamil ? 'AI கேமரா ஸ்கேனர்' : 'Clinical AI OCR Scanner'}</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">{isTamil ? 'அறிவியல் பூர்வ அட்டையை நொடியில் ஸ்கேன் செய்யவும்.' : 'Scan a label to retrieve bilingual clinical sheets instantly.'}</p>
              <div className="h-1 w-12 bg-gradient-to-r from-medical-500 to-teal-500 rounded-full mx-auto mt-2" />
            </div>
            <OCRScanner onMedicineFound={handleMedicineFound} />
          </div>
        );
      case 'search':
        return (
          <SearchPage
            onSelectMedicine={setSelectedMedicine}
            setActivePage={setActivePage}
          />
        );
      case 'details':
        return <MedicineDetails medicine={selectedMedicine} />;
      case 'admin':
        return <AdminPanel />;
      case 'dashboard':
        return <DeveloperDashboard />;
      case 'updates':
        // Simulated Updates Page for PWA alerts
        return (
          <div className="max-w-md mx-auto px-6 py-8 space-y-6 text-slate-200">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-extrabold text-white">{isTamil ? 'மருத்துவ எச்சரிக்கைகள்' : 'Clinical Health Alerts'}</h2>
              <p className="text-xs text-slate-500 mt-1">{isTamil ? 'செயலில் உள்ள ஆரோக்கிய பாதுகாப்பு அறிவிப்புகள்' : 'Active medical advisories and dosage thresholds.'}</p>
              <div className="h-1 w-16 bg-rose-500 rounded-full mx-auto mt-2" />
            </div>
            <div className="space-y-4">
              <div className="glass-card rounded-2xl p-4 border border-rose-500/20 bg-rose-500/5 flex gap-3">
                <AlertTriangle className="h-6 w-6 text-rose-500 flex-shrink-0 animate-pulse" />
                <div>
                  <h4 className="text-sm font-black text-white">{isTamil ? 'அளவு வரம்பு எச்சரிக்கை' : 'Paracetamol Dosage Scale'}</h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    {isTamil ? 'தினசரி அதிகபட்ச பாராசிட்டமால் உட்கொள்ளல் அளவு 4 கிராம் ஆகும். அதற்கு மேல் உட்கொள்வது கடுமையான கல்லீரல் பாதிப்பை ஏற்படுத்தும்.' : 'Adult maximal dosage scale must be confined under 4g per day. Higher ingestion triggers acute hepatic injury risk.'}
                  </p>
                </div>
              </div>
              <div className="glass-card rounded-2xl p-4 border border-indigo-500/20 bg-indigo-500/5 flex gap-3">
                <Sparkles className="h-6 w-6 text-indigo-400 flex-shrink-0" />
                <div>
                  <h4 className="text-sm font-black text-white">{isTamil ? 'இணைப்பு இல்லாத பயன்பாடு' : 'Offline Access Active'}</h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    {isTamil ? 'ஏற்கனவே பார்க்கப்பட்ட அனைத்து மருந்துகளும் தானாகவே சேமிக்கப்படுகின்றன. இணையம் இல்லாத போதும் அவற்றைப் பார்க்கலாம்.' : 'All previously searched medications are cached to support complete offline consultation without active internet.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return <Home setActivePage={setActivePage} />;
    }
  };

  if (showOnboarding) {
    return <Onboarding isTamil={isTamil} onComplete={() => setShowOnboarding(false)} />;
  }

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 relative bg-slate-950 text-slate-100 ${isMobile ? 'overflow-hidden h-screen' : ''}`}>
      {/* Background aesthetic particles */}
      <ParticlesBackground />

      {/* ----------------- MOBILE APP VIEW ----------------- */}
      {isMobile ? (
        <>
          {/* Sticky Mobile Header */}
          <header className="sticky top-0 z-40 glass-nav h-16 flex items-center justify-between px-6 border-b border-slate-900/60 safe-padding-top select-none">
            <div className="flex items-center cursor-pointer" onClick={() => setActivePage('home')}>
              <div className="flex items-center justify-center h-8 w-8 rounded-lg medical-gradient text-white shadow-md">
                <Activity className="h-5 w-5 animate-pulse" />
              </div>
              <span className="ml-2.5 text-base font-black tracking-wider bg-gradient-to-r from-medical-400 to-teal-400 bg-clip-text text-transparent">
                MediVerse
              </span>
            </div>
            
            {/* Header Right Action icons */}
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => {
                  setActivePage('updates');
                  setUnreadCount(0);
                }} 
                className="relative p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-white"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 h-2 w-2 rounded-full bg-rose-500" />
                )}
              </button>
              
              <button 
                onClick={toggleTheme}
                className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-white"
              >
                <RefreshCw className="h-4.5 w-4.5" />
              </button>
            </div>
          </header>

          {/* iOS Notification Banner */}
          <NotificationBanner
            notification={activeNotification}
            onClose={() => setActiveNotification(null)}
            onInstall={handleInstallApp}
            isTamil={isTamil}
          />

          {/* Swipe-able/Scrollable Native Mobile View Panel Container */}
          <main className="flex-1 overflow-y-auto pb-28 pt-4 px-4 scroll-smooth relative z-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePage}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
                className="h-full"
              >
                {renderActivePage()}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Glowing bottom app navigation bar */}
          <MobileNav
            activePage={activePage}
            setActivePage={setActivePage}
            isTamil={isTamil}
            unreadCount={unreadCount}
            toggleDrawer={() => setIsDrawerOpen(true)}
          />

          {/* Side Drawer Menu for Admin / Dev Dashboards */}
          <AnimatePresence>
            {isDrawerOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsDrawerOpen(false)}
                  className="fixed inset-0 z-50 drawer-blur"
                />
                <motion.div
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                  className="fixed right-0 top-0 bottom-0 w-72 z-50 bg-slate-950 border-l border-slate-900 p-6 flex flex-col justify-between"
                >
                  <div className="space-y-8">
                    <div className="flex items-center justify-between">
                      <h4 className="font-black text-sm uppercase tracking-widest text-slate-400">MediVerse Menu</h4>
                      <button onClick={() => setIsDrawerOpen(false)} className="p-1 rounded-full border border-slate-800 text-slate-400 hover:text-white">
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-3">
                      <button
                        onClick={() => {
                          setActivePage('admin');
                          setIsDrawerOpen(false);
                        }}
                        className={`flex items-center w-full px-4 py-3 rounded-xl text-sm font-bold gap-3 transition-colors ${
                          activePage === 'admin' 
                            ? 'bg-medical-500 text-white' 
                            : 'text-slate-300 hover:bg-slate-900'
                        }`}
                      >
                        <Settings className="h-5 w-5" />
                        <span>{t('navAdmin')}</span>
                      </button>
                      <button
                        onClick={() => {
                          setActivePage('dashboard');
                          setIsDrawerOpen(false);
                        }}
                        className={`flex items-center w-full px-4 py-3 rounded-xl text-sm font-bold gap-3 transition-colors ${
                          activePage === 'dashboard' 
                            ? 'bg-medical-500 text-white' 
                            : 'text-slate-300 hover:bg-slate-900'
                        }`}
                      >
                        <Cpu className="h-5 w-5" />
                        <span>{t('navDashboard')}</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowOnboarding(true);
                          setIsDrawerOpen(false);
                        }}
                        className="flex items-center w-full px-4 py-3 rounded-xl text-sm font-bold gap-3 text-slate-300 hover:bg-slate-900 transition-colors"
                      >
                        <RefreshCw className="h-5 w-5" />
                        <span>{isTamil ? 'பயிற்சித் திரை' : 'App Welcome Tour'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Drawer Footer profile info */}
                  <div className="flex items-center gap-3 p-3 border-t border-slate-900">
                    <div className="h-10 w-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-medical-400">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <h6 className="text-xs font-black text-white">Guest Clinical User</h6>
                      <p className="text-[10px] text-slate-500">Offline PWA Client</p>
                    </div>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </>
      ) : (
        /* ----------------- DESKTOP VIEW ----------------- */
        <>
          {/* Traditional Top Navigation */}
          <Navbar activePage={activePage} setActivePage={setActivePage} />

          {/* Main Desktop Container */}
          <main className="flex-1 pb-24 relative z-10 max-w-7xl mx-auto w-full px-8 pt-8">
            {renderActivePage()}
          </main>
        </>
      )}

      {/* Persistent Floating Glow AI assistant bot */}
      <ChatbotWindow medicineContext={selectedMedicine} isMobile={isMobile} />
    </div>
  );
}

const queryClient = new QueryClient();

export default function MediverseApp({ onBackToMedcare }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <div className="relative">
            {onBackToMedcare && (
              <div className="fixed top-4 left-4 z-[9999]">
                <button
                  onClick={onBackToMedcare}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900/90 text-cyan-400 border border-cyan-500/40 hover:bg-cyan-500/20 text-xs font-bold shadow-2xl transition-all cursor-pointer backdrop-blur-md"
                >
                  ← Return to MedCare Hospital
                </button>
              </div>
            )}
            <AppContent />
          </div>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
