"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Cloud, X } from "lucide-react";
import { supabase } from "./supabase-client";

const keys = ["robpress-wellness-v1", "robpress-tracker-v1"] as const;
function localBackup() {
  return Object.fromEntries(keys.map((key) => {
    const raw = localStorage.getItem(key);
    try { return [key, raw ? JSON.parse(raw) : null]; } catch { return [key, null]; }
  }));
}
export function CloudSync() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signup, setSignup] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [autoSync, setAutoSync] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!userId || !autoSync) return;
    let timer: number | undefined;
    const queue = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void supabase.from("robpress_data").upsert({ user_id: userId, data: localBackup(), updated_at: new Date().toISOString() })
          .then(({ error }) => { if (error) setMessage(error.message); });
      }, 1500);
    };
    window.addEventListener("robpress-wellness-change", queue);
    window.addEventListener("robpress-tracker-change", queue);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("robpress-wellness-change", queue);
      window.removeEventListener("robpress-tracker-change", queue);
    };
  }, [userId, autoSync]);
  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const result = signup
      ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + window.location.pathname } })
      : await supabase.auth.signInWithPassword({ email, password });
    setMessage(result.error?.message ?? (signup ? "Account created. Check your email if confirmation is required." : "Signed in."));
    setPassword("");
    setBusy(false);
  }
  async function backup() {
    if (!userId) return;
    setBusy(true);
    const data = localBackup();
    const { error } = await supabase.from("robpress_data").upsert({ user_id: userId, data, updated_at: new Date().toISOString() });
    setMessage(error?.message ?? "Backup saved to Supabase.");
    setBusy(false);
    return !error;
  }
  async function restore() {
    if (!userId || !window.confirm("Replace this device’s tracker data with your cloud backup?")) return;
    setBusy(true);
    const { data, error } = await supabase.from("robpress_data").select("data").eq("user_id", userId).maybeSingle();
    if (error || !data) setMessage(error?.message ?? "No cloud backup found.");
    else {
      for (const key of keys) {
        if (data.data[key] != null) localStorage.setItem(key, JSON.stringify(data.data[key]));
        else localStorage.removeItem(key);
      }
      window.dispatchEvent(new Event("storage"));
      setMessage("Cloud backup restored.");
    }
    setBusy(false);
  }
  return <>
    <button className="icon-button" aria-label="Cloud backup" title="Cloud backup" onClick={() => { setMessage(""); dialog.current?.showModal(); }}><Cloud size={19} /></button>
    <dialog ref={dialog} className="cloud-dialog">
      <div className="workout-section-heading"><h2>Cloud backup</h2><button aria-label="Close" onClick={() => dialog.current?.close()}><X size={18} /></button></div>
      {userId ? <div className="cloud-actions">
        <p>Back up or restore your tracker data.</p>
        <button disabled={busy} onClick={backup}>Back up this device</button>
        <button disabled={busy} onClick={async () => {
          if (autoSync) setAutoSync(false);
          else if (await backup()) setAutoSync(true);
        }}>{autoSync ? "Turn automatic backup off" : "Enable automatic backup"}</button>
        <button disabled={busy} onClick={restore}>Restore cloud backup</button>
        <button disabled={busy} onClick={async () => { setAutoSync(false); await supabase.auth.signOut(); setMessage("Signed out."); }}>Sign out</button>
      </div> : <form onSubmit={authenticate}>
        <p>Sign in to save a backup across devices. Local tracking works without an account.</p>
        <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button disabled={busy} type="submit">{signup ? "Create account" : "Sign in"}</button>
        <button type="button" onClick={() => setSignup(!signup)}>{signup ? "Use existing account" : "Create an account"}</button>
      </form>}
      <p role="status">{message}</p>
    </dialog>
  </>;
}
