import { useLayoutEffect, useRef, useState } from 'react';

/** Fit the regulation table while avoiding rotation jumps when dock content changes. */
export default function useTableViewport() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0, rotated: false });
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize(old => {
        // Keep the previous direction near a square stage, e.g. after showing playback.
        const rotated = height > width * 1.1 ? true : height < width * .9 ? false : old.rotated;
        return old.width === width && old.height === height && old.rotated === rotated ? old : { width, height, rotated };
      });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const { rotated } = size;
  const width = Math.max(0, Math.min(rotated ? size.height : size.width, (rotated ? size.width : size.height) * 1130 / 630));
  return { ref, rotated, style: { width, height: width * 630 / 1130, transform: `translate(-50%, -50%) rotate(${rotated ? 90 : 0}deg)` } };
}
