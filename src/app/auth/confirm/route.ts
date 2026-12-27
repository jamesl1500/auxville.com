import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { localPath } from "@/lib/paths";
import { createClient } from "@/lib/supabase/server";

// Email links land here. Supabase's default emails send `code`; templates that work
// across devices send `token_hash` and `type` instead.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  const supabase = await createClient();

  let ok = false;
  if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  } else if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  }
  const target = ok ? localPath(params.get("next")) : "/login?link=expired";
  return NextResponse.redirect(new URL(target, request.url));
}
