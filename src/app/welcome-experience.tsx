"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, Clapperboard, Film, Heart, Phone, Sparkles, Trophy, UserRound, X, Zap } from "lucide-react";
import { defaultPreferences, writePreferences, type Preferences } from "./dashboard-onboarding";

const storageKey = "robpress-welcome-v1";
const changeEvent = "robpress-welcome-change";
let sessionComplete = false;
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(changeEvent, listener);
  return () => { window.removeEventListener("storage", listener); window.removeEventListener(changeEvent, listener); };
}
function getSnapshot() {
  try { return sessionComplete || !!window.localStorage.getItem(storageKey); }
  catch { return sessionComplete; }
}
function getServerSnapshot() { return true; }

const inspirations = [
  { name: "Web series", icon: Film },
  { name: "Movies", icon: Clapperboard },
  { name: "Sports", icon: Trophy },
  { name: "Athletes", icon: Zap },
  { name: "Personal growth", icon: Heart },
  { name: "Something else", icon: Sparkles },
] as const;
const selections: Record<string, string[]> = {
  "Web series": ["Money Heist", "Prison Break", "Peaky Blinders", "Breaking Bad", "Dark", "The Last of Us", "Better Call Saul", "Sherlock", "Another series"],
  Movies: ["Rocky", "Creed", "The Dark Knight", "The Lord of the Rings", "Interstellar", "Whiplash", "Another movie"],
  Sports: ["Football", "Basketball", "Running", "Weightlifting", "Boxing", "Swimming", "Another sport"],
  Athletes: ["Cristiano Ronaldo", "Lionel Messi", "Serena Williams", "Michael Jordan", "Simone Biles", "Eliud Kipchoge", "Another athlete"],
  "Personal growth": ["Discipline", "Confidence", "Consistency", "Resilience", "Focus", "Self-improvement"],
};
const motivations = ["Making a comeback", "Becoming stronger", "Proving myself wrong", "Building discipline", "Protecting my health", "Reaching my potential"];
const priorities = ["See my step progress", "Track calories", "Stay hydrated", "Monitor protein", "Manage reminders", "Build consistency"];
const priorityFocus: Record<string, Preferences["focus"]> = {
  "See my step progress": "Activity", "Track calories": "Calories", "Stay hydrated": "Water", "Monitor protein": "Protein",
};
const inspirationQuestions: Record<string, string> = {
  "Web series": "Which series inspires you?", Movies: "Which movie inspires you?", Sports: "Which sport inspires you?",
  Athletes: "Which athlete inspires you?", "Personal growth": "Which quality inspires you?", "Something else": "What drives you?",
};

export function WelcomeExperience({ preview = false, onClose }: { preview?: boolean; onClose?: () => void }) {
  const complete = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return complete && !preview ? null : <WelcomeDialog preview={preview} onClose={onClose} />;
}

function WelcomeDialog({ preview, onClose }: { preview: boolean; onClose?: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const [source, setSource] = useState("");
  const [choice, setChoice] = useState("");
  const [customChoice, setCustomChoice] = useState("");
  const [motivation, setMotivation] = useState("");
  const [priority, setPriority] = useState("");
  const [provider, setProvider] = useState("");

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function finish() {
    if (preview) { onClose?.(); return; }
    sessionComplete = true;
    try { window.localStorage.setItem(storageKey, JSON.stringify({ source, choice: choice.startsWith("Another ") ? customChoice : choice, motivation, priority, signIn: "guest" })); } catch { /* Session only. */ }
    if (priorityFocus[priority]) writePreferences(JSON.stringify({ ...defaultPreferences, focus: priorityFocus[priority] }));
    window.dispatchEvent(new Event(changeEvent));
  }

  const options = selections[source] ?? [];
  return <dialog ref={dialog} className="welcome-experience" aria-labelledby="welcome-question"
    onCancel={(event) => { event.preventDefault(); finish(); }}>
    <div className="welcome-experience-inner">
      <header className="welcome-experience-header"><strong>Rob<span>Press</span></strong><button onClick={finish} aria-label="Skip welcome setup"><X size={21} /></button></header>
      {step < 4 ? <div className="welcome-question-card">
        <div className="welcome-step">0{step + 1} / 04</div>
        <h1 id="welcome-question">{step === 0 ? "What inspires you?" : step === 1 ? inspirationQuestions[source] : step === 2 ? "What keeps you going on hard days?" : "What would make RobPress useful to you?"}</h1>
        <p>{["Pick the source that fuels your motivation.", "Choose the one that inspires you most.", "Pick the reason that feels most like you.", "Choose your biggest priority for the dashboard."][step]}</p>
        {step === 0 ? <div className="welcome-options">{inspirations.map(({ name, icon: Icon }) => (
          <button key={name} onClick={() => { setSource(name); setChoice(""); setCustomChoice(""); setStep(1); }}><Icon size={20} />{name}<ArrowRight size={16} /></button>
        ))}</div> : step === 1 ? <>
          {source === "Something else" ? <input className="welcome-custom" value={choice} onChange={(event) => setChoice(event.target.value)} placeholder="Your inspiration" maxLength={80} />
            : <div className="welcome-options">{options.map((option) => <button key={option} className={choice === option ? "selected" : ""} aria-pressed={choice === option} onClick={() => setChoice(option)}>{option}<ArrowRight size={16} /></button>)}</div>}
          {choice.startsWith("Another ") && <input className="welcome-custom" value={customChoice} onChange={(event) => setCustomChoice(event.target.value)} placeholder="Enter your choice" maxLength={80} />}
          <div className="welcome-actions"><button onClick={() => setStep(0)}><ArrowLeft size={16} /> Back</button><button className="welcome-primary" disabled={!choice.trim() || (choice.startsWith("Another ") && !customChoice.trim())} onClick={() => setStep(2)}>Continue <ArrowRight size={16} /></button></div>
        </> : <>
          <div className="welcome-options">{(step === 2 ? motivations : priorities).map((option) => {
            const selected = step === 2 ? motivation : priority;
            return <button key={option} className={selected === option ? "selected" : ""} aria-pressed={selected === option}
              onClick={() => step === 2 ? setMotivation(option) : setPriority(option)}>{option}<ArrowRight size={16} /></button>;
          })}</div>
          <div className="welcome-actions"><button onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Back</button>
            <button className="welcome-primary" disabled={!(step === 2 ? motivation : priority)} onClick={() => setStep(step + 1)}>Continue <ArrowRight size={16} /></button></div>
        </>}
      </div> : <div className="welcome-login-card">
        <div className="welcome-step">Your account</div>
        <h1 id="welcome-question">Log in to RobPress</h1>
        <p>Choose how you want to continue.</p>
        <div className="welcome-options">
          <button onClick={() => setProvider("Google")}><span className="provider-letter">G</span> Continue with Google</button>
          <button onClick={() => setProvider("Phone")}><Phone size={19} /> Continue with phone</button>
          <button onClick={() => setProvider("X")}><X size={19} /> Continue with X</button>
          <button className="welcome-primary" onClick={finish}><UserRound size={19} /> Continue as guest</button>
        </div>
        {provider && <p className="welcome-provider-note" role="status">{provider} sign-in isn’t connected yet. You can continue as a guest.</p>}
        <div className="welcome-actions"><button onClick={() => { setProvider(""); setStep(3); }}><ArrowLeft size={16} /> Back</button></div>
      </div>}
    </div>
  </dialog>;
}
