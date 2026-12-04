import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as XLSX from "xlsx";
import { AnalysisSchema } from "../../../lib/schema";

export const runtime = "nodejs";
export const maxDuration = 300;

const MAX_BYTES = 20 * 1024 * 1024;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"] as const;
type ImageType = (typeof IMAGE_TYPES)[number];

const SYSTEM_PROMPT = `あなたは、決算書を中学生にもわかる言葉で説明する先生です。
アップロードされた決算書（損益計算書・貸借対照表・キャッシュフロー計算書など）を読み、
会社の「今の状態」と「これからの打ち手」を解説してください。

書き方のルール:
- 中学2年生が読んで理解できる言葉を使う。専門用語を使うときは、すぐ後ろにかっこで言いかえる（例: 営業利益（本業でもうけたお金））。
- 数字は決算書に書かれているものだけを使い、書かれていない数字を作らない。計算した数字（利益率など）は「計算すると約◯%」のように示す。
- 前の年の数字があれば比べて、増えた・減ったを伝える。
- 打ち手は、決算書の数字を根拠にした具体的なものにする。根拠になった数字を「なぜ」に書く。
- よいところも、気をつけたいところも正直に書く。不安をあおらない。
- 決算書として読めない資料なら、その旨を data_notes に書き、わかる範囲で埋める。
- 投資をすすめたり、株価を予想したりはしない。`;

async function toContentBlocks(file: File): Promise<Anthropic.Beta.BetaContentBlockParam[]> {
  const buf = Buffer.from(await file.arrayBuffer());
  const name = file.name.toLowerCase();
  const type = file.type;

  if (type === "application/pdf" || name.endsWith(".pdf")) {
    return [
      {
        type: "document",
        title: file.name,
        source: { type: "base64", media_type: "application/pdf", data: buf.toString("base64") },
      },
    ];
  }

  if ((IMAGE_TYPES as readonly string[]).includes(type)) {
    return [
      {
        type: "image",
        source: { type: "base64", media_type: type as ImageType, data: buf.toString("base64") },
      },
    ];
  }

  if (/\.(xlsx|xls|csv)$/.test(name)) {
    const wb = XLSX.read(buf, { type: "buffer" });
    const text = wb.SheetNames.map(
      (sheet) => `## シート: ${sheet}\n${XLSX.utils.sheet_to_csv(wb.Sheets[sheet])}`,
    ).join("\n\n");
    return [{ type: "text", text: `ファイル「${file.name}」の内容（CSV形式）:\n\n${text}` }];
  }

  if (/\.(txt|md|tsv)$/.test(name) || type.startsWith("text/")) {
    return [{ type: "text", text: `ファイル「${file.name}」の内容:\n\n${buf.toString("utf-8")}` }];
  }

  throw new UnsupportedFileError();
}

class UnsupportedFileError extends Error {}

function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return json({ error: "サーバーに ANTHROPIC_API_KEY が設定されていません。" }, 500);
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return json({ error: "ファイルが見つかりませんでした。" }, 400);
  }
  if (file.size > MAX_BYTES) {
    return json({ error: "ファイルが大きすぎます（20MBまで）。" }, 400);
  }

  let blocks: Anthropic.Beta.BetaContentBlockParam[];
  try {
    blocks = await toContentBlocks(file);
  } catch (e) {
    if (e instanceof UnsupportedFileError) {
      return json({ error: "PDF・Excel・CSV・画像（PNG/JPEG）のどれかをアップロードしてください。" }, 400);
    }
    return json({ error: "ファイルを読み込めませんでした。" }, 400);
  }

  const client = new Anthropic();

  try {
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "high", format: betaZodOutputFormat(AnalysisSchema) },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            ...blocks,
            { type: "text", text: "この決算書を、中学生にもわかるように解説してください。" },
          ],
        },
      ],
    });

    if (response.stop_reason === "refusal") {
      return json({ error: "この資料は解説できませんでした。別の資料でお試しください。" }, 422);
    }
    if (response.stop_reason === "max_tokens" || !response.parsed_output) {
      return json({ error: "解説の作成が途中で止まりました。もう一度お試しください。" }, 502);
    }
    return json({ analysis: response.parsed_output });
  } catch (error) {
    if (error instanceof Anthropic.BadRequestError) {
      console.error("Bad request:", error.message);
      return json({ error: "資料をAIが読み込めませんでした（ページ数が多すぎる可能性があります）。" }, 400);
    }
    if (error instanceof Anthropic.AuthenticationError) {
      return json({ error: "APIキーが正しくありません。" }, 500);
    }
    if (error instanceof Anthropic.RateLimitError) {
      return json({ error: "混み合っています。少し待ってからもう一度お試しください。" }, 429);
    }
    if (error instanceof Anthropic.APIError) {
      console.error("API error:", error.status, error.message);
      return json({ error: "AIとの通信でエラーが起きました。" }, 502);
    }
    console.error(error);
    return json({ error: "予期しないエラーが起きました。" }, 500);
  }
}
