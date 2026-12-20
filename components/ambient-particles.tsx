"use client";

import { useEffect, useRef } from "react";

export type ParticleKind = "none" | "stars" | "snow" | "rain" | "dust";

type Particle = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
};

/**
 * Lightweight ambient canvas overlay for guns.lol-style backgrounds.
 * Respects prefers-reduced-motion and renders nothing when kind === "none".
 */
export function AmbientParticles({
  kind,
  accent = "#bb9aff",
  contained = false,
}: {
  kind: ParticleKind;
  accent?: string;
  contained?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (kind === "none") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let raf = 0;
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];

    function resize() {
      if (!canvas) return;
      const parent = contained ? canvas.parentElement : null;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count =
        kind === "rain" ? 75 : kind === "snow" ? 55 : kind === "stars" ? 65 : 40;
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r:
          kind === "rain"
            ? 10 + Math.random() * 14
            : kind === "snow"
              ? 1.5 + Math.random() * 2.5
              : kind === "stars"
                ? 1 + Math.random() * 1.8
                : 1.5 + Math.random() * 2.5,
        vx:
          kind === "rain"
            ? -1.2
            : kind === "snow"
              ? -0.35 + Math.random() * 0.7
              : kind === "dust"
                ? -0.25 + Math.random() * 0.5
                : 0,
        vy:
          kind === "rain"
            ? 8 + Math.random() * 6
            : kind === "snow"
              ? 0.6 + Math.random() * 1.1
              : kind === "dust"
                ? -0.15 - Math.random() * 0.25
                : 0,
        alpha: 0.25 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2,
      }));
    }

    function draw(time: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;

        if (kind === "rain") {
          ctx.strokeStyle = `rgba(200, 215, 255, ${p.alpha * 0.55})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.6, p.y + p.r);
          ctx.stroke();
          if (p.y > height + 20) {
            p.y = -20;
            p.x = Math.random() * width;
          }
          if (p.x < -20) p.x = width + 10;
        } else if (kind === "snow") {
          p.x += Math.sin(time * 0.001 + p.phase) * 0.25;
          ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha * 0.85})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          if (p.y > height + 10) {
            p.y = -10;
            p.x = Math.random() * width;
          }
        } else if (kind === "stars") {
          const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.0012 + p.phase));
          ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha * twinkle})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (kind === "dust") {
          p.x += Math.sin(time * 0.0006 + p.phase) * 0.18;
          ctx.fillStyle = accent;
          ctx.globalAlpha = p.alpha * 0.55;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
        }
      }

      raf = window.requestAnimationFrame(draw);
    }

    resize();
    raf = window.requestAnimationFrame(draw);
    window.addEventListener("resize", resize);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [kind, accent, contained]);

  if (kind === "none") return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={contained ? "bio-particles is-contained" : "bio-particles"}
    />
  );
}
