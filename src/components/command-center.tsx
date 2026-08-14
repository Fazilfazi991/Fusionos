"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

import { Icon } from "@/components/fusion-icons";
import type { CeoAnswer, CommandResponse, GroundingSource } from "@/modules/agents/runtime-types";
import { microphoneErrorMessage } from "@/modules/agents/voice-runtime";

type VoiceState = "idle" | "connecting" | "listening" | "thinking" | "speaking" | "error";
type Message = { id: string; role: "user" | "assistant"; content: string; createdAt: string; modality: "text" | "voice"; answer?: CeoAnswer; sources?: GroundingSource[] };
type Task = { id: string; title: string; status: "queued" | "running" | "completed" | "failed" | "cancelled"; agentName: string; createdAt: string; errorCode: string | null };

function answerText(answer: CeoAnswer): string {
  return answer.answer;
}

function timeLabel(value: string): string {
  return `${new Date(value).toISOString().slice(11, 16)} UTC`;
}

function AnswerSections({ answer, sources }: { answer: CeoAnswer; sources?: GroundingSource[] }) {
  const sections = [
    ["Fact", answer.facts ?? []],
    ["Retrieved", answer.retrieved_knowledge ?? []],
    ["Inference", answer.inferences ?? []],
    ["Recommendation", answer.recommendations ?? []],
    ["Missing", answer.missing_information ?? []],
  ] as const;
  return <div><p>{answer.answer}</p><div className="mt-4 grid gap-2 sm:grid-cols-2">{sections.filter(([, items]) => items.length).map(([label, items]) => <div key={label} className="rounded-xl border border-white/[0.06] bg-black/15 p-3"><p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">{label}</p><ul className="mt-1.5 space-y-1 text-[11px] leading-4 text-[var(--muted-2)]">{items.map((item) => <li key={item}>• {item}</li>)}</ul></div>)}</div>{sources?.length ? <div className="mt-3 flex flex-wrap gap-1.5">{sources.slice(0, 8).map((source, index) => source.url ? <a key={`${source.url}-${index}`} href={source.url} target="_blank" rel="noreferrer" className="rounded-full border border-white/[0.07] px-2 py-1 text-[8px] text-[var(--muted-2)] hover:text-white">{source.title}</a> : <span key={`${source.title}-${index}`} className="rounded-full border border-white/[0.07] px-2 py-1 text-[8px] text-[var(--muted-2)]">{source.title}</span>)}</div> : null}</div>;
}

export function CommandCenter({ initialConversationId, initialMessages, initialTasks, organizationName }: { initialConversationId?: string; initialMessages: Message[]; initialTasks: Task[]; organizationName: string }) {
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [messages, setMessages] = useState(initialMessages);
  const [tasks, setTasks] = useState(initialTasks);
  const [command, setCommand] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [muted, setMuted] = useState(false);
  const [liveUserText, setLiveUserText] = useState("");
  const [liveAssistantText, setLiveAssistantText] = useState("");
  const pcRef = useRef<RTCPeerConnection | undefined>(undefined);
  const dcRef = useRef<RTCDataChannel | undefined>(undefined);
  const streamRef = useRef<MediaStream | undefined>(undefined);
  const audioRef = useRef<HTMLAudioElement | undefined>(undefined);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, liveAssistantText, liveUserText]);
  useEffect(() => {
    return () => { stopVoice(); };
  }, []);

  async function runCommand(text: string, modality: "text" | "voice" = "text"): Promise<CommandResponse> {
    const clean = text.trim();
    if (!clean) throw new Error("Enter a command first.");
    setError(undefined);
    setBusy(true);
    const optimistic: Message = { id: crypto.randomUUID(), role: "user", content: clean, createdAt: new Date().toISOString(), modality };
    setMessages((current) => [...current, optimistic]);
    try {
      const response = await fetch("/api/agent/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: clean, conversationId, modality }),
      });
      const data = await response.json() as CommandResponse & { message?: string };
      if (!response.ok) throw new Error(data.message || "The CEO runtime did not complete the command.");
      setConversationId(data.conversationId);
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", content: answerText(data.answer), answer: data.answer, sources: data.sources, createdAt: new Date().toISOString(), modality }]);
      if (data.research) {
        setTasks((current) => [{ id: data.research!.taskId, title: "Delegated research", status: "completed", agentName: "Research Agent", createdAt: new Date().toISOString(), errorCode: null }, ...current]);
      }
      return data;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "The command failed.";
      setError(message);
      throw cause;
    } finally {
      setBusy(false);
    }
  }

  async function submitText(event: FormEvent) {
    event.preventDefault();
    const submitted = command;
    setCommand("");
    try { await runCommand(submitted); } catch { /* Error is visible in the command surface. */ }
  }

  function sendRealtime(event: object) {
    if (dcRef.current?.readyState === "open") dcRef.current.send(JSON.stringify(event));
  }

  async function handleRealtimeEvent(raw: string) {
    const event = JSON.parse(raw) as Record<string, unknown>;
    const type = String(event.type ?? "");
    if (type === "input_audio_buffer.speech_started") {
      setVoiceState("listening");
      setLiveUserText("");
      setLiveAssistantText("");
    } else if (type === "input_audio_buffer.speech_stopped" || type === "response.created") {
      setVoiceState("thinking");
    } else if (type === "conversation.item.input_audio_transcription.completed") {
      setLiveUserText(String(event.transcript ?? ""));
    } else if (type === "response.output_audio_transcript.delta") {
      setVoiceState("speaking");
      setLiveAssistantText((current) => current + String(event.delta ?? ""));
    } else if (type === "response.done") {
      setVoiceState("listening");
      setLiveAssistantText("");
      setLiveUserText("");
    } else if (type === "response.function_call_arguments.done" && event.name === "ask_fusion_ceo") {
      setVoiceState("thinking");
      try {
        const args = JSON.parse(String(event.arguments ?? "{}")) as { command?: string };
        const result = await runCommand(args.command ?? liveUserText, "voice");
        sendRealtime({ type: "conversation.item.create", item: { type: "function_call_output", call_id: event.call_id, output: JSON.stringify({ answer: result.answer.answer, facts: result.answer.facts, retrieved_knowledge: result.answer.retrieved_knowledge, inferences: result.answer.inferences, recommendations: result.answer.recommendations, missing_information: result.answer.missing_information }) } });
        sendRealtime({ type: "response.create", response: { instructions: "Speak the grounded CEO tool result faithfully. Do not add claims." } });
      } catch (cause) {
        sendRealtime({ type: "conversation.item.create", item: { type: "function_call_output", call_id: event.call_id, output: JSON.stringify({ error: cause instanceof Error ? cause.message : "Command failed" }) } });
        sendRealtime({ type: "response.create", response: { instructions: "Briefly explain that the governed command failed and ask the user to try text mode." } });
      }
    } else if (type === "error") {
      setVoiceState("error");
      setError("The live voice session reported an error. You can reconnect or continue in text.");
    }
  }

  async function startVoice() {
    if (voiceState !== "idle" && voiceState !== "error") return;
    setVoiceState("connecting");
    setError(undefined);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser does not expose microphone access.");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = stream;
      const tokenResponse = await fetch("/api/realtime/token", { method: "POST" });
      const tokenData = await tokenResponse.json() as { value?: string; message?: string };
      if (!tokenResponse.ok || !tokenData.value) throw new Error(tokenData.message || "Could not create a voice session.");

      const pc = new RTCPeerConnection();
      pcRef.current = pc;
      const audio = document.createElement("audio");
      audio.autoplay = true;
      audioRef.current = audio;
      pc.ontrack = (event) => { audio.srcObject = event.streams[0]; };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") setVoiceState("listening");
        if (["failed", "disconnected"].includes(pc.connectionState)) {
          setVoiceState("error");
          setError("Voice connection lost. Reconnect or continue in text.");
        }
      };
      for (const track of stream.getTracks()) pc.addTrack(track, stream);
      const dc = pc.createDataChannel("oai-events");
      dcRef.current = dc;
      dc.addEventListener("message", (event) => { void handleRealtimeEvent(event.data as string); });
      dc.addEventListener("open", () => setVoiceState("listening"));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const sdpResponse = await fetch("https://api.openai.com/v1/realtime/calls", { method: "POST", body: offer.sdp, headers: { Authorization: `Bearer ${tokenData.value}`, "Content-Type": "application/sdp" } });
      if (!sdpResponse.ok) throw new Error("OpenAI did not accept the WebRTC session.");
      await pc.setRemoteDescription({ type: "answer", sdp: await sdpResponse.text() });
    } catch (cause) {
      stopVoice();
      setVoiceState("error");
      setError(microphoneErrorMessage(cause));
    }
  }

  function stopVoice() {
    dcRef.current?.close();
    pcRef.current?.close();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (audioRef.current) audioRef.current.srcObject = null;
    dcRef.current = undefined;
    pcRef.current = undefined;
    streamRef.current = undefined;
    setMuted(false);
    setVoiceState("idle");
  }

  function toggleMute() {
    const next = !muted;
    streamRef.current?.getAudioTracks().forEach((track) => { track.enabled = !next; });
    setMuted(next);
  }

  function interrupt() {
    sendRealtime({ type: "response.cancel" });
    if (audioRef.current) audioRef.current.muted = true;
    window.setTimeout(() => { if (audioRef.current) audioRef.current.muted = false; }, 120);
    setVoiceState("listening");
  }

  async function cancelTask(taskId: string) {
    setError(undefined);
    try {
      const response = await fetch(`/api/agent/tasks/${taskId}/cancel`, { method: "POST" });
      const data = await response.json() as { message?: string };
      if (!response.ok) throw new Error(data.message || "The task could not be cancelled.");
      setTasks((current) => current.map((task) => task.id === taskId ? { ...task, status: "cancelled", errorCode: "USER_CANCELLED" } : task));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The task could not be cancelled.");
    }
  }

  const isVoiceActive = !["idle", "error"].includes(voiceState);
  const stateLabel = voiceState === "connecting" ? "Securing session" : voiceState === "listening" ? (muted ? "Microphone muted" : "Listening") : voiceState === "thinking" ? "Grounding response" : voiceState === "speaking" ? "CEO speaking" : voiceState === "error" ? "Voice unavailable" : "Ready when you are";

  return (
    <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="surface relative flex min-h-[680px] flex-col overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(circle_at_50%_0%,rgba(177,255,88,.10),transparent_68%)]" />
        <div className="relative flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[var(--accent)] text-[#07110f]"><Icon name="spark" className="size-4" /></span><div><p className="text-sm font-semibold text-white">CEO / Command Runtime</p><p className="mt-0.5 text-[10px] text-[var(--muted-2)]">Grounded in {organizationName} · Governed delegation</p></div></div>
          <div className="flex items-center gap-2"><span className={`size-1.5 rounded-full ${voiceState === "error" ? "bg-red-400" : busy || voiceState === "thinking" ? "animate-pulse bg-amber-300" : "bg-[var(--ready)]"}`} /><span className="text-[9px] uppercase tracking-[0.15em] text-[var(--muted-2)]">{busy ? "Running" : "Online"}</span></div>
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col">
          {messages.length === 0 && !liveUserText ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
              <button type="button" onClick={isVoiceActive ? undefined : startVoice} className={`group relative grid size-28 place-items-center rounded-full border transition ${isVoiceActive ? "border-[var(--accent)]/50 bg-[var(--accent)]/[0.08] shadow-[0_0_70px_rgba(177,255,88,.13)]" : "border-white/[0.09] bg-white/[0.025] hover:border-[var(--accent)]/40 hover:bg-[var(--accent)]/[0.05]"}`} aria-label="Start voice conversation">
                <span className={`absolute inset-3 rounded-full border border-white/[0.06] ${voiceState === "listening" ? "animate-pulse" : ""}`} />
                <Icon name={voiceState === "thinking" ? "spark" : "command"} className="size-7 text-[var(--accent)]" />
              </button>
              <h2 className="mt-6 text-2xl font-semibold tracking-[-0.03em] text-white">What should we work through?</h2>
              <p className="mt-2 max-w-lg text-sm leading-6 text-[var(--muted-2)]">Speak naturally or type a command. The CEO separates evidence from judgment and delegates bounded research when the answer needs fresh sources.</p>
              <p className="mt-5 text-[10px] uppercase tracking-[0.17em] text-[var(--accent)]">{stateLabel}</p>
            </div>
          ) : (
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-6 sm:px-8">
              {messages.map((message) => <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}><div className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === "user" ? "bg-white/[0.07] text-white" : "border border-[var(--accent)]/15 bg-[var(--accent)]/[0.045] text-[var(--muted)]"}`}><div className="mb-1 flex items-center gap-2 text-[8px] uppercase tracking-[0.15em] text-[var(--muted-2)]"><span>{message.role === "user" ? "You" : "CEO"}</span><span>·</span><span>{message.modality}</span></div>{message.answer ? <AnswerSections answer={message.answer} sources={message.sources} /> : message.content}</div></div>)}
              {liveUserText && <div className="flex justify-end"><div className="max-w-[85%] rounded-2xl bg-white/[0.07] px-4 py-3 text-sm text-white"><span className="mb-1 block text-[8px] uppercase tracking-[0.15em] text-[var(--muted-2)]">Live transcript</span>{liveUserText}</div></div>}
              {liveAssistantText && <div className="flex justify-start"><div className="max-w-[85%] rounded-2xl border border-[var(--accent)]/15 bg-[var(--accent)]/[0.045] px-4 py-3 text-sm leading-6 text-[var(--muted)]"><span className="mb-1 block text-[8px] uppercase tracking-[0.15em] text-[var(--accent)]">CEO speaking</span>{liveAssistantText}</div></div>}
              {busy && <div className="flex items-center gap-2 text-xs text-[var(--muted-2)]"><span className="size-1.5 animate-pulse rounded-full bg-[var(--accent)]" />Retrieving context and applying governance…</div>}
              <div ref={transcriptEndRef} />
            </div>
          )}

          {error && <div className="mx-4 mb-3 rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3 text-xs leading-5 text-red-200">{error}</div>}
          {isVoiceActive && <div className="mx-4 mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/20 px-4 py-3"><div><p className="text-xs font-medium text-white">{stateLabel}</p><p className="mt-0.5 text-[9px] text-[var(--muted-2)]">Audio is streamed for this session; raw audio is not stored.</p></div><div className="flex gap-2"><button type="button" onClick={toggleMute} className="secondary-button">{muted ? "Unmute" : "Mute"}</button>{voiceState === "speaking" && <button type="button" onClick={interrupt} className="secondary-button">Interrupt</button>}<button type="button" onClick={stopVoice} className="secondary-button">Stop</button></div></div>}
          <form onSubmit={submitText} className="border-t border-white/[0.06] p-4"><div className="flex items-end gap-2 rounded-2xl border border-white/[0.09] bg-black/20 p-2 pl-4 focus-within:border-[var(--accent)]/35"><textarea value={command} onChange={(event) => setCommand(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} rows={1} placeholder="Ask the CEO, set a priority, or request research…" className="max-h-36 min-h-10 min-w-0 flex-1 resize-none bg-transparent py-2 text-sm text-white outline-none placeholder:text-[var(--muted-2)]" disabled={busy} /><button type="button" onClick={isVoiceActive ? stopVoice : startVoice} className={`grid size-10 shrink-0 place-items-center rounded-xl border transition ${isVoiceActive ? "border-[var(--accent)]/35 bg-[var(--accent)]/[0.1] text-[var(--accent)]" : "border-white/[0.08] text-[var(--muted)] hover:text-white"}`} aria-label={isVoiceActive ? "Stop voice" : "Start voice"}><Icon name="command" className="size-4" /></button><button type="submit" disabled={busy || !command.trim()} className="primary-button min-h-10">Send <Icon name="arrow" className="size-3" /></button></div><div className="mt-2 flex items-center justify-between px-1 text-[9px] text-[var(--muted-2)]"><span>Enter to send · Shift + Enter for a new line</span><span>Facts ≠ inferences ≠ recommendations</span></div></form>
        </div>
      </section>

      <aside className="space-y-4">
        <section className="surface p-4"><div className="flex items-center justify-between"><div><p className="eyebrow">Delegation ledger</p><h2 className="mt-1 text-sm font-semibold text-white">Agent tasks</h2></div><Icon name="tasks" className="size-4 text-[var(--accent)]" /></div><div className="mt-4 space-y-2">{tasks.length ? tasks.slice(0, 8).map((task) => <div key={task.id} className="rounded-xl border border-white/[0.06] bg-white/[0.018] p-3"><div className="flex items-start justify-between gap-3"><p className="line-clamp-2 text-xs font-medium leading-5 text-white">{task.title}</p><span className={`mt-1 size-1.5 shrink-0 rounded-full ${task.status === "completed" ? "bg-[var(--ready)]" : task.status === "failed" ? "bg-red-400" : task.status === "cancelled" ? "bg-white/30" : "animate-pulse bg-amber-300"}`} /></div><div className="mt-2 flex items-center justify-between text-[8px] uppercase tracking-[0.12em] text-[var(--muted-2)]"><span>{task.agentName}</span><span>{task.status} · {timeLabel(task.createdAt)}</span></div>{(task.status === "queued" || task.status === "running") && <button type="button" onClick={() => void cancelTask(task.id)} className="mt-2 text-[9px] font-medium text-red-200/70 transition hover:text-red-200">Cancel task</button>}</div>) : <div className="rounded-xl border border-dashed border-white/[0.07] px-4 py-8 text-center text-xs leading-5 text-[var(--muted-2)]">Delegated work will appear here with persisted status.</div>}</div></section>
        <section className="surface p-4"><p className="eyebrow">Runtime contract</p><div className="mt-3 space-y-3">{[["01", "Ground first", "Accepted memory and authorized knowledge only."], ["02", "Label judgment", "Facts, inference, and recommendations stay distinct."], ["03", "Bound delegation", "One Research child run; no recursive agents."], ["04", "Human review", "Research can propose memory, never approve it."]].map(([number, title, detail]) => <div key={number} className="flex gap-3"><span className="font-mono text-[9px] text-[var(--accent)]">{number}</span><div><p className="text-xs font-medium text-white">{title}</p><p className="mt-0.5 text-[10px] leading-4 text-[var(--muted-2)]">{detail}</p></div></div>)}</div></section>
      </aside>
    </div>
  );
}
