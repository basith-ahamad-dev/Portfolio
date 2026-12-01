"use client";

import { useReducedMotion } from "framer-motion";
import type { ReactNode, Ref } from "react";
import { useEffect, useImperativeHandle, useRef, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

export type DrawingCursorHandle = {
  clear: () => void;
  toDataURL: (type?: string, quality?: number) => string;
};

export type DrawingCursorProps = {
  blend?: GlobalCompositeOperation;
  children?: ReactNode;
  className?: string;
  clearOnLeave?: boolean;
  /** A literal CSS colour: the canvas cannot read var(). */
  color?: string;
  decay?: number;
  /** Cover the viewport and follow the pointer anywhere on the page. */
  fullScreen?: boolean;
  lineWidth?: number;
  paused?: boolean;
  ref?: Ref<DrawingCursorHandle>;
  smoothing?: number;
  taper?: boolean;
};

type StrokePoint = { time: number; width: number; x: number; y: number };
type Stroke = { points: StrokePoint[] };

/** A brighter cut of the brand red: reads on both the dark and the light sections. */
const DEFAULT_COLOR = "#ff2a36";
const DEFAULT_LINE_WIDTH = 4;
const DEFAULT_DECAY = 500;
const DEFAULT_SMOOTHING = 0.5;
const MAX_DEVICE_PIXEL_RATIO = 2;
const STROKE_BREAK_MS = 120;
const MIN_WIDTH_FACTOR = 0.35;
const SPEED_TO_WIDTH_SCALE = 0.12;
const MAX_POINTS_PER_STROKE = 600;
const MAX_STROKES = 40;
const POINTER_QUERY = "(hover: hover) and (pointer: fine)";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const subscribePointer = (onChange: () => void) => {
  const mediaQuery = window.matchMedia(POINTER_QUERY);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
};

const getPointerCoordinates = (event: PointerEvent, rect: DOMRect): { x: number; y: number }[] => {
  const coalesced = typeof event.getCoalescedEvents === "function" ? event.getCoalescedEvents() : null;
  const events = coalesced && coalesced.length > 0 ? coalesced : [event];
  return events.map((e) => ({ x: e.clientX - rect.left, y: e.clientY - rect.top }));
};

const DrawingCursor = ({
  blend = "source-over",
  children,
  className,
  clearOnLeave = true,
  color = DEFAULT_COLOR,
  decay = DEFAULT_DECAY,
  fullScreen = false,
  lineWidth = DEFAULT_LINE_WIDTH,
  paused = false,
  ref,
  smoothing = DEFAULT_SMOOTHING,
  taper = true,
}: DrawingCursorProps) => {
  const shouldReduceMotion = useReducedMotion();
  const isPointerCapable = useSyncExternalStore(
    subscribePointer,
    () => window.matchMedia(POINTER_QUERY).matches,
    () => false,
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const sizeRef = useRef({ height: 0, width: 0 });

  const isMounted = isPointerCapable && !shouldReduceMotion;

  useImperativeHandle(
    ref,
    () => ({
      clear: () => {
        strokesRef.current = [];
        activeStrokeRef.current = null;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      },
      toDataURL: (type?: string, quality?: number) => canvasRef.current?.toDataURL(type, quality) ?? "",
    }),
    [],
  );

  useEffect(() => {
    if (!isMounted) return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!(container && canvas)) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sizeRef.current = { height: rect.height, width: rect.width };
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    let lastPointTime = 0;
    let raf = 0;

    const drawStroke = (stroke: Stroke, now: number) => {
      const { points } = stroke;
      if (points.length < 2) return;
      if (points.length === 2) {
        const [start, end] = points;
        const age = decay > 0 ? clamp(1 - (now - end.time) / decay, 0, 1) : 1;
        if (age <= 0) return;
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.globalAlpha = age;
        ctx.strokeStyle = color;
        ctx.lineWidth = end.width;
        ctx.stroke();
        return;
      }
      for (let i = 1; i < points.length - 1; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const next = points[i + 1];
        const age = decay > 0 ? clamp(1 - (now - curr.time) / decay, 0, 1) : 1;
        if (age <= 0) continue;
        const midPrevX = (prev.x + curr.x) / 2;
        const midPrevY = (prev.y + curr.y) / 2;
        const midNextX = (curr.x + next.x) / 2;
        const midNextY = (curr.y + next.y) / 2;
        const startX = prev.x + (midPrevX - prev.x) * smoothing;
        const startY = prev.y + (midPrevY - prev.y) * smoothing;
        const endX = next.x + (midNextX - next.x) * smoothing;
        const endY = next.y + (midNextY - next.y) * smoothing;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(curr.x, curr.y, endX, endY);
        ctx.globalAlpha = age;
        ctx.strokeStyle = color;
        ctx.lineWidth = curr.width;
        ctx.stroke();
      }
    };

    const draw = () => {
      raf = 0;
      const now = performance.now();
      const { width, height } = sizeRef.current;
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalCompositeOperation = blend;

      for (const stroke of strokesRef.current) {
        if (decay > 0) {
          while (stroke.points.length > 0 && now - stroke.points[0].time > decay) stroke.points.shift();
        }
        drawStroke(stroke, now);
      }

      strokesRef.current = strokesRef.current.filter((stroke) => stroke.points.length > 0);

      // the loop sleeps once the trail has faded, so an idle page costs nothing
      if (decay > 0 && strokesRef.current.length > 0) wake();
    };

    const wake = () => {
      if (!paused && !raf) raf = requestAnimationFrame(draw);
    };

    const pushPoint = (x: number, y: number, time: number) => {
      const isNewStroke =
        !activeStrokeRef.current ||
        !strokesRef.current.includes(activeStrokeRef.current) ||
        time - lastPointTime > STROKE_BREAK_MS;
      if (isNewStroke) {
        const stroke: Stroke = { points: [] };
        activeStrokeRef.current = stroke;
        strokesRef.current.push(stroke);
        if (strokesRef.current.length > MAX_STROKES) strokesRef.current.shift();
      }
      const stroke = activeStrokeRef.current;
      if (!stroke) return;
      const previous = stroke.points.at(-1);
      let width = lineWidth;
      if (taper && previous) {
        const dt = Math.max(1, time - previous.time);
        const speed = Math.hypot(x - previous.x, y - previous.y) / dt;
        width = lineWidth * clamp(1 - speed * SPEED_TO_WIDTH_SCALE, MIN_WIDTH_FACTOR, 1);
      }
      stroke.points.push({ time, width, x, y });
      if (stroke.points.length > MAX_POINTS_PER_STROKE) stroke.points.shift();
      lastPointTime = time;
    };

    const handlePointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      for (const point of getPointerCoordinates(event, rect)) pushPoint(point.x, point.y, performance.now());
      wake();
    };

    const handlePointerLeave = () => {
      activeStrokeRef.current = null;
      if (clearOnLeave) {
        strokesRef.current = [];
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    // the full-screen layer lets clicks through, so it listens on the page instead
    const moveTarget: HTMLElement | Window = fullScreen ? window : container;
    const leaveTarget = fullScreen ? document.documentElement : container;
    const onMove = handlePointerMove as EventListener;
    moveTarget.addEventListener("pointermove", onMove, { passive: true });
    leaveTarget.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    wake();

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      moveTarget.removeEventListener("pointermove", onMove);
      leaveTarget.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [blend, clearOnLeave, color, decay, fullScreen, isMounted, lineWidth, paused, smoothing, taper]);

  return (
    <div
      className={cn(fullScreen ? "pointer-events-none fixed inset-0 z-[95]" : "relative", className)}
      ref={containerRef}
    >
      {children}
      {isMounted ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <canvas className="h-full w-full" ref={canvasRef} />
        </div>
      ) : null}
    </div>
  );
};

export default DrawingCursor;
