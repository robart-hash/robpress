"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Footprints } from "lucide-react";
import { recordMotionStep } from "./wellness-tracker";

type MotionConstructor = typeof DeviceMotionEvent & { requestPermission?: () => Promise<"granted" | "denied"> };
export function useStepCounter() {
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState("Motion counting is off.");
  const last = useRef(0);
  const baseline = useRef<number | null>(null);
  const armed = useRef(true);
  const start = useCallback(async () => {
    if (typeof DeviceMotionEvent === "undefined" || !window.isSecureContext) {
      setStatus("Motion sensing is unavailable here. Enter steps manually below.");
      return;
    }
    try {
      const motion = DeviceMotionEvent as MotionConstructor;
      if (motion.requestPermission && await motion.requestPermission() !== "granted") {
        setStatus("Motion permission was denied. Enter steps manually below.");
        return;
      }
      baseline.current = null;
      armed.current = true;
      last.current = 0;
      setStatus("Waiting for motion data…");
      setRunning(true);
    } catch {
      setStatus("Could not access motion. Enter steps manually below.");
    }
  }, []);
  const stop = useCallback(() => { setRunning(false); setStatus("Motion counting is off."); }, []);
  useEffect(() => {
    if (!running) return;
    let received = false;
    const timeout = window.setTimeout(() => {
      if (!received) {
        setRunning(false);
        setStatus("No motion sensor data received. Enter steps manually below.");
      }
    }, 4000);
    function handle(event: DeviceMotionEvent) {
      if (document.visibilityState !== "visible") return;
      const acceleration = event.accelerationIncludingGravity;
      if (!acceleration || acceleration.x == null || acceleration.y == null || acceleration.z == null) return;
      if (!received) { received = true; setStatus("Counting estimated steps while this page is visible."); }
      const magnitude = Math.hypot(acceleration.x, acceleration.y, acceleration.z);
      if (baseline.current === null) { baseline.current = magnitude; return; }
      baseline.current = baseline.current * 0.9 + magnitude * 0.1;
      const peak = magnitude - baseline.current;
      const now = performance.now();
      if (peak < 0.4) armed.current = true;
      if (peak > 1.2 && armed.current && now - last.current > 300) {
        armed.current = false;
        last.current = now;
        recordMotionStep();
      }
    }
    window.addEventListener("devicemotion", handle);
    return () => { window.clearTimeout(timeout); window.removeEventListener("devicemotion", handle); };
  }, [running]);
  return { running, status, start, stop };
}
export function StepCounter({ counter }: { counter: ReturnType<typeof useStepCounter> }) {
  return <section className="workout-surface tracker-form">
    <h2><Footprints size={20} /> Step counter</h2>
    <p>Use phone motion to estimate steps while this page is visible, or enter steps manually below.</p>
    <button className="workout-primary" onClick={counter.running ? counter.stop : counter.start}>{counter.running ? "Stop counting" : "Enable motion counting"}</button>
    <p role="status">{counter.status}</p>
  </section>;
}
