"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, Square, Loader2, Play, Pause, Volume2 } from "lucide-react";

const MAX_SECONDS = 30; // Prisma REST limit

/** Browser recordings are WebM/Opus, which Prisma does not accept -> decode and re-encode as 16 kHz mono WAV. */
async function toWav16k(blob: Blob): Promise<Blob> {
  const ctx = new AudioContext();
  const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
  await ctx.close();
  const rate = 16000;
  const off = new OfflineAudioContext(1, Math.ceil(decoded.duration * rate), rate);
  const src = off.createBufferSource();
  src.buffer = decoded;
  src.connect(off.destination);
  src.start();
  const pcm = (await off.startRendering()).getChannelData(0);
  const buf = new ArrayBuffer(44 + pcm.length * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + pcm.length * 2, true); w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 0x7fff, true);
  return new Blob([buf], { type: "audio/wav" });
}

export type Transcription = { transcript: string; audioPath: string; detectedLanguage: string | null };

/** Record -> WAV -> POST /api/ai/transcribe (Prisma). */
export function VoiceRecorder({ language, repairId, onTranscribed, onError, compact = false, disabled = false }: {
  language: string; repairId?: string; onTranscribed: (t: Transcription) => void; onError: (msg: string) => void; compact?: boolean; disabled?: boolean;
}) {
  const [state, setState] = useState<"idle" | "recording" | "processing">("idle");
  const [secs, setSecs] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); rec.current?.stream.getTracks().forEach((t) => t.stop()); }, []);

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) return onError("Your browser does not support audio recording. Please type instead.");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    } catch {
      return onError("Microphone permission was denied. Allow microphone access or type your description.");
    }
    const chunks: Blob[] = [];
    const mr = new MediaRecorder(stream);
    mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    mr.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      if (timer.current) clearInterval(timer.current);
      setState("processing");
      try {
        const wav = await toWav16k(new Blob(chunks, { type: mr.mimeType }));
        if (wav.size < 16000) throw new Error("Recording was too short. Please speak for at least a second.");
        const fd = new FormData();
        fd.append("audio", wav, "recording.wav");
        fd.append("language", language);
        if (repairId) fd.append("repairId", repairId);
        const res = await fetch("/api/ai/transcribe", { method: "POST", body: fd });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error?.message ?? "Transcription failed.");
        if (!json.transcript?.trim()) throw new Error("Prisma could not hear any speech. Please try again closer to the microphone.");
        onTranscribed(json);
      } catch (e) {
        onError(e instanceof Error ? e.message : "Transcription failed.");
      } finally {
        setState("idle");
        setSecs(0);
      }
    };
    rec.current = mr;
    mr.start();
    setState("recording");
    setSecs(0);
    timer.current = setInterval(() => setSecs((s) => {
      if (s + 1 >= MAX_SECONDS) mr.state === "recording" && mr.stop();
      return s + 1;
    }), 1000);
  }

  const stop = () => rec.current?.state === "recording" && rec.current.stop();
  const label = state === "recording" ? `Stop recording (${secs}s of ${MAX_SECONDS}s)` : state === "processing" ? "Transcribing with Prisma" : "Record voice";

  if (compact) {
    return (
      <button type="button" onClick={state === "recording" ? stop : start} disabled={disabled || state === "processing"} aria-label={label} title={label}
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition ${state === "recording" ? "animate-pulse bg-red-500 text-white" : "bg-lilac-100 text-plum-700 hover:bg-lilac-200"} disabled:opacity-50`}>
        {state === "processing" ? <Loader2 className="h-5 w-5 animate-spin" /> : state === "recording" ? <Square className="h-4 w-4" /> : <Mic className="h-5 w-5" />}
      </button>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-lilac-200 bg-lilac-50 p-6">
      <button type="button" onClick={state === "recording" ? stop : start} disabled={disabled || state === "processing"} aria-label={label}
        className={`grid h-20 w-20 place-items-center rounded-full shadow-lg transition ${state === "recording" ? "animate-pulse bg-red-500" : "bg-plum-600 hover:bg-plum-700"} text-white disabled:opacity-50`}>
        {state === "processing" ? <Loader2 className="h-8 w-8 animate-spin" /> : state === "recording" ? <Square className="h-7 w-7" /> : <Mic className="h-8 w-8" />}
      </button>
      <div className="text-sm font-medium">{state === "recording" ? `Recording… 0:${String(secs).padStart(2, "0")} / 0:30 — tap to stop` : state === "processing" ? "Gnani Prisma is transcribing…" : "Tap to speak (up to 30 seconds)"}</div>
      <div className="text-xs text-muted">Your recording is stored privately with this repair.</div>
    </div>
  );
}

/** Plays a private audio file (Timbre output or customer recording) via the authorized /api/audio route. */
export function AudioChip({ path, label = "Timbre (TTS)", autoPlay = false, text, language, repairId }: {
  path: string; label?: string; autoPlay?: boolean; text?: string; language?: string; repairId?: string;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const [src, setSrc] = useState(`/api/audio?path=${encodeURIComponent(path)}`);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dur, setDur] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  // Stored clip unusable (error, empty, or no finite duration) -> regenerate with Timbre on demand.
  const broken = failed || (dur !== null && (!Number.isFinite(dur) || dur < 0.3));
  useEffect(() => {
    if (autoPlay && ref.current) ref.current.play().catch(() => {});
  }, [autoPlay]);
  useEffect(() => () => { if (src.startsWith("blob:")) URL.revokeObjectURL(src); }, [src]);

  async function regenerate() {
    if (!text || !language) return setFailed(true);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/speak", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: text.slice(0, 600), language, repairId }) });
      if (!res.ok) throw new Error();
      const url = URL.createObjectURL(await res.blob());
      setFailed(false); setDur(null); setSrc(url);
      setTimeout(() => ref.current?.play().catch(() => {}), 50);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }
  const toggle = () => (playing ? ref.current?.pause() : broken ? regenerate() : ref.current?.play().catch(() => regenerate()));
  const canFix = !!text && !!language;
  return (
    <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-lilac-200 bg-white px-2 py-1">
      <audio ref={ref} src={src} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} onError={() => setFailed(true)} />
      <button type="button" disabled={loading || (broken && !canFix)} onClick={toggle} aria-label={playing ? "Pause" : "Play voice reply"}
        className="grid h-7 w-7 place-items-center rounded-full bg-plum-600 text-white disabled:bg-gray-300">
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      </button>
      <span className="flex h-4 items-end gap-[2px]" aria-hidden>{[3, 8, 5, 11, 7, 13, 6, 9, 4, 10, 6, 3].map((h, i) => <span key={i} className={`w-[2px] rounded bg-plum-500 ${playing ? "animate-pulse" : ""}`} style={{ height: h }} />)}</span>
      <span className="text-xs text-muted">{loading ? "generating…" : broken ? (canFix ? "tap to play" : "audio unavailable") : dur ? `0:${String(Math.round(dur)).padStart(2, "0")}` : ""}</span>
      <span className="flex items-center gap-1 rounded-full bg-lilac-100 px-2 py-0.5 text-xs font-medium text-plum-700"><Volume2 className="h-3 w-3" />{label}</span>
    </div>
  );
}

/** On-demand Timbre read-aloud for any on-screen text. */
export function SpeakButton({ text, language, repairId, label = "Listen" }: { text: string; language: string; repairId?: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function speak() {
    setBusy(true); setErr(null);
    try {
      const res = await fetch("/api/ai/speak", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: text.slice(0, 600), language, repairId }) });
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Voice unavailable");
      const url = URL.createObjectURL(await res.blob());
      const a = new Audio(url);
      a.onended = () => URL.revokeObjectURL(url);
      await a.play();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Voice unavailable");
    } finally { setBusy(false); }
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={speak} disabled={busy} className="btn-secondary px-3 py-1.5 text-xs">
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Volume2 className="h-3.5 w-3.5" />} {label} <span className="text-muted">· Timbre</span>
      </button>
      {err && <span className="text-xs text-red-600">{err}</span>}
    </span>
  );
}
