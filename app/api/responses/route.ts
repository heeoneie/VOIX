import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parseCompletedResponse } from "@/lib/surveyInput";

// 응답 저장
export async function POST(request: NextRequest) {
  try {
    const response = parseCompletedResponse(await request.json().catch(() => null));
    if (!response) {
      return NextResponse.json(
        { error: "응답 형식이 올바르지 않습니다." },
        { status: 400 }
      );
    }

    const supabase = createClient();

    const { data, error } = await supabase
      .from("survey_responses")
      .insert({
        ...response,
        status: "completed",
        completed_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    console.error("responses POST error:", error);
    return NextResponse.json(
      { error: "응답 저장에 실패했습니다." },
      { status: 500 }
    );
  }
}

// 응답 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const surveyId = searchParams.get("surveyId");
    const supabase = createClient();

    let query = supabase
      .from("survey_responses")
      .select("*")
      .order("created_at", { ascending: false });

    if (surveyId) {
      query = query.eq("survey_id", surveyId);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    console.error("responses GET error:", error);
    return NextResponse.json(
      { error: "응답 조회에 실패했습니다." },
      { status: 500 }
    );
  }
}
