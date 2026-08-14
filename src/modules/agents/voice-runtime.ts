export function microphoneErrorMessage(error: unknown): string {
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "Microphone permission was denied. Allow microphone access in your browser settings, then reconnect Thameem.";
  }
  if (error instanceof DOMException && error.name === "NotFoundError") {
    return "No microphone was found. Connect one, then reconnect Thameem.";
  }
  return error instanceof Error ? error.message : "Voice could not start.";
}

export function hasThameemWakePhrase(transcript: string): boolean {
  return /\b(?:thameem|tameem|tamim|shameem|sameem)\b/i.test(transcript);
}

export function hasThameemSleepPhrase(transcript: string): boolean {
  return /\b(?:that(?:'s| is) all|go to sleep|stand by|goodbye|bye thameem|stop listening)\b/i.test(transcript);
}

export function isOnlyThameemAddress(transcript: string): boolean {
  return /^(?:hi|hey|hello|okay|ok)?[\s,.!]*(?:thameem|tameem|tamim|shameem|sameem)[\s,.!?]*$/i.test(transcript.trim());
}

const INTERNAL_ROUTES = {
  workspace: "/workspace",
  "command center": "/workspace",
  agents: "/agents",
  tasks: "/tasks",
  leads: "/leads",
  content: "/content",
  knowledge: "/knowledge",
  memory: "/memory",
  search: "/search",
} as const;

export function internalRouteForCommand(transcript: string): string | undefined {
  const normalized = transcript.toLowerCase().replace(/[.,!?]/g, " ").replace(/\s+/g, " ").trim();
  if (!/\b(?:open|show|go to|take me to|navigate to)\b/.test(normalized)) return undefined;
  for (const [label, route] of Object.entries(INTERNAL_ROUTES)) {
    if (new RegExp(`\\b${label.replace(" ", "\\s+")}\\b`).test(normalized)) return route;
  }
  return undefined;
}

export function isResearchCommand(transcript: string): boolean {
  if (/\b(?:ask|tell|have)\s+(?:the\s+)?(?:cmo|sales)\b/i.test(transcript)) return false;
  return /\b(?:research|investigate|look into|find out|market research|competitive analysis|competitor|market size)\b/i.test(transcript)
    || /\b(?:best|top|strongest)\b.{0,50}\b(?:industr(?:y|ies)|markets?|verticals?|segments?)\b/i.test(transcript);
}

export function voiceStateForEvent(type: string): "listening" | "thinking" | "speaking" | "error" | undefined {
  if (type === "input_audio_buffer.speech_started" || type === "response.done") return "listening";
  if (type === "input_audio_buffer.speech_stopped" || type === "response.created" || type === "response.function_call_arguments.done") return "thinking";
  if (type === "response.output_audio_transcript.delta") return "speaking";
  if (type === "error") return "error";
  return undefined;
}
