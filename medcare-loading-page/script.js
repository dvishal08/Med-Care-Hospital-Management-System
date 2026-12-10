(() => {
  'use strict';
  const experience = document.getElementById('experience');
  const progress = document.getElementById('progress');
  const fill = document.getElementById('progressFill');
  const percent = document.getElementById('percent');
  const label = document.getElementById('loadingText');
  const announcement = document.getElementById('announcement');
  const skip = document.getElementById('skip');
  const replay = document.getElementById('replay');
  const steps = [...document.querySelectorAll('.steps > span')];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let started = 0;
  let stage = -1;
  // This is a standalone intro timeline, not network or patient-data progress.
  const duration = 6400;
  const messages = ['Preparing your experience', 'Bringing care closer to you', 'Almost ready. Just a heartbeat.'];

  function update(value) {
    percent.textContent = String(value);
    progress.setAttribute('aria-valuenow', String(value));
    fill.style.transform = `scaleX(${value / 100})`;
    const next = value < 34 ? 0 : value < 72 ? 1 : 2;
    if (stage !== next) {
      stage = next;
      label.textContent = messages[next];
      steps.forEach((step, index) => step.classList.toggle('active', index <= next));
    }
  }

  function complete() {
    cancelAnimationFrame(frame);
    update(100);
    experience.classList.add('complete');
    experience.setAttribute('aria-busy', 'false');
    label.textContent = 'Ready. Welcome to Medcare.';
    announcement.textContent = 'Intro complete. Welcome to Medcare Hospital.';
    const moveFocus = document.activeElement === skip;
    skip.hidden = true;
    replay.hidden = false;
    if (moveFocus) replay.focus({ preventScroll: true });
    // A host website can listen for this event to reveal its actual content.
    window.dispatchEvent(new CustomEvent('medcare:ready'));
  }

  function tick(now) {
    if (!started) started = now;
    const elapsed = Math.min((now - started) / duration, 1);
    update(Math.min(99, Math.floor((1 - Math.pow(1 - elapsed, 1.3)) * 100)));
    if (elapsed >= 1) complete();
    else frame = requestAnimationFrame(tick);
  }

  function play() {
    cancelAnimationFrame(frame);
    started = 0;
    stage = -1;
    experience.classList.remove('complete');
    experience.setAttribute('aria-busy', 'true');
    const moveFocus = document.activeElement === replay;
    replay.hidden = true;
    skip.hidden = false;
    if (moveFocus) skip.focus({ preventScroll: true });
    announcement.textContent = 'Welcome to Medcare Hospital. Intro loading.';
    update(0);
    if (motion.matches) complete();
    else frame = requestAnimationFrame(tick);
  }
  skip.addEventListener('click', complete);
  replay.addEventListener('click', play);
  motion.addEventListener('change', () => { if (motion.matches) complete(); });
  play();
})();
