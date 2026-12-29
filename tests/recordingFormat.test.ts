import { test } from "node:test";
import assert from "node:assert/strict";
import { pickRecordingMimeType } from "../lib/recordingFormat.ts";

test("webm을 못 쓰는 브라우저에서는 mp4로 녹음한다", () => {
  assert.equal(pickRecordingMimeType(() => true), "audio/webm;codecs=opus");
  assert.equal(pickRecordingMimeType((t) => t === "audio/mp4"), "audio/mp4");
  assert.equal(pickRecordingMimeType(() => false), undefined);
});
