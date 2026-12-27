"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import { PhotoCollage } from "./photo-collage";
import { WelcomeExperience } from "./welcome-experience";
import { LocalClock } from "./local-clock";
import { WorkoutOverview } from "./workout-overview";
import { MusicPlayer } from "./music-player";
import { DashboardOnboarding, defaultPreferences, getPreferencesSnapshot, getServerPreferencesSnapshot, readPreferences, subscribePreferences, writePreferences, type Preferences } from "./dashboard-onboarding";
import {
  Activity,
  Apple,
  ArrowUpRight,
  Bell,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  Droplets,
  Dumbbell,
  Flame,
  Home,
  Menu,
  Plus,
  Search,
  Sparkles,
  Send,
  Settings,
  TrendingUp,
  Utensils,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  ComposedChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Reminder = {
  id: number;
  title: string;
  detail: string;
  time: string;
  icon: LucideIcon;
  tone: "blue" | "orange" | "purple" | "green";
  done: boolean;
};

type Message = { role: "user" | "assistant"; text: string };

type ChartPoint = { day: string; minutes: number };

const navigation: { label: string; icon: LucideIcon }[] = [
  { label: "Dashboard", icon: Home },
  { label: "Workouts", icon: Dumbbell },
  { label: "Nutrition", icon: Apple },
  { label: "Progress", icon: TrendingUp },
  { label: "Reminders", icon: Bell },
];

const initialReminders: Reminder[] = [
  {
    id: 1,
    title: "Drink water",
    detail: "",
    time: "12:00 PM",
    icon: Droplets,
    tone: "blue",
    done: true,
  },
  {
    id: 2,
    title: "Lunch",
    detail: "",
    time: "1:30 PM",
    icon: Utensils,
    tone: "orange",
    done: false,
  },
  {
    id: 3,
    title: "Workout",
    detail: "",
    time: "6:00 PM",
    icon: Dumbbell,
    tone: "purple",
    done: false,
  },
];

const chartData: Record<string, ChartPoint[]> = {
  "7D": [
    { day: "Mon", minutes: 28 },
    { day: "Tue", minutes: 42 },
    { day: "Wed", minutes: 35 },
    { day: "Thu", minutes: 54 },
    { day: "Fri", minutes: 31 },
    { day: "Sat", minutes: 68 },
    { day: "Sun", minutes: 45 },
  ],
  "30D": [
    { day: "W1", minutes: 42 },
    { day: "W2", minutes: 55 },
    { day: "W3", minutes: 38 },
    { day: "W4", minutes: 68 },
  ],
  "90D": [
    { day: "Oct", minutes: 35 },
    { day: "Nov", minutes: 48 },
    { day: "Dec", minutes: 64 },
  ],
};

const metricCards = [
  {
    title: "Calories",
    value: "1,250",
    unit: "kcal",
    target: "2,000 kcal",
    remaining: "750 left",
    percent: 62.5,
    icon: Flame,
    tone: "orange",
    helper: "",
  },
  {
    title: "Water",
    value: "1.5",
    unit: "L",
    target: "2.5 L",
    remaining: "1L left",
    percent: 60,
    icon: Droplets,
    tone: "blue",
    helper: "",
  },
  {
    title: "Activity",
    value: "35",
    unit: "min",
    target: "60 min",
    remaining: "25m left",
    percent: 58,
    icon: Activity,
    tone: "green",
    helper: "",
  },
  {
    title: "Protein",
    value: "65",
    unit: "g",
    target: "120 g",
    remaining: "55g left",
    percent: 54,
    icon: Zap,
    tone: "purple",
    helper: "",
  },
];

function getAssistantReply(question: string) {
  const value = question.toLowerCase();
  if (value.includes("protein")) {
    return "Protein supports muscle repair. Try eggs, dairy, beans, lentils, tofu or fish.";
  }
  if (value.includes("water") || value.includes("hydration")) {
    return "Drink regularly through the day. Adjust for heat, activity and thirst.";
  }
  if (value.includes("weight") || value.includes("fat loss") || value.includes("lose weight")) {
    return "Build steady habits with balanced meals, movement and sleep. Avoid crash diets.";
  }
  if (value.includes("workout") || value.includes("exercise")) {
    return "Start with simple movements and good form. Increase effort gradually and allow recovery.";
  }
  return "Ask about food, workouts, recovery or healthy habits.";
}

function ProgressBar({ percent, tone }: { percent: number; tone: string }) {
  return (
    <div className={`progress-track progress-${tone}`}>
      <span style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
    </div>
  );
}

export default function DashboardPage() {
  const [activeNav, setActiveNav] = useState("Dashboard");
  const savedPreferences = useSyncExternalStore(subscribePreferences, getPreferencesSnapshot, getServerPreferencesSnapshot);
  const preferences = readPreferences(savedPreferences ?? "") ?? defaultPreferences;
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [previewWelcome, setPreviewWelcome] = useState(false);
  const [period, setPeriod] = useState("7D");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [ringActive, setRingActive] = useState(false);
  const [reminders, setReminders] = useState(initialReminders);
  const [showReminderForm, setShowReminderForm] = useState(false);
  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderTime, setReminderTime] = useState("4:00 PM");
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [notice, setNotice] = useState("");
  const [aiOpen, setAiOpen] = useState(false);
  const [aiTop, setAiTop] = useState<number | null>(null);
  const drag = useRef<{ y: number; top: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const homeRef = useRef<HTMLDivElement>(null);

  function finishOnboarding(next: Preferences | null) {
    if (next || savedPreferences === null) writePreferences(JSON.stringify(next ?? { dismissed: true }));
    if (next && activeNav === "Settings") setActiveNav("Dashboard");
    setShowOnboarding(false);
  }

  const orderedMetrics = [...metricCards].sort((a, b) => Number(b.title === preferences.focus) - Number(a.title === preferences.focus));

  useEffect(() => {
    const home = homeRef.current;
    if (!home || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const elements = home.querySelectorAll<HTMLElement>('[data-reveal]');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove('reveal-pending');
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    elements.forEach((element) => {
      // Keep initially visible content available while the observer starts.
      if (element.getBoundingClientRect().top > window.innerHeight) element.classList.add('reveal-pending');
      observer.observe(element);
    });
    return () => {
      observer.disconnect();
      elements.forEach((element) => element.classList.remove('reveal-pending', 'is-revealed'));
    };
  }, [activeNav]);

  const completedReminders = useMemo(
    () => reminders.filter((reminder) => reminder.done).length,
    [reminders],
  );

  // Demo step counts retain the original chart's relative bar heights.
  const chart = chartData[period].map(({ day, minutes }) => ({ day, steps: minutes * 100 }));
  const totalSteps = chart.reduce((sum, point) => sum + point.steps, 0);
  const stepAxisMax = Math.ceil(Math.max(preferences.stepGoal, ...chart.map((point) => point.steps)) / 1000) * 1000;
  const stepTicks = Array.from({ length: stepAxisMax / 1000 }, (_, index) => (index + 1) * 1000);
  const selectedPoint = chart.find((point) => point.day === selectedDay);

  function toggleReminder(id: number) {
    setReminders((current) =>
      current.map((reminder) =>
        reminder.id === id ? { ...reminder, done: !reminder.done } : reminder,
      ),
    );
  }

  function addReminder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = reminderTitle.trim();
    if (!title) return;
    setReminders((current) => [
      ...current,
      {
        id: Date.now(),
        title,
        detail: "",
        time: reminderTime,
        icon: Bell,
        tone: "purple",
        done: false,
      },
    ]);
    setReminderTitle("");
    setShowReminderForm(false);
    setNotice("Reminder added");
    window.setTimeout(() => setNotice(""), 2800);
  }

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = chatInput.trim();
    if (!question) return;
    setMessages((current) => [
      ...current,
      { role: "user", text: question },
      { role: "assistant", text: getAssistantReply(question) },
    ]);
    setChatInput("");
  }

  function showComingSoon(label: string) {
    setActiveNav(label);
    setShowMobileNav(false);
  }

  return (
    <main className="app-shell">
      {activeNav === "Dashboard" && <div className="side-motto">
        {["I'd", "rather", "collapse", "chasing", "greatness", "than", "stand", "comfortably", "in", "mediocrity"].map((word, index) => (
          <span key={index}>{index === 0 ? <>I<span className="motto-punctuation">&apos;</span>d</> : word}{index < 9 && <span className="motto-space"> </span>}</span>
        ))}<span className="motto-punctuation">.</span>
      </div>}
      <aside className={`sidebar ${showMobileNav ? "sidebar-open" : ""}`}>
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">
            <svg width="25" height="25" viewBox="0 0 25 25" fill="currentColor">
              <path d="M7 4h5L7 21H2z M15 4h5l-5 17h-5z M22 4h2l-5 17h-2z" />
            </svg>
          </div>
          <div>
            <div className="brand-name">Rob<span>Press</span></div>
          </div>
          <button className="icon-button mobile-close" aria-label="Close menu" onClick={() => setShowMobileNav(false)}><X size={19} /></button>
        </div>

        <div className="sidebar-label">MENU</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={`nav-item ${activeNav === item.label ? "active" : ""}`}
                key={item.label}
                aria-current={activeNav === item.label ? "page" : undefined}
                onClick={() => showComingSoon(item.label)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
                {item.label === "Reminders" && <span className="nav-count">{reminders.length}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-label tools-label">MORE</div>
        <nav className="main-nav" aria-label="Preferences">
          <button className={`nav-item ${activeNav === "Settings" ? "active" : ""}`} onClick={() => showComingSoon("Settings")}><Settings size={19} /><span>Settings</span></button>
          <button className={`nav-item ${activeNav === "Help" ? "active" : ""}`} onClick={() => showComingSoon("Help")}><CircleHelp size={19} /><span>Help</span></button>
        </nav>

        <div className="sidebar-spacer" />
      </aside>

      {showMobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setShowMobileNav(false)} />}

      <section className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" aria-label="Open menu" onClick={() => setShowMobileNav(true)}><Menu size={21} /></button>
            <div className="breadcrumb"><strong>{activeNav}</strong></div>
          </div>
          <div className="topbar-actions">
            <MusicPlayer />
            <label className="search-box"><Search size={17} /><input aria-label="Search RobPress" placeholder="Search" /><kbd>⌘ K</kbd></label>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => setActiveNav("Reminders")}><Bell size={19} /><i /></button>
            <button className="top-avatar" aria-label="Open profile" onClick={() => setActiveNav("Settings")}>R</button>
          </div>
        </header>

        {activeNav === "Dashboard" ? (
          <div className="page-content dashboard-home" ref={homeRef}>
            <div className="welcome-row">
              <div>
                <h1>Welcome</h1>
              </div>
              <LocalClock />
            </div>

            <section className="hero-banner">
              <div className="hero-copy">
                <h2><span>Together we</span>{" "}<span>Hit Hard</span></h2>
              </div>
              <PhotoCollage placement="hero" />
            </section>

            <div className="section-heading metrics-heading">
              <div><h2>Daily stats</h2></div>
            </div>

            <section className="metrics-grid" aria-label="Daily health statistics" data-reveal>
              {orderedMetrics.map((metric) => {
                return (
                  <article className={`metric-card metric-${metric.tone}`} key={metric.title} tabIndex={metric.title === "Activity" ? undefined : 0}>
                    {metric.title === "Activity" && <button className="metric-open" aria-label="Open workout overview" onClick={() => setActiveNav("Workouts")} />}
                    <span className="metric-photo" aria-hidden="true">
                      <Image src={`/metric-${metric.title.toLowerCase()}.webp`} alt="" width={640} height={480} unoptimized />
                    </span>
                    <div className="metric-label">{metric.title}</div>
                    <div className="metric-value">{metric.value}<span>{metric.unit}</span></div>
                    <div className="metric-target">{metric.target}</div>
                    <ProgressBar percent={metric.percent} tone={metric.tone} />
                    <div className="metric-footer"><strong>{metric.remaining}</strong></div>
                  </article>
                );
              })}
            </section>

            <div className="content-grid">
              <div className="left-column">
                <section className="panel activity-panel" data-reveal>
                  <div className="panel-heading">
                    <div><h2>Total Steps</h2></div>
                    <div className="period-tabs" role="group" aria-label="Steps chart range">
                      {Object.keys(chartData).map((item) => <button key={item} aria-pressed={period === item} className={period === item ? "selected" : ""} onClick={() => { setPeriod(item); setSelectedDay(null); }}>{item}</button>)}
                    </div>
                  </div>
                  <div className="activity-summary"><strong>{totalSteps.toLocaleString("en-US")}</strong><span className="trend-up"><ArrowUpRight size={14} /> 12.8%</span></div>
                  <div className="chart-wrap">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={chart} margin={{ top: 14, right: 8, left: 0, bottom: 0 }} barCategoryGap="34%"
                        onClick={(event) => { if (event.activeLabel != null) setSelectedDay(String(event.activeLabel)); }}>
                        <CartesianGrid vertical={false} stroke="rgba(197, 207, 185, .15)" strokeDasharray="3 5" />
                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#a6ad9b", fontSize: 11 }} dy={10} />
                        <YAxis domain={[0, stepAxisMax]} ticks={stepTicks} width={44} axisLine={false} tickLine={false} interval={0} tick={{ fill: "#a6ad9b", fontSize: 10 }} tickFormatter={(value: number) => `${value / 1000}k`} />
                        <Tooltip cursor={{ stroke: "#a7b875", strokeDasharray: "3 3" }} content={({ active, payload, label }) => {
                          if (!active || !payload?.length) return null;
                          const steps = Number(payload[0].value);
                          return <div className="steps-tooltip"><strong>{label}</strong><span>{steps.toLocaleString("en-US")} steps</span><span>{Math.round(steps * 0.04)} kcal est.</span></div>;
                        }} />
                        <Line type="linear" dataKey="steps" stroke="#c7f36b" strokeWidth={2} dot={{ r: 4, fill: "#c7f36b", stroke: "#252a20", strokeWidth: 2 }} activeDot={{ r: 6 }} tooltipType="none" />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="steps-days" aria-label="Select chart day">
                    {chart.map((point) => <button key={point.day} aria-pressed={selectedDay === point.day} onClick={() => setSelectedDay(point.day)}>{point.day}</button>)}
                  </div>
                  {selectedPoint && <div className="steps-selection" aria-live="polite"><strong>{selectedPoint.day}</strong><span>{selectedPoint.steps.toLocaleString("en-US")} steps</span><span>{Math.round(selectedPoint.steps * 0.04)} kcal est.</span></div>}
                  <div className="chart-legend"><span><i /> Steps</span><span>Goal {preferences.stepGoal.toLocaleString("en-US")}</span></div>
                </section>

                <section className="panel nutrition-panel" data-reveal>
                  <div className="panel-heading">
                    <div><h2>Nutrition</h2></div>
                    <button className="text-link" onClick={() => setActiveNav("Nutrition")}>Details <ChevronRight size={15} /></button>
                  </div>
                  <div className="nutrition-photo" aria-hidden="true">
                    <Image src="/nutrition-banner.webp" alt="" width={1200} height={800} unoptimized />
                  </div>
                  <div className="nutrition-content">
                    <div className="nutrition-ring-wrap">
                      <div className={`nutrition-ring-target ${ringActive ? "ring-active" : ""}`} tabIndex={0} role="img" aria-label="1,250 calories logged"
                        onPointerEnter={() => setRingActive(true)} onPointerLeave={() => setRingActive(false)}
                        onPointerDown={() => setRingActive(true)} onPointerUp={(event) => { if (event.pointerType !== "mouse") setRingActive(false); }}
                        onPointerCancel={() => setRingActive(false)} onBlur={() => setRingActive(false)}>
                        <div className="nutrition-ring" aria-hidden="true"><span className="nutrition-ring-text"><strong>1,250</strong><span>kcal</span></span></div>
                      </div>
                      <div className="ring-caption">750 left</div>
                    </div>
                    <div className="macro-list">
                      <div className="macro-row"><div className="macro-heading"><span><i className="macro-dot protein-dot" /> Protein</span><strong>65g <small>/ 120g</small></strong></div><ProgressBar percent={54} tone="purple" /></div>
                      <div className="macro-row"><div className="macro-heading"><span><i className="macro-dot carbs-dot" /> Carbs</span><strong>140g <small>/ 220g</small></strong></div><ProgressBar percent={64} tone="orange" /></div>
                      <div className="macro-row"><div className="macro-heading"><span><i className="macro-dot fats-dot" /> Fats</span><strong>42g <small>/ 65g</small></strong></div><ProgressBar percent={65} tone="blue" /></div>
                    </div>
                  </div>
                  <button className="log-meal-button" onClick={() => setNotice("Coming soon") }><Plus size={16} /> Add meal</button>
                </section>
              </div>

              <div className="right-column">
                <section className="panel reminders-panel" data-reveal>
                  <div className="panel-heading reminder-heading">
                    <div><h2>Reminders</h2></div>
                    <button className="add-reminder-button" aria-label="Add reminder" onClick={() => setShowReminderForm((value) => !value)}><Plus size={18} /></button>
                  </div>
                  <div className="reminder-progress"><div className="reminder-progress-track"><span style={{ width: `${reminders.length ? (completedReminders / reminders.length) * 100 : 0}%` }} /></div><span>{completedReminders}/{reminders.length}</span></div>
                  {showReminderForm && (
                    <form className="add-reminder-form" onSubmit={addReminder}>
                      <label htmlFor="reminder-title">Reminder</label>
                      <input id="reminder-title" value={reminderTitle} onChange={(event) => setReminderTitle(event.target.value)} placeholder="Go for a walk" maxLength={60} required />
                      <div className="add-reminder-form-bottom"><input aria-label="Reminder time" value={reminderTime} onChange={(event) => setReminderTime(event.target.value)} maxLength={20} /><button type="submit">Add</button></div>
                    </form>
                  )}
                  <div className="reminder-list">
                    {reminders.map((reminder) => {
                      const Icon = reminder.icon;
                      return (
                        <div className={`reminder-item ${reminder.done ? "reminder-done" : ""}`} key={reminder.id}>
                          <div className={`reminder-icon tone-${reminder.tone}`}><Icon size={17} /></div>
                          <div className="reminder-copy"><strong>{reminder.title}</strong><small><Clock3 size={12} /> {reminder.time}</small></div>
                          <button className={`reminder-check ${reminder.done ? "checked" : ""}`} aria-label={reminder.done ? `Mark ${reminder.title} not done` : `Mark ${reminder.title} done`} onClick={() => toggleReminder(reminder.id)}>{reminder.done && <Check size={14} />}</button>
                        </div>
                      );
                    })}
                    {reminders.length === 0 && <div className="empty-reminders">No reminders</div>}
                  </div>
                  <button className="view-reminders-link" onClick={() => setActiveNav("Reminders")}>All reminders <ChevronRight size={15} /></button>
                </section>

                <section className="quick-actions-panel" data-reveal>
                  <div className="quick-title">Quick actions</div>
                  <button onClick={() => setActiveNav("Workouts")}><span className="quick-icon quick-purple"><Dumbbell size={16} /></span><span>Workout</span><ChevronRight size={15} /></button>
                  <button onClick={() => setActiveNav("Nutrition")}><span className="quick-icon quick-orange"><Apple size={16} /></span><span>Meal</span><ChevronRight size={15} /></button>
                  <button onClick={() => { setActiveNav("Dashboard"); setShowReminderForm(true); }}><span className="quick-icon quick-blue"><Bell size={16} /></span><span>Reminder</span><ChevronRight size={15} /></button>
                </section>
              </div>
            </div>
            <footer className="dashboard-footer">
              <span>© RobPress</span>
              <a href="https://www.instagram.com/heysiri__07/" target="_blank" rel="noopener noreferrer">
                <ArrowUpRight size={15} aria-hidden="true" /> Contact · @heysiri__07
              </a>
            </footer>
          </div>
        ) : activeNav === "Workouts" ? (
          <WorkoutOverview onDashboard={() => setActiveNav("Dashboard")} />
        ) : (
          <div className="coming-soon-wrap view-enter" key={activeNav}>
            <div className="coming-soon-card">
              <div className="coming-icon"><Sparkles size={25} /></div>
              <h1>{activeNav}</h1>
              {activeNav === "Settings" ? <>
                <p>Goal · {preferences.goal}<br />First stat · {preferences.focus}<br />Daily steps · {preferences.stepGoal.toLocaleString("en-US")}</p>
                <button className="hero-button" onClick={() => setShowOnboarding(true)}>Personalize dashboard</button>
                <button className="hero-button" onClick={() => setPreviewWelcome(true)}>Preview welcome flow</button>
              </> : <p>Coming soon</p>}
              <button className="hero-button" onClick={() => setActiveNav("Dashboard")}><Home size={16} /> Dashboard</button>
            </div>
          </div>
        )}
      </section>

      <WelcomeExperience preview={previewWelcome} onClose={() => setPreviewWelcome(false)} />
      {showOnboarding && <DashboardOnboarding preferences={preferences} onSave={finishOnboarding} onSkip={() => finishOnboarding(null)} />}

      <button
        className="ai-fab"
        style={aiTop === null ? undefined : { top: aiTop, bottom: "auto" }}
        aria-label="RobPress AI chat"
        aria-expanded={aiOpen}
        onPointerDown={(event) => {
          drag.current = { y: event.clientY, top: event.currentTarget.getBoundingClientRect().top, moved: false };
          suppressClick.current = false;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start) return;
          const delta = event.clientY - start.y;
          if (Math.abs(delta) > 5) start.moved = true;
          if (start.moved) {
            suppressClick.current = true;
            setAiTop(Math.max(8, Math.min(window.innerHeight - 64, start.top + delta)));
          }
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; suppressClick.current = true; }}
        onClick={() => {
          if (suppressClick.current) { suppressClick.current = false; return; }
          setAiOpen((open) => !open);
        }}
      ><Sparkles size={22} /></button>
      {aiOpen && <section className="ai-panel ai-popup" aria-label="RobPress AI chat" style={aiTop === null ? undefined : { top: `clamp(12px, ${aiTop - 300}px, calc(100dvh - 330px))`, bottom: "auto" }}>
        <div className="ai-topline"><div className="ai-brand-icon"><Sparkles size={18} /></div><span>RobPress AI</span><span className="preview-label">PREVIEW</span><button className="ai-close" aria-label="Close AI chat" onClick={() => setAiOpen(false)}><X size={18} /></button></div>
        <h2>Ask away.</h2>
        <div className="ai-suggestions">
          <button onClick={() => setChatInput("How can I add more protein to my meals?")}>Protein</button>
          <button onClick={() => setChatInput("How should a beginner start working out?")}>Workout</button>
        </div>
        {messages.length > 0 && <div className="chat-preview">{messages.slice(-4).map((message, index) => <div className={`chat-line ${message.role}`} key={`${index}-${message.text.slice(0, 12)}`}>{message.text}</div>)}</div>}
        <form className="ai-input-row" onSubmit={sendMessage}>
          <input aria-label="Ask RobPress AI" placeholder="Ask RobPress" value={chatInput} onChange={(event) => setChatInput(event.target.value)} />
          <button aria-label="Send message" type="submit"><Send size={16} /></button>
        </form>
      </section>}

      {notice && <div className="toast-message"><Check size={16} /> {notice}<button aria-label="Dismiss notification" onClick={() => setNotice("")}><X size={15} /></button></div>}
    </main>
  );
}
