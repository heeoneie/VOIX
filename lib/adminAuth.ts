// 관리자 영역 접근 판단. middleware.ts가 모든 요청에 적용한다

export function needsAdmin(method: string, pathname: string): boolean {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return true;
  if (pathname === "/api/analyze" || pathname === "/api/seed") return true;
  // 응답 저장(POST)은 설문 참여자가 쓰고, 그 밖에는 전체 응답을 읽는 요청이다
  return pathname === "/api/responses" && method !== "POST";
}

async function digest(text: string): Promise<Uint8Array> {
  return new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
  );
}

// 해시끼리 끝까지 비교해, 걸린 시간으로 비밀번호를 추측할 수 없게 한다
async function sameText(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  return x.reduce((diff, byte, i) => diff | (byte ^ y[i]), 0) === 0;
}

function passwordFrom(authorization: string | null): string | null {
  if (!authorization || !/^basic /i.test(authorization)) return null;
  try {
    const bytes = Uint8Array.from(atob(authorization.slice(6)), (c) => c.charCodeAt(0));
    const decoded = new TextDecoder().decode(bytes);
    const colon = decoded.indexOf(":");
    return colon < 0 ? null : decoded.slice(colon + 1);
  } catch {
    return null;
  }
}

interface GateInput {
  method: string;
  authorization: string | null;
  secFetchSite: string | null;
  password: string | undefined;
}

// 통과면 null, 아니면 응답할 HTTP 상태. 사용자 이름은 보지 않는다
export async function adminGate(input: GateInput): Promise<401 | 403 | 503 | null> {
  // 비밀번호를 빠뜨린 배포가 응답을 공개하지 않도록 막는다
  if (!input.password?.trim()) return 503;

  const given = passwordFrom(input.authorization);
  if (given === null || !(await sameText(given, input.password))) return 401;

  // 브라우저는 저장된 Basic 인증을 다른 사이트가 시킨 요청에도 붙인다
  const readOnly = input.method === "GET" || input.method === "HEAD";
  if (!readOnly && input.secFetchSite === "cross-site") return 403;
  return null;
}
