export function microphoneErrorMessage(error: unknown): string {
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "Microphone permission was denied. Allow it in browser settings or use text mode.";
  }
  if (error instanceof DOMException && error.name === "NotFoundError") {
    return "No microphone was found. Connect one or use text mode.";
  }
  return error instanceof Error ? error.message : "Voice could not start.";
}

export function voiceStateForEvent(type: string): "listening" | "thinking" | "speaking" | "error" | undefined {
  if (type === "input_audio_buffer.speech_started" || type === "response.done") return "listening";
  if (type === "input_audio_buffer.speech_stopped" || type === "response.created" || type === "response.function_call_arguments.done") return "thinking";
  if (type === "response.output_audio_transcript.delta") return "speaking";
  if (type === "error") return "error";
  return undefined;
}
