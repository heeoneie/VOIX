"use client";

import { useRef, useCallback } from "react";
import { Mic, Square } from "lucide-react";
import { useSurveyStore } from "@/stores/surveyStore";
import { beginTurn } from "@/lib/latency";
import { pickRecordingMimeType } from "@/lib/recordingFormat";

// 말소리에는 충분하고, 10분을 녹음해도 업로드 한도(4MB) 안에 든다
const AUDIO_BITS_PER_SECOND = 32_000;

interface VoiceRecorderProps {
  onRecordingComplete: (audioBlob: Blob, durationSec: number) => void;
}

export default function VoiceRecorder({
  onRecordingComplete,
}: VoiceRecorderProps) {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const stoppedAtRef = useRef(0);
  const phase = useSurveyStore((s) => s.phase);
  const setPhase = useSurveyStore((s) => s.setPhase);
  const setError = useSurveyStore((s) => s.setError);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // 권한 대기 중에 단계가 바뀌었으면(예: TTS 오류) 녹음을 시작하지 않고 마이크를 놓는다
      const current = useSurveyStore.getState().phase;
      if (current !== "idle" && current !== "speaking") {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: pickRecordingMimeType((type) => MediaRecorder.isTypeSupported(type)),
        audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
      });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        // onstop은 정지 후 늦게 호출될 수 있어, 정지 버튼을 누른 시각 기준으로 계산
        const durationSec = (stoppedAtRef.current - startedAtRef.current) / 1000;
        const blob = new Blob(chunksRef.current, { type: mediaRecorder.mimeType });
        stream.getTracks().forEach((track) => track.stop());
        onRecordingComplete(blob, durationSec);
      };

      mediaRecorder.onstart = () => {
        startedAtRef.current = performance.now();
      };
      mediaRecorder.start();
      setPhase("recording");
    } catch {
      setError("마이크 접근 권한이 필요합니다.");
    }
  }, [onRecordingComplete, setPhase, setError]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === "recording") {
      stoppedAtRef.current = performance.now();
      beginTurn();
      mediaRecorderRef.current.stop();
      setPhase("uploading");
    }
  }, [setPhase]);

  const isRecording = phase === "recording";
  const canRecord = phase === "idle" || phase === "speaking";

  return (
    <button
      onClick={isRecording ? stopRecording : startRecording}
      disabled={!canRecord && !isRecording}
      className={`flex h-20 w-20 items-center justify-center rounded-full transition-all ${
        isRecording
          ? "animate-pulse bg-red-500 text-white"
          : canRecord
            ? "bg-blue-600 text-white hover:bg-blue-700"
            : "cursor-not-allowed bg-gray-300 text-gray-500"
      }`}
    >
      {isRecording ? <Square size={32} /> : <Mic size={32} />}
    </button>
  );
}
