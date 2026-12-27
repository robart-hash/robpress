"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";

export const goals = ["Build strength", "Improve endurance", "Stay consistent", "General wellness"] as const;
export const focuses = ["Calories", "Water", "Activity", "Protein"] as const;
export const stepGoals = [5000, 8000, 10000, 12000] as const;
export type Preferences = {
  goal: typeof goals[number];
  focus: typeof focuses[number];
  stepGoal: typeof stepGoals[number];
};
export const defaultPreferences: Preferences = { goal: "General wellness", focus: "Calories", stepGoal: 10000 };
export const preferencesKey = "robpress-onboarding-v1";
let memoryPreferences: string | null = null;
const preferenceEvent = "robpress-preferences-change";
export function subscribePreferences(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(preferenceEvent, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(preferenceEvent, listener);
  };
}
export function getPreferencesSnapshot() {
  try { return window.localStorage.getItem(preferencesKey) ?? memoryPreferences; }
  catch { return memoryPreferences; }
}
export function getServerPreferencesSnapshot() { return "loading"; }
export function writePreferences(value: string) {
  memoryPreferences = value;
  try { window.localStorage.setItem(preferencesKey, value); } catch { /* Session fallback. */ }
  window.dispatchEvent(new Event(preferenceEvent));
}

export function readPreferences(value: string): Preferences | null {
  try {
    const item = JSON.parse(value);
    if (goals.includes(item.goal) && focuses.includes(item.focus) && stepGoals.includes(item.stepGoal)) return item;
  } catch { /* Invalid or unavailable saved preferences use defaults. */ }
  return null;
}

export function DashboardOnboarding({ preferences, onSave, onSkip }: {
  preferences: Preferences;
  onSave: (preferences: Preferences) => void;
  onSkip: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(preferences);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const questions = ["What’s your main goal?", "What should appear first?", "Choose a daily step goal"];
  return (
    <dialog ref={dialog} className="onboarding-dialog" aria-labelledby="onboarding-title"
      onCancel={(event) => { event.preventDefault(); onSkip(); }}>
      <div className="onboarding-top"><span>Personalize RobPress</span><button className="onboarding-close" aria-label="Skip setup" onClick={onSkip}><X size={19} /></button></div>
      <div className="onboarding-progress" aria-label={`Step ${step + 1} of 3`}>
        {[0, 1, 2].map((index) => <span key={index} className={index <= step ? "filled" : ""} />)}
      </div>
      <h2 id="onboarding-title">{questions[step]}</h2>
      <p className="onboarding-help">{["Choose the goal that matters most to you.", "Your chosen stat will move to the front of Daily stats.", "You can change this later in Settings."][step]}</p>
      <fieldset className="onboarding-options">
        <legend className="sr-only">{questions[step]}</legend>
        {step === 0 && goals.map((goal) => <label key={goal} className={draft.goal === goal ? "chosen" : ""}>
          <input type="radio" name="goal" checked={draft.goal === goal} onChange={() => setDraft({ ...draft, goal })} />{goal}<Check size={17} />
        </label>)}
        {step === 1 && focuses.map((focus) => <label key={focus} className={draft.focus === focus ? "chosen" : ""}>
          <input type="radio" name="focus" checked={draft.focus === focus} onChange={() => setDraft({ ...draft, focus })} />{focus}<Check size={17} />
        </label>)}
        {step === 2 && stepGoals.map((stepGoal) => <label key={stepGoal} className={draft.stepGoal === stepGoal ? "chosen" : ""}>
          <input type="radio" name="steps" checked={draft.stepGoal === stepGoal} onChange={() => setDraft({ ...draft, stepGoal })} />{stepGoal.toLocaleString("en-US")} steps<Check size={17} />
        </label>)}
      </fieldset>
      <div className="onboarding-actions">
        {step > 0 ? <button className="onboarding-secondary" onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Back</button>
          : <button className="onboarding-secondary" onClick={onSkip}>Skip for now</button>}
        <button className="onboarding-next" onClick={() => step < 2 ? setStep(step + 1) : onSave(draft)}>
          {step < 2 ? "Continue" : "Save preferences"}<ArrowRight size={16} />
        </button>
      </div>
    </dialog>
  );
}
