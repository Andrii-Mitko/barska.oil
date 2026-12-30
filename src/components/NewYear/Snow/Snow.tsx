"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Snowfall from "react-snowfall";
import { loadImages } from "./loadImages";

const REDUCE = "(prefers-reduced-motion: reduce)";
const DESKTOP = "(min-width: 768px)";
const FLAKES = ["/images/snow/flake-1.svg", "/images/snow/flake-2.svg"];

function subscribe(onChange: () => void) {
  const queries = [REDUCE, DESKTOP].map((q) => window.matchMedia(q));
  queries.forEach((m) => m.addEventListener("change", onChange));
  return () =>
    queries.forEach((m) => m.removeEventListener("change", onChange));
}

function getSnapshot() {
  if (window.matchMedia(REDUCE).matches) return 0;
  return window.matchMedia(DESKTOP).matches ? 120 : 50;
}

const getServerSnapshot = () => 0;

export default function Snow() {
  const count = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const [images, setImages] = useState<HTMLImageElement[]>([]);
  const isEnabled = count > 0;

  useEffect(() => {
    if (!isEnabled) return;

    let isActive = true;

    void loadImages(FLAKES).then((loaded) => {
      if (isActive) setImages(loaded);
    });

    return () => {
      isActive = false;
    };
  }, [isEnabled]);

  // Сніжинки не завантажилися — сайт просто без снігу
  if (!isEnabled || images.length === 0) return null;

  // Портал у body: снег не залежить від stacking context секцій
  return createPortal(
    <Snowfall
      snowflakeCount={count}
      images={images}
      radius={[6, 14]}
      speed={[0.5, 2.5]}
      wind={[-0.5, 2]}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 9999,
      }}
    />,
    document.body,
  );
}
