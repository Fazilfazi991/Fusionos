"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Icon } from "@/components/fusion-icons";
import { createLocalWakeWordListener, localWakeWordErrorMessage, type LocalWakeWordListener, type WakeWordStatus } from "@/modules/agents/local-wake-word";
import type { CeoAnswer, CommandResponse, GroundingSource } from "@/modules/agents/runtime-types";
import { hasThameemSleepPhrase, hasThameemWakePhrase, internalRouteForCommand, isOnlyThameemAddress, microphoneErrorMessage } from "@/modules/agents/voice-runtime";

type VoiceState = "checking" | "installing" | "standby" | "connecting" | "listening" | "thinking" | "speaking" | "error";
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
  const visibleSections = sections.filter(([, items]) => items.length);
  return <div><p>{answer.answer}</p>{visibleSections.length || sources?.length ? <details className="mt-3 rounded-xl border border-white/[0.06] bg-black/15 p-3"><summary className="cursor-pointer text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-2)]">Sources &amp; reasoning</summary><div className="mt-3 grid gap-2 sm:grid-cols-2">{visibleSections.map(([label, items]) => <div key={label}><p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">{label}</p><ul className="mt-1 space-y-1 text-[11px] leading-4 text-[var(--muted-2)]">{items.map((item) => <li key={item}>• {item}</li>)}</ul></div>)}</div>{sources?.length ? <div className="mt-3 flex flex-wrap gap-1.5">{sources.slice(0, 8).map((source, index) => source.url ? <a key={`${source.url}-${index}`} href={source.url} target="_blank" rel="noreferrer" className="rounded-full border border-white/[0.07] px-2 py-1 text-[8px] text-[var(--muted-2)] hover:text-white">{source.title}</a> : <span key={`${source.title}-${index}`} className="rounded-full border border-white/[0.07] px-2 py-1 text-[8px] text-[var(--muted-2)]">{source.title}</span>)}</div> : null}</details> : null}</div>;
}

export function CommandCenter({ initialConversationId, initialMessages, initialTasks, organizationName }: { initialConversationId?: string; initialMessages: Message[]; initialTasks: Task[]; organizationName: string }) {
  const router = useRouter();
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [messages, setMessages] = useState(initialMessages);
  const [tasks, setTasks] = useState(initialTasks);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [voiceState, setVoiceState] = useState<VoiceState>("checking");
  const [muted, setMuted] = useState(false);
  const [liveUserText, setLiveUserText] = useState("");
  const [liveAssistantText, setLiveAssistantText] = useState("");
  const [awake, setAwake] = useState(false);

  const pcRef = useRef<RTCPeerConnection | undefined>(undefined);
  const dcRef = useRef<RTCDataChannel | undefined>(undefined);
  const streamRef = useRef<MediaStream | undefined>(undefined);
  const audioRef = useRef<HTMLAudioElement | undefined>(undefined);
  const wakeListenerRef = useRef<LocalWakeWordListener | undefined>(undefined);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const startingRef = useRef(false);
  const wakeStartingRef = useRef(false);
  const speakingRef = useRef(false);
  const responseActiveRef = useRef(false);
  const sleepAfterResponseRef = useRef(false);
  const liveUserTextRef = useRef("");
  const navigateAfterResponseRef = useRef<string | undefined>(undefined);
  const commandInFlightRef = useRef(false);

  useEffect(() => { transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, liveAssistantText, liveUserText]);
  useEffect(() => {
    const timer = window.setTimeout(() => { void startLocalWakeWord(false); }, 250);
    return () => { window.clearTimeout(timer); shutdownAll(); };
    // The local wake listener intentionally starts once when this client surface mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!busy) return;
    let active = true;
    async function refreshPersistedTasks() {
      try {
        const response = await fetch("/api/agent/tasks", { cache: "no-store" });
        const data = await response.json() as { tasks?: Task[] };
        if (active && response.ok && data.tasks) setTasks(data.tasks);
      } catch { /* The command response remains the authoritative fallback. */ }
    }
    void refreshPersistedTasks();
    const interval = window.setInterval(() => { void refreshPersistedTasks(); }, 1000);
    return () => { active = false; window.clearInterval(interval); };
  }, [busy]);

  async function runCommand(text: string): Promise<CommandResponse> {
    const clean = text.trim();
    if (!clean) throw new Error("I did not hear a complete command. Please say it again.");
    setError(undefined);
    setBusy(true);
    commandInFlightRef.current = true;
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: "user", content: clean, createdAt: new Date().toISOString(), modality: "voice" }]);
    try {
      const response = await fetch("/api/agent/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: clean, conversationId, modality: "voice" }),
      });
      const data = await response.json() as CommandResponse & { message?: string };
      if (!response.ok) throw new Error(data.message || "Thameem could not complete the command.");
      setConversationId(data.conversationId);
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", content: answerText(data.answer), answer: data.answer, sources: data.sources, createdAt: new Date().toISOString(), modality: "voice" }]);
      if (data.research) {
        setTasks((current) => [{ id: data.research!.taskId, title: "Delegated research", status: "completed", agentName: "Research Agent", createdAt: new Date().toISOString(), errorCode: null }, ...current.filter((task) => task.id !== data.research!.taskId)]);
      }
      if (data.delegation) {
        setTasks((current) => [{ id: data.delegation!.taskId, title: data.delegation!.title, status: data.delegation!.resultSummary ? "completed" : data.delegation!.status, agentName: data.delegation!.agentName, createdAt: new Date().toISOString(), errorCode: null }, ...current.filter((task) => task.id !== data.delegation!.taskId)]);
      }
      return data;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The command failed.");
      throw cause;
    } finally {
      commandInFlightRef.current = false;
      setBusy(false);
    }
  }

  function sendRealtime(event: object) {
    if (dcRef.current?.readyState === "open") dcRef.current.send(JSON.stringify(event));
  }

  function closeRealtimeResources() {
    dcRef.current?.close();
    pcRef.current?.close();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (audioRef.current) audioRef.current.srcObject = null;
    dcRef.current = undefined;
    pcRef.current = undefined;
    streamRef.current = undefined;
    audioRef.current = undefined;
    speakingRef.current = false;
    responseActiveRef.current = false;
    setMuted(false);
  }

  function shutdownAll() {
    wakeListenerRef.current?.stop();
    wakeListenerRef.current = undefined;
    closeRealtimeResources();
  }

  async function startLocalWakeWord(allowSetup = false) {
    if (wakeStartingRef.current) return;
    wakeStartingRef.current = true;
    wakeListenerRef.current?.stop();
    wakeListenerRef.current = undefined;
    closeRealtimeResources();
    setAwake(false);
    setLiveAssistantText("");
    setLiveUserText("");
    try {
      const listener = await createLocalWakeWordListener({
        allowSetup,
        onStatus(status: WakeWordStatus) {
          setVoiceState(status === "installing" ? "installing" : status === "standby" ? "standby" : "checking");
        },
        onTranscript(transcript) {
          if (!hasThameemWakePhrase(transcript)) return;
          void activateThameem(transcript);
        },
        onError(cause) {
          setVoiceState("error");
          setError(localWakeWordErrorMessage(cause));
        },
      });
      wakeListenerRef.current = listener;
      setError(undefined);
    } catch (cause) {
      setVoiceState("error");
      setError(localWakeWordErrorMessage(cause));
    } finally {
      wakeStartingRef.current = false;
    }
  }

  async function activateThameem(wakeTranscript: string) {
    if (startingRef.current || awake) return;
    wakeListenerRef.current?.stop();
    wakeListenerRef.current = undefined;
    setAwake(true);
    await startRealtime(wakeTranscript);
  }

  async function returnToWakeMode() {
    sleepAfterResponseRef.current = false;
    closeRealtimeResources();
    setAwake(false);
    await startLocalWakeWord(false);
  }

  function interruptSpeech() {
    if (responseActiveRef.current) sendRealtime({ type: "response.cancel" });
    speakingRef.current = false;
    if (audioRef.current) audioRef.current.muted = true;
    window.setTimeout(() => { if (audioRef.current) audioRef.current.muted = false; }, 120);
    setVoiceState("listening");
  }

  async function handleRealtimeEvent(raw: string) {
    const event = JSON.parse(raw) as Record<string, unknown>;
    const type = String(event.type ?? "");
    if (type === "input_audio_buffer.speech_started") {
      if (speakingRef.current) interruptSpeech();
      setVoiceState("listening");
      setLiveUserText("");
      setLiveAssistantText("");
    } else if (type === "input_audio_buffer.speech_stopped" || type === "response.created") {
      if (type === "response.created") responseActiveRef.current = true;
      setVoiceState("thinking");
    } else if (type === "conversation.item.input_audio_transcription.completed") {
      const transcript = String(event.transcript ?? "").trim();
      if (!transcript) return;
      liveUserTextRef.current = transcript;
      setLiveUserText(transcript);
      if (isOnlyThameemAddress(transcript)) {
        setVoiceState("listening");
        return;
      }
      if (commandInFlightRef.current) {
        setLiveUserText("Still working on the current task…");
        return;
      }
      if (hasThameemSleepPhrase(transcript)) {
        sleepAfterResponseRef.current = true;
        sendRealtime({ type: "response.create", response: { instructions: "Say exactly: Okay Fazil, I'll be here when you need me." } });
        return;
      }
      const internalRoute = internalRouteForCommand(transcript);
      if (internalRoute) {
        navigateAfterResponseRef.current = internalRoute;
        const destination = internalRoute === "/workspace" ? "the Command Center" : internalRoute.slice(1);
        sendRealtime({ type: "response.create", response: { instructions: `Say exactly: Opening ${destination}.` } });
        return;
      }
      sendRealtime({
        type: "response.create",
        response: { instructions: "Respond as Thameem. For every business question, requested internal assignment, memory request, or action, call ask_fusion_ceo with the exact transcript. Keep the spoken exchange concise." },
      });
    } else if (type === "response.output_audio_transcript.delta") {
      speakingRef.current = true;
      setVoiceState("speaking");
      setLiveAssistantText((current) => current + String(event.delta ?? ""));
    } else if (type === "response.done") {
      responseActiveRef.current = false;
      speakingRef.current = false;
      if (navigateAfterResponseRef.current) {
        const destination = navigateAfterResponseRef.current;
        navigateAfterResponseRef.current = undefined;
        router.push(destination);
        return;
      }
      if (sleepAfterResponseRef.current) {
        window.setTimeout(() => { void returnToWakeMode(); }, 250);
        return;
      }
      setVoiceState("listening");
      window.setTimeout(() => {
        setLiveAssistantText("");
        setLiveUserText("");
      }, 700);
    } else if (type === "response.function_call_arguments.done" && event.name === "ask_fusion_ceo") {
      setVoiceState("thinking");
      try {
        const args = JSON.parse(String(event.arguments ?? "{}")) as { command?: string };
        const result = await runCommand(args.command ?? liveUserTextRef.current);
        sendRealtime({ type: "conversation.item.create", item: { type: "function_call_output", call_id: event.call_id, output: JSON.stringify({ answer: result.answer.answer, facts: result.answer.facts, retrieved_knowledge: result.answer.retrieved_knowledge, inferences: result.answer.inferences, recommendations: result.answer.recommendations, missing_information: result.answer.missing_information, delegation: result.delegation ?? null, memory_proposal: result.memoryProposal ?? null }) } });
        sendRealtime({ type: "response.create", response: { instructions: "Speak the governed tool result faithfully in Thameem's concise, decisive voice. Never claim an external action occurred unless the tool result explicitly confirms it." } });
      } catch (cause) {
        sendRealtime({ type: "conversation.item.create", item: { type: "function_call_output", call_id: event.call_id, output: JSON.stringify({ error: cause instanceof Error ? cause.message : "Command failed" }) } });
        sendRealtime({ type: "response.create", response: { instructions: "Briefly explain that the governed command failed and ask Fazil to say the request again." } });
      }
    } else if (type === "error") {
      const realtimeError = event.error && typeof event.error === "object" ? event.error as Record<string, unknown> : {};
      const code = String(realtimeError.code ?? "REALTIME_ERROR");
      const detail = String(realtimeError.message ?? "The Realtime service rejected an event.");
      if (code === "response_cancel_not_active") {
        speakingRef.current = false;
        responseActiveRef.current = false;
        setVoiceState("listening");
        return;
      }
      console.error("Realtime event error", { code, type: realtimeError.type, param: realtimeError.param });
      setVoiceState("error");
      setError(`Thameem's live conversation stopped (${code}): ${detail}`);
    }
  }

  async function startRealtime(wakeTranscript: string) {
    if (startingRef.current) return;
    startingRef.current = true;
    setVoiceState("connecting");
    setError(undefined);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 180));
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser does not expose microphone access.");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      streamRef.current = stream;
      const tokenResponse = await fetch("/api/realtime/token", { method: "POST" });
      const tokenData = await tokenResponse.json() as { value?: string; message?: string };
      if (!tokenResponse.ok || !tokenData.value) throw new Error(tokenData.message || "Could not create Thameem's conversation.");

      const pc = new RTCPeerConnection();
      pcRef.current = pc;
      const audio = document.createElement("audio");
      audio.autoplay = true;
      audioRef.current = audio;
      pc.ontrack = (trackEvent) => {
        audio.srcObject = trackEvent.streams[0];
        void audio.play().catch(() => setError("Chrome blocked Thameem's voice. Allow sound for localhost, then try again."));
      };
      pc.onconnectionstatechange = () => {
        if (["failed", "disconnected"].includes(pc.connectionState)) {
          setError("Thameem's live connection was lost. Local wake mode has been restored.");
          void returnToWakeMode();
        }
      };
      for (const track of stream.getTracks()) pc.addTrack(track, stream);
      const dc = pc.createDataChannel("oai-events");
      dcRef.current = dc;
      dc.addEventListener("message", (messageEvent) => { void handleRealtimeEvent(messageEvent.data as string); });
      dc.addEventListener("open", () => {
        setVoiceState("thinking");
        sendRealtime({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: wakeTranscript }] } });
        sendRealtime({ type: "response.create", response: { instructions: "The user just woke you. Begin: Hey Fazil, I'm here. If they only said the wake phrase, ask: What do you want to work on? If they included a request, call ask_fusion_ceo for it after the brief greeting." } });
      });
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const sdpResponse = await fetch("https://api.openai.com/v1/realtime/calls", { method: "POST", body: offer.sdp, headers: { Authorization: `Bearer ${tokenData.value}`, "Content-Type": "application/sdp" } });
      if (!sdpResponse.ok) {
        const detail = (await sdpResponse.text()).slice(0, 500);
        throw new Error(`OpenAI did not accept Thameem's Realtime session (${sdpResponse.status}): ${detail}`);
      }
      await pc.setRemoteDescription({ type: "answer", sdp: await sdpResponse.text() });
    } catch (cause) {
      closeRealtimeResources();
      setAwake(false);
      await startLocalWakeWord(false);
      setError(microphoneErrorMessage(cause));
    } finally {
      startingRef.current = false;
    }
  }

  function toggleMute() {
    const next = !muted;
    streamRef.current?.getAudioTracks().forEach((track) => { track.enabled = !next; });
    setMuted(next);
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

  const realtimeActive = awake && ["connecting", "listening", "thinking", "speaking"].includes(voiceState);
  const stateLabel = voiceState === "checking" ? "Checking local wake mode" : voiceState === "installing" ? "Installing Chrome's local speech model" : voiceState === "standby" ? "Say 'Hi Thameem'" : voiceState === "connecting" ? "Connecting Thameem" : voiceState === "listening" ? (muted ? "Microphone muted" : "Listening") : voiceState === "thinking" ? "Thinking" : voiceState === "speaking" ? "Speaking" : "Voice unavailable";

  return (
    <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="surface relative flex h-[min(760px,calc(100vh-150px))] min-h-[560px] flex-col overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(circle_at_50%_0%,rgba(177,255,88,.10),transparent_68%)]" />
        <div className="relative flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[var(--accent)] text-[#07110f]"><Icon name="spark" className="size-4" /></span><div><p className="text-sm font-semibold text-white">Thameem</p><p className="mt-0.5 text-[10px] text-[var(--muted-2)]">CEO / Orchestrator · Grounded in {organizationName}</p></div></div>
          <div className="flex items-center gap-2"><span className={`size-1.5 rounded-full ${voiceState === "error" ? "bg-red-400" : voiceState === "thinking" || busy ? "animate-pulse bg-amber-300" : "bg-[var(--ready)]"}`} /><span className="text-[9px] uppercase tracking-[0.15em] text-[var(--muted-2)]">{stateLabel}</span></div>
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col">
          {messages.length === 0 && !liveUserText ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
              <div className={`group relative grid size-32 place-items-center rounded-full border transition ${realtimeActive ? "border-[var(--accent)]/60 bg-[var(--accent)]/[0.1] shadow-[0_0_80px_rgba(177,255,88,.16)]" : "border-white/[0.09] bg-white/[0.025]"}`} aria-label="Thameem voice status">
                <span className={`absolute inset-3 rounded-full border border-white/[0.06] ${voiceState === "standby" || voiceState === "listening" ? "animate-pulse" : ""}`} />
                <Icon name={voiceState === "thinking" ? "spark" : "command"} className="size-8 text-[var(--accent)]" />
              </div>
              <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Thameem · CEO / Orchestrator</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-white">{awake ? stateLabel : "Say 'Hi Thameem'"}</h2>
              <p className="mt-3 max-w-lg text-sm leading-6 text-[var(--muted-2)]">The wake phrase stays on this device. After Thameem answers, keep talking naturally. Say &quot;Okay Thameem, that&apos;s all&quot; to return to private wake mode.</p>
              <div className="mt-7 flex items-center gap-6 text-[10px] uppercase tracking-[0.15em] text-[var(--muted-2)]"><span className={voiceState === "listening" ? "text-[var(--accent)]" : ""}>● Listening</span><span className={voiceState === "thinking" ? "text-amber-300" : ""}>◉ Thinking</span><span className={voiceState === "speaking" ? "text-white" : ""}>◖ Speaking</span></div>
            </div>
          ) : (
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-7">
              {messages.map((message) => <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}><div className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === "user" ? "bg-white/[0.07] text-white" : "border border-[var(--accent)]/15 bg-[var(--accent)]/[0.045] text-[var(--muted)]"}`}><div className="mb-1 flex items-center gap-2 text-[8px] uppercase tracking-[0.15em] text-[var(--muted-2)]"><span>{message.role === "user" ? "You" : "Thameem"}</span><span>·</span><span>voice</span></div>{message.answer ? <AnswerSections answer={message.answer} sources={message.sources} /> : message.content}</div></div>)}
              {liveUserText && <div className="flex justify-end"><div className="max-w-[85%] rounded-2xl bg-white/[0.07] px-4 py-3 text-sm text-white"><span className="mb-1 block text-[8px] uppercase tracking-[0.15em] text-[var(--muted-2)]">You · live</span>{liveUserText}</div></div>}
              {liveAssistantText && <div className="flex justify-start"><div className="max-w-[85%] rounded-2xl border border-[var(--accent)]/15 bg-[var(--accent)]/[0.045] px-4 py-3 text-sm leading-6 text-[var(--muted)]"><span className="mb-1 block text-[8px] uppercase tracking-[0.15em] text-[var(--accent)]">Thameem · speaking</span>{liveAssistantText}</div></div>}
              {busy && <div className="flex items-center gap-2 text-xs text-[var(--muted-2)]"><span className="size-1.5 animate-pulse rounded-full bg-[var(--accent)]" />Applying company context and governance…</div>}
              <div ref={transcriptEndRef} />
            </div>
          )}

          {error && <div className="mx-4 mb-3 rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3 text-xs leading-5 text-red-200">{error}</div>}
          {realtimeActive && <div className="mx-4 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/20 px-4 py-3"><div><p className="text-xs font-medium text-white">{stateLabel}</p><p className="mt-0.5 text-[9px] text-[var(--muted-2)]">Live conversation active · Barge-in enabled · Raw audio not stored.</p></div><div className="flex gap-2"><button type="button" onClick={toggleMute} className="secondary-button">{muted ? "Unmute" : "Mute"}</button>{voiceState === "speaking" && <button type="button" onClick={interruptSpeech} className="secondary-button">Interrupt</button>}<button type="button" onClick={() => void returnToWakeMode()} className="secondary-button">End conversation</button></div></div>}
          {!awake && voiceState === "standby" && <div className="mx-4 mb-4 rounded-xl border border-[var(--accent)]/15 bg-[var(--accent)]/[0.035] px-4 py-3"><p className="text-xs font-medium text-white">Private wake mode</p><p className="mt-0.5 text-[9px] text-[var(--muted-2)]">Listening is processed on-device. Nothing is streamed to OpenAI until the wake phrase is detected.</p></div>}
          {voiceState === "error" && <div className="border-t border-white/[0.06] p-4"><button type="button" onClick={() => void startLocalWakeWord(true)} className="primary-button w-full justify-center">Enable &quot;Hi Thameem&quot;</button><p className="mt-2 text-center text-[9px] leading-4 text-[var(--muted-2)]">One-time Chrome permission/model setup. Future activation is voice-only.</p></div>}
        </div>
      </section>

      <aside className="space-y-4">
        <section className="surface p-4"><div className="flex items-center justify-between"><div><p className="eyebrow">Delegation ledger</p><h2 className="mt-1 text-sm font-semibold text-white">Agent tasks</h2></div><Icon name="tasks" className="size-4 text-[var(--accent)]" /></div><div className="mt-4 space-y-2">{tasks.length ? tasks.slice(0, 8).map((task) => <div key={task.id} className="rounded-xl border border-white/[0.06] bg-white/[0.018] p-3"><div className="flex items-start justify-between gap-3"><p className="line-clamp-2 text-xs font-medium leading-5 text-white">{task.title}</p><span className={`mt-1 size-1.5 shrink-0 rounded-full ${task.status === "completed" ? "bg-[var(--ready)]" : task.status === "failed" ? "bg-red-400" : task.status === "cancelled" ? "bg-white/30" : "animate-pulse bg-amber-300"}`} /></div><div className="mt-2 flex items-center justify-between text-[8px] uppercase tracking-[0.12em] text-[var(--muted-2)]"><span>{task.agentName}</span><span>{task.status} · {timeLabel(task.createdAt)}</span></div>{(task.status === "queued" || task.status === "running") && <button type="button" onClick={() => void cancelTask(task.id)} className="mt-2 text-[9px] font-medium text-red-200/70 transition hover:text-red-200">Cancel task</button>}</div>) : <div className="rounded-xl border border-dashed border-white/[0.07] px-4 py-8 text-center text-xs leading-5 text-[var(--muted-2)]">Delegated work will appear here with persisted status.</div>}</div></section>
        <details className="surface p-4"><summary className="cursor-pointer text-[9px] font-semibold uppercase tracking-[0.15em] text-[var(--muted-2)]">How Thameem operates</summary><div className="mt-3 space-y-3">{[["01", "Decide clearly", "Concise answers and direct recommendations."], ["02", "Ground first", "Company memory and authorized knowledge before judgment."], ["03", "Delegate safely", "Bounded internal tasks with persisted status."], ["04", "Ask approval", "Sensitive or external actions remain proposals."]].map(([number, title, detail]) => <div key={number} className="flex gap-3"><span className="font-mono text-[9px] text-[var(--accent)]">{number}</span><div><p className="text-xs font-medium text-white">{title}</p><p className="mt-0.5 text-[10px] leading-4 text-[var(--muted-2)]">{detail}</p></div></div>)}</div></details>
      </aside>
    </div>
  );
}
