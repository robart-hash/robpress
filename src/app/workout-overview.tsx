"use client";

import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { Activity, ArrowLeft, Dumbbell, Footprints, Plus, Scale, Wind } from "lucide-react";

type Category = "Strength" | "Cardio" | "Mobility";
type WorkoutLog = { id: number; exercise: string; category: Category; weight: number; reps: number; sets: number; minutes: number; date: string };
type WeightLog = { id: number; weight: number; date: string };
type Tracker = { workouts: WorkoutLog[]; weights: WeightLog[] };
const exercises: Record<Category, string[]> = {
  Strength: ["Squats", "Push-ups", "Dumbbell rows", "Shoulder press", "Biceps curls", "Plank"],
  Cardio: ["Brisk walk", "Running", "Cycling", "Cardio intervals"],
  Mobility: ["Hip rotations", "Shoulder circles", "Hamstring stretch", "Mobility reset"],
};
const categories = ["Strength", "Cardio", "Mobility"] as const;
const icons = { Strength: Dumbbell, Cardio: Footprints, Mobility: Wind };
const empty: Tracker = { workouts: [], weights: [] };
const storageKey = "robpress-tracker-v1";
const eventName = "robpress-tracker-change";
let memory = "";
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(eventName, listener);
  return () => { window.removeEventListener("storage", listener); window.removeEventListener(eventName, listener); };
}
function snapshot() {
  try { return localStorage.getItem(storageKey) ?? memory; } catch { return memory; }
}
function save(data: Tracker) {
  memory = JSON.stringify(data);
  try { localStorage.setItem(storageKey, memory); } catch { /* Keep the current session in memory. */ }
  window.dispatchEvent(new Event(eventName));
}
function parse(raw: string): Tracker {
  try {
    const data = JSON.parse(raw);
    return Array.isArray(data.workouts) && Array.isArray(data.weights) ? data : empty;
  } catch { return empty; }
}
const serverSnapshot = () => "";
function today() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function WorkoutOverview({ onDashboard }: { onDashboard: () => void }) {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const data = useMemo(() => parse(raw), [raw]);
  const [category, setCategory] = useState<Category>("Strength");
  const [exercise, setExercise] = useState("");
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("10");
  const [sets, setSets] = useState("3");
  const [minutes, setMinutes] = useState("20");
  const [bodyWeight, setBodyWeight] = useState("");
  const [filter, setFilter] = useState<"All" | Category>("All");
  const [message, setMessage] = useState("");
  const latestWeight = data.weights[0];
  const visible = data.workouts.filter((entry) => filter === "All" || entry.category === filter);
  function logWorkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!exercise.trim()) return;
    const entry: WorkoutLog = { id: Date.now(), exercise: exercise.trim(), category, weight: category === "Strength" ? Number(weight || 0) : 0, reps: category === "Strength" ? Number(reps) : 0, sets: category === "Strength" ? Number(sets) : 0, minutes: category === "Strength" ? 0 : Number(minutes), date: today() };
    save({ ...data, workouts: [entry, ...data.workouts] });
    setExercise("");
    setMessage("Workout logged.");
  }
  function logWeight(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!Number(bodyWeight)) return;
    save({ ...data, weights: [{ id: Date.now(), weight: Number(bodyWeight), date: today() }, ...data.weights] });
    setBodyWeight("");
    setMessage("Body weight saved.");
  }
  return <div className="page-content workout-page">
    <button className="workout-back" onClick={onDashboard}><ArrowLeft size={16} /> Dashboard</button>
    <header className="workout-hero">
      <div><span className="workout-kicker"><Activity size={15} /> Training tracker</span><h1>Workouts</h1><p>Track exercises and body weight in one place.</p></div>
      <div className="workout-hero-art" aria-hidden="true"><Dumbbell size={60} strokeWidth={1.3} /></div>
    </header>
    <div className="workout-stats">
      <div><span>Exercises logged</span><strong>{data.workouts.length}</strong></div>
      <div><span>Total sets</span><strong>{data.workouts.reduce((sum, entry) => sum + entry.sets, 0)}</strong></div>
      <div><span>Body weight</span><strong>{latestWeight ? `${latestWeight.weight} kg` : "—"}</strong></div>
    </div>
    <div className="tracker-layout">
      <section className="workout-surface tracker-form">
        <h2>Log exercise</h2>
        <div className="workout-filters">{categories.map((item) => {
          const Icon = icons[item];
          return <button key={item} aria-pressed={category === item} onClick={() => { setCategory(item); setExercise(""); }}><Icon size={16} /> {item}</button>;
        })}</div>
        <form onSubmit={logWorkout}>
          <label>Exercise<input value={exercise} onChange={(e) => setExercise(e.target.value)} list="exercise-options" placeholder="Choose or enter an exercise" maxLength={70} required /></label>
          <datalist id="exercise-options">{exercises[category].map((name) => <option key={name} value={name} />)}</datalist>
          {category === "Strength" ? <div className="tracker-fields">
            <label>Weight (kg)<input type="number" min="0" max="2000" step="0.1" placeholder="0" value={weight} onChange={(e) => setWeight(e.target.value)} /></label>
            <label>Reps<input type="number" min="1" max="1000" step="1" required value={reps} onChange={(e) => setReps(e.target.value)} /></label>
            <label>Sets<input type="number" min="1" max="100" step="1" required value={sets} onChange={(e) => setSets(e.target.value)} /></label>
          </div> : <label>Duration (minutes)<input type="number" min="1" max="1440" required value={minutes} onChange={(e) => setMinutes(e.target.value)} /></label>}
          <button className="workout-primary" type="submit"><Plus size={16} /> Save exercise</button>
        </form>
      </section>
      <section className="workout-surface tracker-form tracker-weight">
        <h2><Scale size={20} /> Body weight</h2>
        <p>Log your weight to follow changes over time.</p>
        <form onSubmit={logWeight}>
          <label>Weight (kg)<input type="number" min="1" max="700" step="0.1" value={bodyWeight} onChange={(e) => setBodyWeight(e.target.value)} required placeholder="e.g. 75.5" /></label>
          <button className="workout-primary" type="submit">Save weight</button>
        </form>
        <ul className="tracker-weight-list">{data.weights.slice(0, 5).map((entry) => <li key={entry.id}><span>{entry.date}</span><strong>{entry.weight} kg</strong></li>)}</ul>
      </section>
    </div>
    <p role="status" className="tracker-status">{message}</p>
    <section className="workout-surface workout-history">
      <div className="workout-section-heading"><h2>Exercise history</h2><div className="workout-filters">{(["All", ...categories] as const).map((item) => <button key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}</div></div>
      {visible.length ? <ul>{visible.map((entry) => <li key={entry.id}><span>{entry.exercise}<small>{entry.date} · {entry.category}</small></span><strong>{entry.category === "Strength" ? `${entry.weight} kg · ${entry.sets} × ${entry.reps}` : `${entry.minutes} min`}</strong></li>)}</ul> : <p>No exercises logged yet.</p>}
    </section>
  </div>;
}
