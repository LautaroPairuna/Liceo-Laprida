"use client";

import { useEffect, useRef } from "react";

export function AmbientVideo({ src, poster }: { src: string; poster: string }) {
  const video = useRef<HTMLVideoElement>(null);

  // The reduced-motion preference and viewport only exist in the browser, so this runs after mount.
  // The file is not fetched (preload="none") until the video first enters the viewport.
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          element.play().catch(() => undefined);
        } else {
          element.pause();
        }
      },
      { rootMargin: "100px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <video ref={video} muted loop playsInline poster={poster} preload="none">
      <source src={src} type="video/mp4" />
    </video>
  );
}
