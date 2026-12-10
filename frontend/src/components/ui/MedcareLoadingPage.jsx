import { useState, useEffect, useRef } from 'react';
import './MedcareLoadingPage.css';

const MESSAGES = [
  'Preparing your experience',
  'Bringing care closer to you',
  'Almost ready. Just a heartbeat.'
];

const DURATION = 3200; // Fast and snappy intro (~3.2s)

const MedcareLoadingPage = ({ onFinish }) => {
  const [percent, setPercent] = useState(0);
  const [stage, setStage] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  
  const frameRef = useRef(null);
  const startTimeRef = useRef(null);

  const handleComplete = () => {
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    setPercent(100);
    setStage(2);
    setIsComplete(true);
    setIsFadingOut(true);
    setTimeout(() => {
      if (onFinish) onFinish();
    }, 600); // 600ms smooth fade out before unmounting
  };

  useEffect(() => {
    const tick = (now) => {
      if (!startTimeRef.current) startTimeRef.current = now;
      const elapsed = Math.min((now - startTimeRef.current) / DURATION, 1);
      const val = Math.min(99, Math.floor((1 - Math.pow(1 - elapsed, 1.3)) * 100));
      
      setPercent(val);
      if (val < 34) setStage(0);
      else if (val < 72) setStage(1);
      else setStage(2);

      if (elapsed >= 1) {
        handleComplete();
      } else {
        frameRef.current = requestAnimationFrame(tick);
      }
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  const handleSkip = () => {
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    setPercent(100);
    setIsComplete(true);
    if (onFinish) onFinish();
  };

  return (
    <div 
      className={`medcare-loading-wrapper transition-opacity duration-500 ${isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      style={{ transition: 'opacity 0.6s ease-in-out' }}
    >
      <button 
        type="button"
        onClick={handleSkip}
        className="absolute top-6 right-6 z-[100000] px-4 py-1.5 text-xs font-semibold text-cyan-300 bg-slate-900/80 border border-cyan-500/40 rounded-full hover:bg-cyan-900/40 hover:text-white transition-all cursor-pointer backdrop-blur-md shadow-lg"
      >
        Skip Intro &rarr;
      </button>
      <div className="ambient" aria-hidden="true" />
      <div className="grid" aria-hidden="true" />
      
      <svg className="light-trails" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="stream">
            <stop stopColor="#8c39e8" stopOpacity="0" />
            <stop offset=".38" stopColor="#7854d9" />
            <stop offset=".67" stopColor="#19cbe1" />
            <stop offset="1" stopColor="#16cfcb" stopOpacity="0" />
          </linearGradient>
          <filter id="bloom"><feGaussianBlur stdDeviation="6" /></filter>
          <path id="wave" d="M-200 1000C180 990 440 330 720 655S1090 940 1170 530 1400 160 1800 230" />
        </defs>
        <g className="trail-base">
          <use href="#wave" /><use href="#wave" transform="translate(0 19)" /><use href="#wave" transform="translate(0 38)" /><use href="#wave" transform="translate(0 57)" /><use href="#wave" transform="translate(0 76)" /><use href="#wave" transform="translate(0 95)" />
        </g>
        <use className="trail-glow" href="#wave" filter="url(#bloom)" />
        <g className="trail-flow">
          <use href="#wave" /><use href="#wave" transform="translate(0 38)" /><use href="#wave" transform="translate(0 76)" />
        </g>
      </svg>

      <div className="page">
        <header className="header">
          <span className="header-brand">MEDCARE<span className="separator">/</span> CONNECTED CARE</span>
          <span className="header-note"><i /> A better care experience</span>
        </header>

        <main className={isComplete ? 'complete' : ''} aria-busy={!isComplete}>
          <div className="eyebrow entrance"><i /> NEXT-GEN HEALTHCARE INFRASTRUCTURE</div>
          
          <div className="emblem entrance" aria-hidden="true">
            <div className="orbit orbit-outer"><span /></div>
            <div className="orbit orbit-inner"><span /></div>
            <div className="ring-dashes" />
            <div className="ripple ripple-one" />
            <div className="ripple ripple-two" />
            <div className="icon-box">
              <svg viewBox="0 0 100 100" fill="none">
                <path className="heartbeat shadow" d="M17 51H32L42 27L55 74L64 51H82" pathLength="100" />
                <path className="heartbeat" d="M17 51H32L42 27L55 74L64 51H82" pathLength="100" />
              </svg>
              <span className="icon-shine" />
            </div>
            <span className="spark spark-one" />
            <span className="spark spark-two" />
          </div>

          <div className="title-wrap entrance">
            <h1>Medcare <span>Hospital</span></h1>
          </div>

          <p className="tagline entrance">
            Healthcare that <span>moves at hyperspeed.</span>
          </p>

          <div className="loading-panel entrance">
            <div className="progress-label">
              <span className="status">
                <span className="loading-dots" aria-hidden="true"><i /><i /><i /></span>
                <span>{isComplete ? 'Ready. Welcome to Medcare.' : MESSAGES[stage]}</span>
              </span>
              <span className="percentage"><span>{percent}</span><span className="percent-sign">%</span></span>
            </div>

            <div className="progress-track" role="progressbar" aria-valuenow={percent} aria-valuemin="0" aria-valuemax="100">
              <div style={{ transform: `scaleX(${percent / 100})` }} />
            </div>

            <div className="steps" aria-hidden="true">
              <span className={stage >= 0 ? 'active' : ''}>INITIALIZE</span>
              <span className={stage >= 1 ? 'active' : ''}>PREPARE</span>
              <span className={stage >= 2 ? 'active' : ''}>READY</span>
            </div>
          </div>

          <div className="controls entrance">
            {!isComplete && (
              <button type="button" onClick={handleComplete}>
                Skip intro <span aria-hidden="true">↗</span>
              </button>
            )}
          </div>
        </main>

        <footer className="footer">
          <span>ONE PLATFORM. <span className="footer-muted">EVERY CONNECTION.</span></span>
          <span className="footer-right">Patients <b>·</b> Care teams <b>·</b> Hospitals</span>
        </footer>
      </div>
    </div>
  );
};

export default MedcareLoadingPage;
