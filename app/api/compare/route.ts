import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { AnalysisSchema, CompareSchema } from "../../../lib/schema";
import { MODEL, apiErrorResponse, json, missingKeyResponse } from "../../../lib/claude";

export const runtime = "nodejs";
export const maxDuration = 300;

const BodySchema = z.object({ a: AnalysisSchema, b: AnalysisSchema });

const SYSTEM_PROMPT = `あなたは、決算書を中学生にもわかる言葉で説明する先生です。
2つの会社の決算書の解説（JSON）が「A社」「B社」として渡されます。2社をくらべて、ちがいをやさしく説明してください。

書き方のルール:
- 中学2年生が読んで理解できる言葉を使う。専門用語には、すぐ後ろにかっこで言いかえをつける。
- 渡された解説にある数字だけを使い、新しい数字を作らない。
- どちらかを一方的に悪く言わず、それぞれのよさとちがいを公平に書く。
- 業種や会社の大きさ、決算の時期がちがってそのままくらべにくいときは、caution に書く。
- 投資をすすめたり、株価を予想したりはしない。`;

export async function POST(req: Request) {
  const noKey = missingKeyResponse();
  if (noKey) return noKey;

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return json({ error: "くらべる2社の解説がそろっていません。" }, 400);
  }
  const { a, b } = parsed.data;

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "high", format: betaZodOutputFormat(CompareSchema) },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `A社（${a.company_name}）の解説:\n${JSON.stringify(a)}\n\nB社（${b.company_name}）の解説:\n${JSON.stringify(b)}\n\nこの2社をくらべて、中学生にもわかるように解説してください。`,
        },
      ],
    });

    if (response.stop_reason === "refusal") {
      return json({ error: "この2社はくらべられませんでした。" }, 422);
    }
    if (response.stop_reason === "max_tokens" || !response.parsed_output) {
      return json({ error: "くらべる解説の作成が途中で止まりました。もう一度お試しください。" }, 502);
    }
    return json({ comparison: response.parsed_output });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
