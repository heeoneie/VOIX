import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// 서비스 역할 키는 행 단위 보안을 건너뛴다. 서버 코드에서만 부른다
export function createClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
