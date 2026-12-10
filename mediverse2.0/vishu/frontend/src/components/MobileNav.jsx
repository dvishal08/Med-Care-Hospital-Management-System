import React from 'react';
import { Home, Search, Camera, Bell, Grid } from 'lucide-react';

export default function MobileNav({ activePage, setActivePage, isTamil, unreadCount, toggleDrawer }) {
  const tabs = [
    { id: 'home', label: isTamil ? 'முகப்பு' : 'Home', icon: Home },
    { id: 'search', label: isTamil ? 'தேடல்' : 'Search', icon: Search },
    { id: 'scan', label: isTamil ? 'ஸ்கேன்' : 'Scan', icon: Camera, isCenter: true },
    { id: 'updates', label: isTamil ? 'அறிவிப்பு' : 'Alerts', icon: Bell, isBadge: true },
    { id: 'menu', label: isTamil ? 'மெனு' : 'Menu', icon: Grid, isAction: true },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/80 backdrop-blur-xl border-t border-slate-900/60 pb-safe safe-padding-bottom">
      {/* Navigation wrapper */}
      <div className="max-w-md mx-auto px-6 h-20 flex items-center justify-between relative">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activePage === tab.id;

          if (tab.isCenter) {
            return (
              <button
                key={tab.id}
                onClick={() => setActivePage(tab.id)}
                className="relative -top-5 flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-r from-medical-500 to-teal-500 text-white shadow-xl shadow-medical-500/35 border-4 border-slate-950 active:scale-90 transition-transform z-50"
              >
                <Icon className="h-7 w-7" />
              </button>
            );
          }

          return (
            <button
              key={tab.id}
              onClick={() => {
                if (tab.isAction) {
                  toggleDrawer();
                } else {
                  setActivePage(tab.id);
                }
              }}
              className="flex flex-col items-center justify-center w-12 h-12 relative active:scale-95 transition-transform"
            >
              {/* Active neon dot at top */}
              {isActive && (
                <span className="absolute top-0 w-1.5 h-1.5 rounded-full bg-medical-500 shadow-md shadow-medical-500" />
              )}
              
              <div className={`p-1.5 rounded-xl transition-all duration-300 ${
                isActive 
                  ? 'text-medical-400' 
                  : 'text-slate-500'
              }`}>
                <Icon className="h-5.5 w-5.5" />
              </div>

              {/* Badge support for alert bells */}
              {tab.isBadge && unreadCount > 0 && (
                <span className="absolute top-1 right-1 bg-rose-500 text-white text-[9px] font-black h-4 w-4 rounded-full flex items-center justify-center border border-slate-950 animate-pulse">
                  {unreadCount}
                </span>
              )}
              
              <span className={`text-[9px] font-bold tracking-tight transition-colors duration-300 ${
                isActive ? 'text-medical-400 font-extrabold' : 'text-slate-500'
              }`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
