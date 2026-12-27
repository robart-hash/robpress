"use client";

import { useEffect, useState } from "react";

export function LocalClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => { window.clearTimeout(first); window.clearInterval(interval); };
  }, []);
  const day = now ? now.getDate() : "—";
  const month = now?.toLocaleDateString("en-GB", { month: "short" }) ?? "";
  const time = now ? [now.getHours(), now.getMinutes(), now.getSeconds()].map((part) => String(part).padStart(2, "0")) : ["--", "--", "--"];
  return <div className="date-pill local-clock"><div><strong><span className="clock-digit">{day}</span> {month}</strong><span className="clock-time">{time.join(":")}</span></div></div>;
}
