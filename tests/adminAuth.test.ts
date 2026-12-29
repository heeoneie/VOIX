import { test } from "node:test";
import assert from "node:assert/strict";
import { adminGate, needsAdmin } from "../lib/adminAuth.ts";

const basic = (user: string, password: string) =>
  "Basic " + Buffer.from(`${user}:${password}`).toString("base64");

test("관리자 화면과 응답을 읽거나 바꾸는 API는 인증이 필요하다", () => {
  assert.equal(needsAdmin("GET", "/admin"), true);
  assert.equal(needsAdmin("GET", "/admin/dashboard"), true);
  assert.equal(needsAdmin("GET", "/api/responses"), true);
  assert.equal(needsAdmin("HEAD", "/api/responses"), true);
  assert.equal(needsAdmin("POST", "/api/analyze"), true);
  assert.equal(needsAdmin("POST", "/api/seed"), true);
});

test("설문 참여자가 쓰는 경로는 열려 있다", () => {
  assert.equal(needsAdmin("POST", "/api/responses"), false);
  assert.equal(needsAdmin("POST", "/api/process-answer"), false);
  assert.equal(needsAdmin("GET", "/survey/demo"), false);
});

test("비밀번호가 맞아야 통과한다", async () => {
  const gate = (authorization: string | null, password?: string) =>
    adminGate({ authorization, secFetchSite: null, method: "GET", password });
  assert.equal(await gate(basic("admin", "비밀-pw:1"), "비밀-pw:1"), null);
  assert.equal(await gate(basic("admin", "비밀-pw:1").replace("Basic", "basic"), "비밀-pw:1"), null);
  assert.equal(await gate(basic("admin", "wrong"), "비밀-pw:1"), 401);
  assert.equal(await gate(null, "비밀-pw:1"), 401);
  assert.equal(await gate("Basic %%%", "비밀-pw:1"), 401);
});

test("비밀번호를 설정하지 않으면 열리지 않고 막힌다", async () => {
  for (const password of [undefined, "", "  "]) {
    assert.equal(
      await adminGate({ authorization: basic("admin", password ?? ""), secFetchSite: null, method: "GET", password }),
      503
    );
  }
});

test("다른 사이트가 관리자 브라우저로 보낸 변경 요청은 막는다", async () => {
  const input = { authorization: basic("a", "pw"), password: "pw" };
  assert.equal(await adminGate({ ...input, method: "POST", secFetchSite: "cross-site" }), 403);
  assert.equal(await adminGate({ ...input, method: "POST", secFetchSite: "same-origin" }), null);
  assert.equal(await adminGate({ ...input, method: "GET", secFetchSite: "cross-site" }), null);
});
