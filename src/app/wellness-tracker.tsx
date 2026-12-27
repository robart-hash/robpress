"use client";

import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowLeft, Check, Plus, Trash2 } from "lucide-react";

export type Meal = { id: string; name: string; calories: number; protein: number; carbs: number; fats: number; date: string };
export type ProgressEntry = { id: string; weight: number; steps: number; minutes: number; water: number; date: string };
export type ReminderEntry = { id: string; title: string; time: string; done: boolean };
export type Wellness = { meals: Meal[]; progress: ProgressEntry[]; reminders: ReminderEntry[] };
const empty: Wellness = { meals: [], progress: [], reminders: [] };
const key = "robpress-wellness-v1";
const event = "robpress-wellness-change";
let memory = "";
function subscribe(fn: () => void) {
  window.addEventListener("storage", fn);
  window.addEventListener(event, fn);
  return () => { window.removeEventListener("storage", fn); window.removeEventListener(event, fn); };
}
function snapshot() { try { return localStorage.getItem(key) ?? memory; } catch { return memory; } }
const serverSnapshot = () => "";
export function useWellness() {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return useMemo(() => {
    try {
      const data = JSON.parse(raw);
      if (Array.isArray(data.meals) && Array.isArray(data.progress) && Array.isArray(data.reminders)) return data as Wellness;
    } catch { /* Start with an empty tracker. */ }
    return empty;
  }, [raw]);
}
export function saveWellness(data: Wellness) {
  memory = JSON.stringify(data);
  try { localStorage.setItem(key, memory); } catch { /* Keep data in memory. */ }
  window.dispatchEvent(new Event(event));
}
function today() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function subscribeDay(fn: () => void) {
  const timer = window.setInterval(fn, 60000);
  return () => window.clearInterval(timer);
}
export function useToday() {
  return useSyncExternalStore(subscribeDay, today, serverSnapshot);
}
export function WellnessTracker({ section, onDashboard }: { section: "Nutrition" | "Progress" | "Reminders"; onDashboard: () => void }) {
  const data = useWellness();
  const [message, setMessage] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const number = (name: string) => Number(values.get(name) || 0);
    const id = crypto.randomUUID();
    if (section === "Nutrition") {
      const name = String(values.get("name")).trim();
      if (!name) return;
      saveWellness({ ...data, meals: [{ id, name, calories: number("calories"), protein: number("protein"), carbs: number("carbs"), fats: number("fats"), date: String(values.get("date") || today()) }, ...data.meals] });
    } else if (section === "Progress") {
      saveWellness({ ...data, progress: [{ id, weight: number("weight"), steps: number("steps"), minutes: number("minutes"), water: number("water"), date: String(values.get("date") || today()) }, ...data.progress] });
    } else {
      const title = String(values.get("title")).trim();
      if (!title) return;
      saveWellness({ ...data, reminders: [{ id, title, time: String(values.get("time")), done: false }, ...data.reminders] });
    }
    form.reset();
    setMessage("Saved.");
  }
  const numberField = (name: string, label: string, step = "1") => <label>{label}<input name={name} type="number" min="0" max="100000" step={step} placeholder="0" /></label>;
  const remove = (id: string) => {
    if (section === "Nutrition") saveWellness({ ...data, meals: data.meals.filter((item) => item.id !== id) });
    if (section === "Progress") saveWellness({ ...data, progress: data.progress.filter((item) => item.id !== id) });
    if (section === "Reminders") saveWellness({ ...data, reminders: data.reminders.filter((item) => item.id !== id) });
    setMessage("Entry removed.");
  };
  return <div className="page-content workout-page wellness-page">
    <button className="workout-back" onClick={onDashboard}><ArrowLeft size={16} /> Dashboard</button>
    <header className="workout-hero"><div><span className="workout-kicker">Daily tracker</span><h1>{section}</h1></div></header>
    <section className="workout-surface tracker-form">
      <h2>{section === "Nutrition" ? "Log a meal" : section === "Progress" ? "Log daily progress" : "Add reminder"}</h2>
      <form onSubmit={submit}>
        {section === "Nutrition" && <>
          <label>Meal name<input name="name" required maxLength={80} placeholder="Lunch" /></label>
          <div className="tracker-fields">{numberField("calories", "Calories (kcal)")}{numberField("protein", "Protein (g)", "0.1")}{numberField("carbs", "Carbs (g)", "0.1")}</div>
          {numberField("fats", "Fats (g)", "0.1")}
        </>}
        {section === "Progress" && <><div className="tracker-fields">{numberField("weight", "Weight (kg)", "0.1")}{numberField("steps", "Steps")}{numberField("minutes", "Activity (min)")}</div>{numberField("water", "Water (L)", "0.1")}</>}
        {section === "Reminders" ? <><label>Reminder<input name="title" required maxLength={80} placeholder="Drink water" /></label><label>Time<input name="time" type="time" required /></label></> : <label>Date<input name="date" type="date" /></label>}
        <button className="workout-primary" type="submit"><Plus size={16} /> Save</button>
      </form>
      <p role="status">{message}</p>
    </section>
    <section className="workout-surface workout-history"><h2>Entries</h2><ul>
      {section === "Nutrition" && data.meals.map((item) => <li key={item.id}><span>{item.name}<small>{item.date} · {item.protein}g protein · {item.carbs}g carbs · {item.fats}g fat</small></span><strong>{item.calories} kcal</strong><button aria-label="Remove meal" onClick={() => remove(item.id)}><Trash2 size={16} /></button></li>)}
      {section === "Progress" && data.progress.map((item) => <li key={item.id}><span>{item.date}<small>{item.steps} steps · {item.minutes} min · {item.water} L</small></span><strong>{item.weight} kg</strong><button aria-label="Remove progress" onClick={() => remove(item.id)}><Trash2 size={16} /></button></li>)}
      {section === "Reminders" && data.reminders.map((item) => <li key={item.id}><span>{item.title}<small>{item.time}</small></span><button aria-label={item.done ? "Mark incomplete" : "Mark complete"} aria-pressed={item.done} onClick={() => saveWellness({ ...data, reminders: data.reminders.map((r) => r.id === item.id ? { ...r, done: !r.done } : r) })}>{item.done ? <Check size={16} /> : "Done"}</button><button aria-label="Remove reminder" onClick={() => remove(item.id)}><Trash2 size={16} /></button></li>)}
    </ul>{(section === "Nutrition" ? !data.meals.length : section === "Progress" ? !data.progress.length : !data.reminders.length) && <p>No entries yet.</p>}</section>
  </div>;
}
