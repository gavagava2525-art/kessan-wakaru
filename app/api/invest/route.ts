import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { AnalysisSchema, InvestSchema } from "../../../lib/schema";
import { MODEL, apiErrorResponse, json, missingKeyResponse } from "../../../lib/claude";

export const runtime = "nodejs";
export const maxDuration = 300;

const BodySchema = z.object({ analysis: AnalysisSchema, memo: z.string().max(300).optional() });

const SYSTEM_PROMPT = `あなたは、決算書を中学生にもわかる言葉で説明する先生です。
会社の決算書の解説（JSON）をもとに、「この会社に投資（株を買うこと）を考えるなら、決算書からはどう見えるか」を整理してください。

書き方のルール:
- 中学2年生が読んで理解できる言葉を使う。専門用語には、すぐ後ろにかっこで言いかえをつける。
- 判断の材料は決算書の解説と「株価などのメモ」だけ。メモにない株価や市場の情報を作らない。
- 株価の上がり下がりを予想しない。「買うべき」「売るべき」と言い切らない。
- verdict は、決算書から見た会社の体力と勢いをもとに選ぶ:
  「前向きに検討できる」= もうける力・安全性・成長性のバランスがよい
  「慎重に検討」= よいところと心配なところがまざっている
  「今は見送りが無難」= もうけや財務に大きな心配がある
- 株価や時価総額のメモがあれば、PER（株価が1年のもうけの何年分か）やPBR などの目安を、計算できる範囲で示す。
  なければ valuation に「株価がわからないので、割安か割高かは判断できません」と書く。`;

export async function POST(req: Request) {
  const noKey = missingKeyResponse();
  if (noKey) return noKey;

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return json({ error: "会社の解説が見つかりませんでした。" }, 400);
  }
  const { analysis, memo } = parsed.data;

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "high", format: betaZodOutputFormat(InvestSchema) },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `会社の解説:\n${JSON.stringify(analysis)}\n\n株価などのメモ: ${memo?.trim() || "（なし）"}\n\n投資目線で整理してください。`,
        },
      ],
    });

    if (response.stop_reason === "refusal") {
      return json({ error: "この会社の投資目線のチェックはできませんでした。" }, 422);
    }
    if (response.stop_reason === "max_tokens" || !response.parsed_output) {
      return json({ error: "チェックの作成が途中で止まりました。もう一度お試しください。" }, 502);
    }
    return json({ invest: response.parsed_output });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
