import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_AUDIO_BYTES,
  audioExtension,
  checkAudio,
  isSurveyId,
  parseCompletedResponse,
  isShortText,
  clip,
} from "../lib/surveyInput.ts";

const answer = {
  question_index: 0,
  question_text: "오늘 어떠셨나요?",
  transcript: "좋았어요",
  audio_url: "demo/1.webm",
  duration_sec: 3.2,
};

test("설문 ID에는 저장 경로를 벗어나는 글자를 받지 않는다", () => {
  assert.equal(isSurveyId("demo-skincare-001"), true);
  for (const bad of ["../other", "a/b", "", "a".repeat(65), null, 3]) {
    assert.equal(isSurveyId(bad), false);
  }
});

test("브라우저별 녹음 형식을 받고 확장자를 맞춘다", () => {
  assert.equal(audioExtension("audio/webm;codecs=opus"), "webm");
  assert.equal(audioExtension("audio/mp4"), "mp4");
  assert.equal(audioExtension("text/html"), null);
  assert.equal(audioExtension("constructor"), null);
});

test("빈 녹음, 너무 큰 녹음, 다른 형식을 구분해 거절한다", () => {
  assert.equal(checkAudio({ size: 1000, type: "audio/mp4" }), null);
  assert.equal(checkAudio({ size: 0, type: "audio/webm" })?.status, 400);
  assert.equal(checkAudio({ size: MAX_AUDIO_BYTES + 1, type: "audio/webm" })?.status, 413);
  assert.equal(checkAudio({ size: 10, type: "text/html" })?.status, 415);
});

test("완료된 응답에서 아는 필드만 남긴다", () => {
  const parsed = parseCompletedResponse({
    survey_id: "demo",
    status: "completed",
    id: "내가-정한-id",
    answers: [{ ...answer, extra: "x" }],
  });
  assert.deepEqual(parsed, { survey_id: "demo", answers: [answer] });
});

test("형식이 틀리거나 너무 긴 응답은 저장하지 않는다", () => {
  const body = { survey_id: "demo", answers: [answer] };
  assert.equal(parseCompletedResponse(null), null);
  assert.equal(parseCompletedResponse({ ...body, answers: [] }), null);
  assert.equal(parseCompletedResponse({ ...body, answers: Array(6).fill(answer) }), null);
  assert.equal(parseCompletedResponse({ ...body, answers: [{ ...answer, transcript: "가".repeat(5001) }] }), null);
  assert.equal(parseCompletedResponse({ ...body, answers: [{ ...answer, question_index: -1 }] }), null);
});

test("빈 전사도 저장한다", () => {
  assert.notEqual(
    parseCompletedResponse({ survey_id: "demo", answers: [{ ...answer, transcript: "" }] }),
    null
  );
});

test("LLM과 TTS에 보내는 글은 길이를 제한한다", () => {
  assert.equal(isShortText("질문", 10), true);
  assert.equal(isShortText("", 10), false);
  assert.equal(isShortText("가".repeat(11), 10), false);
  assert.equal(isShortText({ a: 1 }, 10), false);
});

test("AI가 만든 긴 글은 다음 단계의 한도에 맞춰 자른다", () => {
  assert.equal(clip("짧은 글", 10), "짧은 글");
  assert.equal(clip("가".repeat(11), 10), "가".repeat(10));
  assert.equal(clip("가".repeat(9) + "😀", 10), "가".repeat(9));
});
