import { NextRequest, NextResponse } from "next/server";
import { adminGate, needsAdmin } from "@/lib/adminAuth";

const MESSAGES = {
  401: "관리자 비밀번호가 필요합니다.",
  403: "다른 사이트에서 보낸 요청은 처리하지 않습니다.",
  503: "ADMIN_PASSWORD가 설정되지 않아 관리자 기능을 쓸 수 없습니다.",
};

export async function middleware(request: NextRequest) {
  if (!needsAdmin(request.method, request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const status = await adminGate({
    method: request.method,
    authorization: request.headers.get("authorization"),
    secFetchSite: request.headers.get("sec-fetch-site"),
    password: process.env.ADMIN_PASSWORD,
  });
  if (status === null) return NextResponse.next();

  return NextResponse.json(
    { error: MESSAGES[status] },
    {
      status,
      headers: status === 401 ? { "WWW-Authenticate": 'Basic realm="VOIX"' } : {},
    }
  );
}

export const config = {
  matcher: ["/admin/:path*", "/api/analyze", "/api/seed", "/api/responses"],
};
