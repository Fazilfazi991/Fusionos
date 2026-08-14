type Availability = "available" | "downloadable" | "downloading" | "unavailable";

type RecognitionAlternative = { transcript: string };
type RecognitionResult = { isFinal: boolean; length: number; [index: number]: RecognitionAlternative };
type RecognitionEvent = { resultIndex: number; results: { length: number; [index: number]: RecognitionResult } };
type RecognitionErrorEvent = { error: string; message?: string };

type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  processLocally: boolean;
  quality?: "command" | "dictation" | "conversation";
  phrases?: unknown[];
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
  start(): void;
  abort(): void;
};

type RecognitionConstructor = {
  new(): Recognition;
  available?: (options: { langs: string[]; processLocally: boolean; quality?: "command" }) => Promise<Availability>;
  install?: (options: { langs: string[]; processLocally: boolean; quality?: "command" }) => Promise<boolean>;
};

type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
  SpeechRecognitionPhrase?: new(phrase: string, boost: number) => unknown;
};

export type WakeWordStatus = "checking" | "installing" | "standby";

export type LocalWakeWordListener = {
  stop(): void;
};

export class LocalWakeWordError extends Error {
  constructor(public readonly code: "unsupported" | "unavailable" | "setup_required" | "install_failed" | "permission_denied" | "recognition_failed") {
    super(code);
  }
}

export async function createLocalWakeWordListener(args: {
  language?: string;
  allowSetup?: boolean;
  onStatus(status: WakeWordStatus): void;
  onTranscript(transcript: string): void;
  onError(error: LocalWakeWordError): void;
}): Promise<LocalWakeWordListener> {
  const language = args.language ?? "en-US";
  const speechWindow = window as SpeechWindow;
  const RecognitionApi = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  if (!RecognitionApi?.available) throw new LocalWakeWordError("unsupported");

  const options = { langs: [language], processLocally: true, quality: "command" as const };
  args.onStatus("checking");
  const availability = await RecognitionApi.available(options);
  if (availability === "unavailable") throw new LocalWakeWordError("unavailable");
  if (availability === "downloadable" || availability === "downloading") {
    if (!args.allowSetup) throw new LocalWakeWordError("setup_required");
    if (!RecognitionApi.install) throw new LocalWakeWordError("unavailable");
    args.onStatus("installing");
    if (!await RecognitionApi.install(options)) throw new LocalWakeWordError("install_failed");
  }

  const recognition = new RecognitionApi();
  recognition.lang = language;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;
  recognition.processLocally = true;
  recognition.quality = "command";
  if (speechWindow.SpeechRecognitionPhrase) {
    recognition.phrases = ["Hi Thameem", "Hey Thameem", "Thameem", "Tameem", "Tamim"].map(
      (phrase) => new speechWindow.SpeechRecognitionPhrase!(phrase, 10),
    );
  }

  let stopped = false;
  let restartTimer: number | undefined;

  const start = () => {
    if (stopped) return;
    try {
      recognition.start();
      args.onStatus("standby");
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "InvalidStateError") return;
      stopped = true;
      args.onError(new LocalWakeWordError(cause instanceof DOMException && cause.name === "NotAllowedError" ? "setup_required" : "recognition_failed"));
    }
  };

  recognition.onstart = () => args.onStatus("standby");
  recognition.onresult = (event) => {
    for (let resultIndex = event.resultIndex; resultIndex < event.results.length; resultIndex += 1) {
      const result = event.results[resultIndex];
      if (!result) continue;
      const alternatives = Array.from({ length: result.length }, (_, index) => result[index]?.transcript ?? "");
      const transcript = alternatives.join(" ").trim();
      if (transcript) args.onTranscript(transcript);
    }
  };
  recognition.onend = () => {
    if (!stopped) restartTimer = window.setTimeout(start, 150);
  };
  recognition.onerror = (event) => {
    if (event.error === "aborted" || event.error === "no-speech") return;
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      stopped = true;
      args.onError(new LocalWakeWordError("permission_denied"));
      return;
    }
    args.onError(new LocalWakeWordError("recognition_failed"));
  };

  start();
  return {
    stop() {
      stopped = true;
      if (restartTimer !== undefined) window.clearTimeout(restartTimer);
      recognition.abort();
    },
  };
}

export function localWakeWordErrorMessage(error: unknown): string {
  if (!(error instanceof LocalWakeWordError)) return "Local wake-word detection could not start.";
  if (error.code === "unsupported") return "This browser cannot run Thameem's wake word locally. Update to Chrome 150 or newer.";
  if (error.code === "unavailable") return "Chrome's English on-device speech model is unavailable on this device.";
  if (error.code === "setup_required") return "Chrome needs one setup click to install or start its private on-device wake listener. After setup, saying ‘Hi Thameem’ is voice-only.";
  if (error.code === "install_failed") return "Chrome could not install its local English speech model. Check chrome://on-device-internals and retry.";
  if (error.code === "permission_denied") return "Microphone permission was denied. Allow localhost microphone access, then retry local wake mode.";
  return "Chrome's local wake listener stopped unexpectedly. Retry wake mode.";
}
