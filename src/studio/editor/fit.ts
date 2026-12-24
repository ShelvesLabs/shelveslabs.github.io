// "Fit to window": the scale that shows a whole screen in the canvas. Only the view shrinks; the
// screen is still laid out at its own width.
import { type RefObject, useLayoutEffect, useState } from "react";

/** The scale that fits `width` in `room`, never above 1. */
export function fitScale(width: number, room: number): number {
  return width > 0 && room > 0 ? Math.min(1, room / width) : 1;
}

interface Sizes {
  room: number;
  width: number;
  height: number;
}

type Box = RefObject<HTMLElement | null>;

/** The width around the frame and the frame's own size, before any scale, while `on`. */
function useSizes(on: boolean, around: Box, frame: Box): Sizes | undefined {
  const [sizes, setSizes] = useState<Sizes>();
  useLayoutEffect(() => {
    const outer = around.current;
    const inner = frame.current;
    if (!on || !outer || !inner) return;
    const read = () =>
      setSizes({ room: outer.clientWidth, width: inner.offsetWidth, height: inner.offsetHeight });
    read();
    const observer = new ResizeObserver(read);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [on, around, frame]);
  return on ? sizes : undefined;
}

/** The scale of the frame, and the height it takes at that scale when it is smaller. */
export function useFit(on: boolean, around: Box, frame: Box): { scale: number; height?: number } {
  const sizes = useSizes(on, around, frame);
  const scale = sizes ? fitScale(sizes.width, sizes.room) : 1;
  return sizes && scale < 1 ? { scale, height: sizes.height * scale } : { scale: 1 };
}
