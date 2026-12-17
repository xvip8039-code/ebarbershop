import React, { useEffect, useRef } from "react";
import { useApp } from "../context/AppContext";

export default function NewYearOverlay() {
  const { newYear } = useApp();
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!newYear) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const count = Math.min(90, Math.floor(width / 16));
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 3.5,
      speedY: 0.7 + Math.random() * 1.6,
      speedX: (Math.random() - 0.5) * 0.7,
      alpha: 0.4 + Math.random() * 0.55,
      isGold: Math.random() < 0.22,
    }));

    let rafId;
    function draw() {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.y += f.speedY;
        f.x += f.speedX + Math.sin(f.y * 0.015) * 0.35;

        if (f.y > height + 10) {
          f.y = -10;
          f.x = Math.random() * width;
        }
        if (f.x > width + 10) f.x = -10;
        if (f.x < -10) f.x = width + 10;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.isGold
          ? `rgba(245, 200, 100, ${f.alpha})`
          : `rgba(255, 255, 255, ${f.alpha})`;
        ctx.fill();
      }
      rafId = requestAnimationFrame(draw);
    }

    draw();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, [newYear]);

  if (!newYear) return null;

  const lights = Array.from({ length: 24 }, (_, i) => i);

  return (
    <>
      <div className="ny-garland" aria-hidden="true">
        {lights.map((i) => (
          <span key={i} className={`ny-bulb ny-bulb-${i % 4}`} style={{ animationDelay: `${(i % 4) * 0.35}s` }} />
        ))}
      </div>
      <canvas ref={canvasRef} className="ny-snow-canvas" aria-hidden="true" />
    </>
  );
}
