"use client";
import { useEffect, useRef, useState } from "react";

const LANGS = [["en-IN", "English"], ["gu-IN", "ગુજરાતી"], ["hi-IN", "हिन्दी"]];

export default function VoiceButton({ onText }: { onText: (t: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [lang, setLang] = useState("en-IN");
  const [on, setOn] = useState(false);
  const rec = useRef<any>(null);
  useEffect(() => setSupported(!!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)), []);
  if (!supported) return <span className="text-xs opacity-60">Voice input works in Chrome / Edge.</span>;

  const toggle = () => {
    if (on) return rec.current?.stop();
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const r = new SR();
    r.lang = lang; r.interimResults = false;
    r.onresult = (e: any) => onText(e.results[0][0].transcript);
    r.onend = () => setOn(false);
    r.onerror = () => setOn(false);
    rec.current = r; r.start(); setOn(true);
  };
  return (
    <div className="flex items-center gap-2 text-sm">
      <button type="button" onClick={toggle} className={`rounded border px-3 py-1 ${on ? "bg-red-600 text-white" : ""}`}>{on ? "■ Stop" : "🎤 Speak"}</button>
      <select value={lang} onChange={(e) => setLang(e.target.value)} className="rounded border bg-transparent px-2 py-1">
        {LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}
