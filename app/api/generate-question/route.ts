import { NextRequest, NextResponse } from "next/server";
import { generateText } from "@/lib/ai";
import { followUpQuestionPrompt } from "@/lib/prompts";
import { ServerTiming } from "@/lib/serverTiming";
import { MAX_QUESTIONS, MAX_QUESTION_CHARS, MAX_TRANSCRIPT_CHARS, clip, isShortText } from "@/lib/surveyInput";

export async function POST(request: NextRequest) {
  try {
    const { currentQuestion, answer, questionIndex = 0 } = await request.json();

    if (!isShortText(currentQuestion, MAX_QUESTION_CHARS) || !isShortText(answer, MAX_TRANSCRIPT_CHARS)) {
      return NextResponse.json(
        { error: "currentQuestion과 answer가 필요합니다." },
        { status: 400 }
      );
    }

    // 마지막 질문이면 완료
    if (questionIndex >= MAX_QUESTIONS - 1) {
      return NextResponse.json({ question: null, isComplete: true });
    }

    const timing = new ServerTiming();
    const question = await timing.measure("llm", () => generateText(followUpQuestionPrompt(currentQuestion, answer)));

    return NextResponse.json(
      { question: clip(question, MAX_QUESTION_CHARS), isComplete: false },
      { headers: { "Server-Timing": timing.log("generate-question") } }
    );
  } catch (error) {
    console.error("generate-question error:", error);
    return NextResponse.json(
      { error: "질문 생성에 실패했습니다." },
      { status: 500 }
    );
  }
}
