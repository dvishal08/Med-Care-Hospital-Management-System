import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, X, Download, ShieldAlert, Sparkles } from 'lucide-react';

export default function NotificationBanner({ notification, onClose, onInstall, isTamil }) {
  
  useEffect(() => {
    if (notification && !notification.isInstallPrompt) {
      const timer = setTimeout(() => {
        onClose();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  if (!notification) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -80, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -20, scale: 0.95 }}
        transition={{ type: 'spring', damping: 25, stiffness: 250 }}
        className="fixed top-20 left-4 right-4 z-50 max-w-sm mx-auto glass-panel rounded-2xl p-4 shadow-2xl border border-white/20 dark:border-slate-800/60 backdrop-blur-xl bg-slate-900/95 text-white"
      >
        <div className="flex items-start gap-3">
          {/* Icon Section */}
          <div className="p-2 rounded-xl bg-medical-500/20 text-medical-400 flex-shrink-0">
            {notification.isInstallPrompt ? (
              <Download className="h-5 w-5 animate-bounce" />
            ) : notification.type === 'warning' ? (
              <ShieldAlert className="h-5 w-5 text-rose-400 animate-pulse" />
            ) : (
              <Sparkles className="h-5 w-5 text-teal-400" />
            )}
          </div>

          {/* Content Details */}
          <div className="flex-1 min-w-0">
            <h5 className="text-xs font-black uppercase tracking-wider text-slate-400">
              {notification.isInstallPrompt 
                ? (isTamil ? 'அப்ளிகேஷன் நிறுவவும்' : 'App Installation') 
                : (isTamil ? 'அறிவிப்பு எச்சரிக்கை' : 'Medical Notification')}
            </h5>
            <p className="text-xs font-bold text-slate-200 mt-1 leading-relaxed">
              {isTamil ? notification.textTa : notification.text}
            </p>

            {/* Install CTA Trigger */}
            {notification.isInstallPrompt && (
              <div className="flex gap-2 mt-3">
                <button
                  onClick={onInstall}
                  className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-medical-500 to-teal-500 text-[10px] font-black uppercase tracking-wider shadow-md active:scale-95 transition-all text-white"
                >
                  {isTamil ? 'நிறுவு' : 'Install Now'}
                </button>
                <button
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-lg border border-slate-800 text-[10px] font-bold text-slate-400"
                >
                  {isTamil ? 'பிறகு' : 'Later'}
                </button>
              </div>
            )}
          </div>

          {/* Dismiss button */}
          {!notification.isInstallPrompt && (
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
