import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  Mic,
  Square,
  Save,
  History,
  Gauge,
  Sparkles,
  RotateCcw,
  ChevronRight,
} from "lucide-react";
import { ThemeContext } from "../components/shared/ThemeContext";
import { NIKE_CSS } from "./Dashboard";

const FILLER_WORDS = [
  "um",
  "uh",
  "like",
  "you know",
  "basically",
  "actually",
  "literally",
  "so",
  "well",
  "right",
  "okay",
];

function useSpeechRecognition() {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const recognitionRef = useRef(null);
  const finalizedResultIndexesRef = useRef(new Set());

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";
      recognition.onresult = (event) => {
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (
            result.isFinal &&
            !finalizedResultIndexesRef.current.has(i)
          ) {
            finalText += result[0].transcript;
            finalizedResultIndexesRef.current.add(i);
          }
        }
        if (finalText.trim()) {
          setTranscript((prev) =>
            `${prev} ${finalText.trim()}`.trim(),
          );
        }
      };
      recognition.onerror = () => {
        setListening(false);
      };
      recognition.onend = () => {
        setListening(false);
      };
      recognitionRef.current = recognition;
      setSupported(true);
    } else {
      setSupported(false);
    }
  }, []);

  const start = () => {
    if (!supported || !recognitionRef.current) return;
    try {
      finalizedResultIndexesRef.current = new Set();
      recognitionRef.current.start();
      setListening(true);
    } catch (error) {
      console.error("Unable to start practice lab speech recognition:", error);
      setListening(false);
    }
  };

  const stop = () => {
    if (!supported || !recognitionRef.current) return;
    try {
      recognitionRef.current.stop();
      setListening(false);
    } catch (error) {
      console.error("Unable to stop practice lab speech recognition:", error);
      setListening(false);
    }
  };

  const reset = () => {
    finalizedResultIndexesRef.current = new Set();
    setTranscript("");
  };

  return { supported, listening, transcript, start, stop, reset };
}

function analyzeMetrics(text, elapsedMs) {
  const words = text.trim().length ? text.trim().split(/\s+/) : [];
  const wordCount = words.length;
  const minutes = Math.max(elapsedMs / 60000, 0.001);
  const wpm = Math.round(wordCount / minutes);
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length);
  const avgSentenceLength = sentences.length
    ? Math.round(wordCount / sentences.length)
    : 0;

  const lowerText = text.toLowerCase();
  let fillerCount = 0;
  for (const f of FILLER_WORDS) {
    const regex = new RegExp(`\\b${f.replace(/\s+/g, "\\s+")}\\b`, "g");
    const matches = lowerText.match(regex);
    if (matches) fillerCount += matches.length;
  }

  const fillerDensity = wordCount ? +(fillerCount / wordCount).toFixed(3) : 0;
  return { wordCount, wpm, avgSentenceLength, fillerCount, fillerDensity };
}

function suggestionsFromMetrics(m) {
  const tips = [];
  if (m.wpm < 90) tips.push("Speak a bit faster to stay engaging.");
  if (m.wpm > 160) tips.push("Slow down for clarity and precision.");
  if (m.fillerDensity > 0.04)
    tips.push("Reduce filler words like ‘um’, ‘like’, and ‘you know’.");
  if (m.avgSentenceLength > 22)
    tips.push("Shorten sentences; aim for concise, punchy answers.");
  if (tips.length === 0)
    tips.push("Great pace and clarity. Keep practicing for consistency!");
  return tips;
}

export default function PracticeLab() {
  const { theme } = useContext(ThemeContext);
  const nkTheme = theme === "dark" ? "dark" : "light";

  const { supported, listening, transcript, start, stop, reset } =
    useSpeechRecognition();
  const [startTime, setStartTime] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    const stored = localStorage.getItem("practiceSessions");
    if (stored) setSessions(JSON.parse(stored));
  }, []);

  useEffect(() => {
    let timer;
    if (listening) {
      if (!startTime) setStartTime(Date.now());
      timer = setInterval(() => {
        setElapsed(Date.now() - (startTime || Date.now()));
      }, 200);
    } else {
      clearInterval(timer);
    }
    return () => clearInterval(timer);
  }, [listening, startTime]);

  const metrics = useMemo(
    () => analyzeMetrics(transcript, elapsed),
    [transcript, elapsed],
  );
  const tips = useMemo(() => suggestionsFromMetrics(metrics), [metrics]);

  const handleStart = () => {
    setStartTime(Date.now());
    setElapsed(0);
    start();
  };

  const handleStop = () => {
    stop();
  };

  const saveSession = () => {
    const entry = {
      id: `${Date.now()}`,
      at: new Date().toISOString(),
      durationMs: elapsed,
      transcript,
      metrics,
    };
    const next = [entry, ...sessions].slice(0, 20);
    setSessions(next);
    localStorage.setItem("practiceSessions", JSON.stringify(next));
  };

  const formatDuration = (ms) => {
    const s = Math.round(ms / 1000);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r.toString().padStart(2, "0")}`;
  };

  return (
    <div className="nk-root" data-nk-theme={nkTheme}>
      <style>{NIKE_CSS}</style>

      <main className="nk-container nk-section-last pt-8 md:pt-12">
        {/* Campaign Hero Block */}
        <section aria-label="Speech Practice Lab">
          <div className="nk-campaign p-6 md:p-12 min-h-[300px] md:min-h-[360px]">
            <div className="flex items-center justify-between gap-4 mb-6 nk-rise">
              <span className="nk-chip bg-white text-[#111111] border-white">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Live Speech Studio
              </span>
              <span className="nk-caption text-[#9e9ea0] font-mono">
                {listening ? "RECORDING" : "STANDBY"} · {formatDuration(elapsed)}
              </span>
            </div>

            <h1 className="nk-display nk-rise nk-d1 max-w-[16ch]">
              Speech Practice Lab
            </h1>
            <p className="nk-campaign-sub nk-rise nk-d2 mt-3 text-white/85">
              Real-time pace, filler-word, and clarity coaching from your
              browser microphone.
            </p>

            {!supported && (
              <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#d30005] text-white px-4 py-2 nk-caption nk-rise nk-d3">
                Your browser does not support the Web Speech API. Try Chrome.
              </div>
            )}
          </div>
        </section>

        {/* Session Transcript & Live Metrics */}
        <section className="nk-section" aria-labelledby="session-metrics-h">
          <div className="nk-head">
            <h2 id="session-metrics-h" className="nk-h-xl">
              Live Session &amp; Metrics
            </h2>
            <span className="nk-caption nk-mute font-mono">
              {metrics.wpm} WPM
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
            {/* Transcript & Controls */}
            <div className="lg:col-span-2 nk-tile p-6 md:p-8 justify-between nk-rise">
              <div>
                <div className="flex items-center justify-between gap-3 mb-6">
                  <div className="flex items-center gap-3">
                    <span className="nk-circle">
                      <Gauge className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="nk-h-lg">Session Controls</h3>
                      <p className="nk-caption-sm nk-mute">
                        Speak naturally to track pace and sentence structure
                      </p>
                    </div>
                  </div>
                  <div className="nk-caption font-mono tabular-nums px-3 py-1 rounded-full bg-[var(--nk-canvas)] border border-[var(--nk-hairline)]">
                    {formatDuration(elapsed)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 mb-6">
                  <button
                    onClick={handleStart}
                    disabled={!supported || listening}
                    className="nk-btn nk-btn-primary nk-btn-sm disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Mic className="w-4 h-4" aria-hidden="true" />
                    Start
                  </button>
                  <button
                    onClick={handleStop}
                    disabled={!supported || !listening}
                    className="nk-btn nk-btn-secondary nk-btn-sm border border-[var(--nk-hairline)] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Square className="w-4 h-4" aria-hidden="true" />
                    Stop
                  </button>
                  <button
                    onClick={() => {
                      reset();
                      setElapsed(0);
                      setStartTime(null);
                    }}
                    className="nk-btn nk-btn-secondary nk-btn-sm"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    Reset
                  </button>
                </div>

                <div className="bg-[var(--nk-canvas)] border border-[var(--nk-hairline)] p-5 min-h-[180px] transition-colors">
                  <p className="nk-body-strong whitespace-pre-wrap leading-relaxed font-normal">
                    {transcript || (
                      <span className="nk-mute">
                        Your transcript will appear here as you speak...
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-[var(--nk-hairline)] flex flex-wrap items-center justify-between gap-3">
                <button
                  onClick={saveSession}
                  disabled={!transcript}
                  className="nk-btn nk-btn-primary nk-btn-sm disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  Save Session
                  <ChevronRight className="nk-arrow w-4 h-4" aria-hidden="true" />
                </button>
                <span className="nk-caption-sm nk-mute">
                  Stored locally, up to 20 sessions
                </span>
              </div>
            </div>

            {/* Metrics & Coaching Tips */}
            <div className="nk-tile nk-tile-ink bg-[#111111] text-white p-6 md:p-8 justify-between nk-rise nk-d1">
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <span className="nk-circle bg-white text-[#111111]">
                    <Gauge className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <h3 className="nk-h-lg text-white">Metrics</h3>
                </div>

                <ul className="divide-y divide-[#2a2a2c]">
                  <li className="py-3 flex items-center justify-between">
                    <span className="nk-caption text-[#9e9ea0]">Words</span>
                    <span className="nk-h-lg font-mono tabular-nums text-white">
                      {metrics.wordCount}
                    </span>
                  </li>
                  <li className="py-3 flex items-center justify-between">
                    <span className="nk-caption text-[#9e9ea0]">WPM</span>
                    <span className="nk-h-lg font-mono tabular-nums text-white">
                      {metrics.wpm}
                    </span>
                  </li>
                  <li className="py-3 flex items-center justify-between">
                    <span className="nk-caption text-[#9e9ea0]">
                      Avg words / sentence
                    </span>
                    <span className="nk-h-lg font-mono tabular-nums text-white">
                      {metrics.avgSentenceLength}
                    </span>
                  </li>
                  <li className="py-3 flex items-center justify-between">
                    <span className="nk-caption text-[#9e9ea0]">
                      Filler words
                    </span>
                    <span className="nk-h-lg font-mono tabular-nums text-white">
                      {metrics.fillerCount}
                    </span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-6 border-t border-[#2a2a2c]">
                <h4 className="nk-caption uppercase tracking-wider text-[#9e9ea0] mb-3">
                  Coaching Tips
                </h4>
                <ul className="space-y-2.5">
                  {tips.map((t, i) => (
                    <li
                      key={i}
                      className="nk-caption text-white/90 flex items-start gap-2 font-normal"
                    >
                      <span className="text-[#9e9ea0] select-none">—</span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Recent Sessions History */}
        <section className="nk-section" aria-labelledby="recent-sessions-h">
          <div className="nk-head">
            <h2 id="recent-sessions-h" className="nk-h-xl flex items-center gap-2">
              <History className="w-6 h-6" aria-hidden="true" />
              Recent Sessions
            </h2>
            <span className="nk-caption nk-mute">
              {sessions.length} saved
            </span>
          </div>

          {sessions.length === 0 ? (
            <div className="nk-tile p-12 items-center text-center nk-rise">
              <p className="nk-body-strong">No saved sessions yet.</p>
              <p className="nk-caption nk-mute mt-1">
                Record a practice answer and save it to track your speaking pace.
              </p>
            </div>
          ) : (
            <div className="border-b border-[var(--nk-hairline)]">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="nk-row cursor-default flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="nk-score font-mono tabular-nums">
                      {s.metrics.wpm}
                    </div>
                    <div className="min-w-0">
                      <div className="nk-body-strong truncate">
                        {new Date(s.at).toLocaleString()}
                      </div>
                      <div className="nk-caption nk-mute flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5 font-mono">
                        <span>{formatDuration(s.durationMs)}</span>
                        <span>·</span>
                        <span>{s.metrics.wpm} WPM</span>
                        <span>·</span>
                        <span>{s.metrics.wordCount} words</span>
                        <span>·</span>
                        <span>{s.metrics.fillerCount} fillers</span>
                      </div>
                    </div>
                  </div>

                  <details className="w-full sm:w-auto sm:max-w-md group">
                    <summary className="nk-chip cursor-pointer list-none select-none hover:bg-[var(--nk-cloud)] transition-colors">
                      View transcript
                    </summary>
                    <p className="mt-3 p-4 bg-[var(--nk-canvas)] border border-[var(--nk-hairline)] nk-caption font-normal whitespace-pre-wrap leading-relaxed">
                      {s.transcript}
                    </p>
                  </details>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}