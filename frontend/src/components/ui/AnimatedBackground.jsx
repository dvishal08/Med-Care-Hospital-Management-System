import React from 'react';

const AnimatedBackground = () => {
  return (
    <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden bg-[#f8fafc] dark:bg-[#060913] transition-colors duration-300">
      {/* Radial Gradient Ambient Glows (Light Blue & Sky) */}
      <div 
        className="absolute top-[-10%] left-[-10%] w-[55vw] h-[55vw] rounded-full blur-[140px] opacity-40 dark:opacity-35 animate-float-pulse"
        style={{ background: 'radial-gradient(circle, rgba(37, 99, 235, 0.12) 0%, rgba(56, 189, 248, 0.05) 70%, transparent 100%)' }}
      />
      
      <div 
        className="absolute bottom-[-15%] right-[-10%] w-[60vw] h-[60vw] rounded-full blur-[150px] opacity-35 dark:opacity-30 animate-float-pulse"
        style={{ 
          background: 'radial-gradient(circle, rgba(2, 132, 199, 0.10) 0%, rgba(37, 99, 235, 0.06) 70%, transparent 100%)',
          animationDelay: '3s'
        }}
      />

      <div 
        className="absolute top-[35%] right-[20%] w-[35vw] h-[35vw] rounded-full blur-[130px] opacity-25 animate-float-pulse"
        style={{ 
          background: 'radial-gradient(circle, rgba(14, 165, 233, 0.08) 0%, transparent 75%)',
          animationDelay: '5s'
        }}
      />

      {/* Tech Grid Overlay (Light Medical Blue Grid) */}
      <div 
        className="absolute inset-0 opacity-[0.03] dark:opacity-[0.03]" 
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(37, 99, 235, 0.3) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(37, 99, 235, 0.3) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px'
        }}
      />

      {/* Rotating Energy Ribbons Layer */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120vw] h-[120vw] opacity-15 dark:opacity-15 pointer-events-none animate-wave-flow">
        <svg viewBox="0 0 1000 1000" className="w-full h-full">
          <defs>
            <linearGradient id="glowGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.6" />
              <stop offset="50%" stopColor="#2563eb" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <path 
            d="M150,500 Q 350,200 500,500 T 850,500" 
            fill="none" 
            stroke="url(#glowGrad1)" 
            strokeWidth="2.5" 
          />
          <path 
            d="M100,450 Q 400,650 600,350 T 900,450" 
            fill="none" 
            stroke="url(#glowGrad1)" 
            strokeWidth="1.5" 
            strokeDasharray="10 15"
          />
        </svg>
      </div>
    </div>
  );
};

export default AnimatedBackground;
