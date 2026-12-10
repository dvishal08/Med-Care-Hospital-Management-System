import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';

export default function ParticlesBackground() {
  const canvasRef = useRef(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const particles = [];
    // Adaptive particle count based on screen size for performance
    const isMobile = window.innerWidth < 768;
    const particleCount = isMobile ? 25 : 55;

    class Particle {
      constructor() {
        this.reset();
      }

      reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 6 + 3;
        this.speedX = Math.random() * 0.4 - 0.2;
        this.speedY = Math.random() * 0.4 - 0.2;
        // Make 25% of particles look like medical crosses
        this.isCross = Math.random() > 0.75;
        this.opacity = Math.random() * 0.25 + 0.05;
      }

      update() {
        this.x += this.speedX;
        this.y += this.speedY;

        // Reset if drifted offscreen
        if (this.x < -20 || this.x > canvas.width + 20 || this.y < -20 || this.y > canvas.height + 20) {
          this.reset();
        }
      }

      draw() {
        const baseColor = theme === 'dark' ? '56, 189, 248' : '14, 165, 233'; // Sky-400 / Medical Blue
        ctx.fillStyle = `rgba(${baseColor}, ${this.opacity})`;
        ctx.strokeStyle = `rgba(${baseColor}, ${this.opacity})`;
        
        if (this.isCross) {
          const size = this.size;
          ctx.beginPath();
          // Horizontal bar
          ctx.fillRect(this.x - size / 2, this.y - size / 6, size, size / 3);
          // Vertical bar
          ctx.fillRect(this.x - size / 6, this.y - size / 2, size / 3, size);
        } else {
          ctx.beginPath();
          ctx.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Initialize particles
    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    // Draw thin medical tech constellation connections between close nodes
    const drawConnections = () => {
      const maxDistance = 140;
      const baseColor = theme === 'dark' ? '56, 189, 248' : '14, 165, 233';
      
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < maxDistance) {
            // Stronger opacity the closer they are
            const alpha = (1 - dist / maxDistance) * 0.07;
            ctx.strokeStyle = `rgba(${baseColor}, ${alpha})`;
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Update and draw nodes
      particles.forEach((p) => {
        p.update();
        p.draw();
      });
      
      // Connect nodes dynamically
      if (!isMobile) {
        drawConnections();
      }

      animationFrameId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 -z-10 pointer-events-none transition-colors duration-300"
    />
  );
}
