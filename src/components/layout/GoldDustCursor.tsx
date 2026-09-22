import { useEffect, useRef } from 'react';
import { useCoarsePointer, usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

interface DustParticle {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  life: number;
}

const MAX_DUST = 48;

function GoldDustCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles: DustParticle[] = [];
    let rafId = 0;
    let running = true;

    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };
    resize();

    const stop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const frame = () => {
      rafId = 0;
      if (!running || document.hidden) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const particle = particles[i];
        particle.x += particle.speedX;
        particle.y += particle.speedY;
        particle.life -= 0.02;
        particle.size *= 0.95;
        if (particle.life <= 0 || particle.size < 0.3) {
          particles.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 215, 0, ${particle.life})`;
        ctx.fill();
      }
      if (particles.length > 0) {
        rafId = requestAnimationFrame(frame);
      }
    };

    const kick = () => {
      if (!running || document.hidden || rafId || particles.length === 0) return;
      rafId = requestAnimationFrame(frame);
    };

    const onMouseMove = (event: MouseEvent) => {
      if (document.hidden) return;
      for (let i = 0; i < 3; i++) {
        particles.push({
          x: event.clientX,
          y: event.clientY,
          size: Math.random() * 3 + 1,
          speedX: Math.random() * 2 - 1,
          speedY: Math.random() * 2 - 1,
          life: 1,
        });
      }
      if (particles.length > MAX_DUST) {
        particles.splice(0, particles.length - MAX_DUST);
      }
      kick();
    };

    const onVisibility = () => {
      if (document.hidden) {
        stop();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }
      kick();
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      running = false;
      stop();
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-50" aria-hidden="true" />;
}

export function GoldDustCursor() {
  const reducedMotion = usePrefersReducedMotion();
  const coarsePointer = useCoarsePointer();
  if (reducedMotion || coarsePointer) return null;
  return <GoldDustCanvas />;
}
