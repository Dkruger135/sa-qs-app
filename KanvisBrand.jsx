import { useEffect } from "react";

export default function KanvisBrand() {
  useEffect(() => {
    let rafId = 0;

    function applyScroll() {
      rafId = 0;
      const progress = Math.min(1, Math.max(0, window.scrollY / 260));
      const heroOpacity = +(1 - progress).toFixed(3);
      const watermarkOpacity = +(progress * 0.12).toFixed(3);
      const rootStyle = document.documentElement.style;
      rootStyle.setProperty("--hero-opacity", String(heroOpacity));
      rootStyle.setProperty("--watermark-opacity", String(watermarkOpacity));
    }

    function handleScroll() {
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyScroll);
      }
    }

    applyScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return (
    <>
      <div className="kanvis-watermark" aria-hidden="true">
        <img src="/qsi.png" alt="" decoding="async" />
      </div>
      <header className="kanvis-hero">
        <img src="/qsi.png" alt="QSi — QS Intelligence" decoding="async" />
      </header>
    </>
  );
}
