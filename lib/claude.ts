import Anthropic from "@anthropic-ai/sdk";

export const MODEL = "claude-opus-5-5";

export function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

export function missingKeyResponse() {
  if (process.env.ANTHROPIC_API_KEY) return null;
  return json({ error: "サーバーに ANTHROPIC_API_KEY が設定されていません。" }, 500);
}

// Claude API のエラーを、画面に出せるやさしい日本語のレスポンスに変える。
export function apiErrorResponse(error: unknown) {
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
