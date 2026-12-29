import type { Answer } from "@/types/survey";

// 로그인 없이 열린 설문 API로 들어오는 값을 검사한다

// Vercel 함수의 요청 본문 한도가 4.5MB라 폼 여유분을 빼고 잡는다
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
export const MAX_QUESTIONS = 5;
export const MAX_QUESTION_CHARS = 1000;
export const MAX_TRANSCRIPT_CHARS = 5000;

const AUDIO_EXTENSIONS = new Map([
  ["audio/webm", "webm"],
  ["audio/mp4", "mp4"],
]);

export function isSurveyId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(value);
}

export function isShortText(value: unknown, maxChars: number): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= maxChars;
}

export function baseMimeType(type: string): string {
  return type.split(";")[0].trim().toLowerCase();
}

export function audioExtension(type: string): string | null {
  return AUDIO_EXTENSIONS.get(baseMimeType(type)) ?? null;
}

export function checkAudio(file: {
  size: number;
  type: string;
}): { status: 400 | 413 | 415; error: string } | null {
  if (file.size === 0) return { status: 400, error: "녹음된 소리가 없습니다." };
  if (file.size > MAX_AUDIO_BYTES) return { status: 413, error: "녹음이 너무 깁니다." };
  if (!audioExtension(file.type)) return { status: 415, error: "지원하지 않는 녹음 형식입니다." };
  return null;
}

function parseAnswer(value: unknown): Answer | null {
  if (typeof value !== "object" || value === null) return null;
  const a = value as Record<string, unknown>;
  const index = a.question_index;
  const duration = a.duration_sec;

  if (typeof index !== "number" || !Number.isInteger(index) || index < 0 || index >= MAX_QUESTIONS) return null;
  if (!isShortText(a.question_text, MAX_QUESTION_CHARS)) return null;
  // 말소리가 없으면 전사가 빈 문자열일 수 있다
  if (typeof a.transcript !== "string" || a.transcript.length > MAX_TRANSCRIPT_CHARS) return null;
  if (typeof a.audio_url !== "string" || a.audio_url.length > 500) return null;
  if (duration !== undefined && (typeof duration !== "number" || !(duration >= 0 && duration < 86400))) return null;

  return {
    question_index: index,
    question_text: a.question_text,
    transcript: a.transcript,
    audio_url: a.audio_url,
    ...(duration !== undefined && { duration_sec: duration as number }),
  };
}

export function parseCompletedResponse(
  body: unknown
): { survey_id: string; answers: Answer[] } | null {
  if (typeof body !== "object" || body === null) return null;
  const { survey_id, answers } = body as Record<string, unknown>;
  if (!isSurveyId(survey_id) || !Array.isArray(answers)) return null;
  if (answers.length === 0 || answers.length > MAX_QUESTIONS) return null;

  const parsed = answers.map(parseAnswer);
  return parsed.every((a): a is Answer => a !== null) ? { survey_id, answers: parsed } : null;
}

// 다음 단계가 거절하지 않도록 자른다. 이모지가 반으로 잘리면 남은 반쪽도 버린다
export function clip(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars).replace(/[\uD800-\uDBFF]$/, "");
}
