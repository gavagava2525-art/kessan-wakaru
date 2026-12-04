import { z } from "zod";

// AIが返す「わかりやすい解説」の形。画面はこの形どおりに表示する。
export const AnalysisSchema = z.object({
  company_name: z.string().describe("会社名。わからなければ「この会社」"),
  period: z.string().describe("対象の期間（例: 2025年4月〜2026年3月）。わからなければ「不明」"),
  one_line_summary: z
    .string()
    .describe("会社の今を一言で。中学生が読んでわかる40字程度の文"),
  analogy: z
    .string()
    .describe("会社を身近なもの（お店、部活、お小遣いなど）にたとえた説明。150字程度"),
  scores: z
    .array(
      z.object({
        name: z.enum(["稼ぐ力", "安全性", "成長性", "お金の流れ"]),
        score: z.number().int().describe("1〜5の5段階。5が一番よい"),
        reason: z.string().describe("その点数にした理由。数字を1つ入れて、やさしい言葉で"),
      }),
    )
    .describe("4項目すべてを必ず入れる"),
  key_numbers: z
    .array(
      z.object({
        label: z.string().describe("例: 売上高"),
        value: z.string().describe("決算書に書かれた数字。単位つき（例: 120億円）"),
        change: z.string().describe("前の年からの変化（例: +8%）。わからなければ空文字"),
        meaning: z.string().describe("この数字が何を表すかを中学生向けに一文で"),
      }),
    )
    .describe("大事な数字を4〜6個"),
  statements: z
    .array(
      z.object({
        kind: z.enum(["損益計算書", "貸借対照表", "キャッシュフロー計算書"]),
        nickname: z.string().describe("やさしい呼び名（例: 1年間の成績表）"),
        explanation: z.string().describe("この表から何がわかるかを200字程度で"),
        points: z.array(z.string()).describe("この会社について読み取れるポイント2〜4個"),
      }),
    )
    .describe("資料に含まれている表だけ。含まれていない表は入れない"),
  strengths: z.array(z.string()).describe("よいところ 2〜4個"),
  concerns: z.array(z.string()).describe("気をつけたいところ 2〜4個"),
  actions: z
    .array(
      z.object({
        title: z.string().describe("打ち手の名前（短く）"),
        why: z.string().describe("なぜ必要か。決算書のどの数字が根拠か"),
        how: z.string().describe("具体的に何をするか"),
        priority: z.enum(["すぐやる", "半年以内", "じっくり"]),
      }),
    )
    .describe("これからの打ち手 3〜5個"),
  glossary: z
    .array(z.object({ term: z.string(), meaning: z.string() }))
    .describe("解説に出てきた難しい言葉 4〜8個とその意味"),
  data_notes: z
    .string()
    .describe("読み取れなかった部分や前提にしたこと。なければ空文字"),
});

export type Analysis = z.infer<typeof AnalysisSchema>;

// 2社をくらべたときの解説の形。
export const CompareSchema = z.object({
  headline: z.string().describe("2社のちがいを一言で。中学生が読んでわかる50字程度の文"),
  analogy: z
    .string()
    .describe("2社のちがいを身近なもの（部活、お店、クラスなど）にたとえた説明。150字程度"),
  categories: z
    .array(
      z.object({
        name: z.enum(["稼ぐ力", "安全性", "成長性", "お金の流れ"]),
        winner: z.enum(["A", "B", "引き分け"]),
        reason: z.string().describe("そう判断した理由。両社の数字を1つずつ入れて、やさしい言葉で"),
      }),
    )
    .describe("4項目すべてを必ず入れる"),
  differences: z
    .array(
      z.object({
        topic: z.string().describe("くらべる観点（例: もうけ方、お金の使い方）"),
        a: z.string().describe("A社の場合"),
        b: z.string().describe("B社の場合"),
      }),
    )
    .describe("大きなちがい 3〜5個"),
  a_learns: z.array(z.string()).describe("A社がB社から学べること 2〜3個"),
  b_learns: z.array(z.string()).describe("B社がA社から学べること 2〜3個"),
  caution: z
    .string()
    .describe("くらべるときの注意（業種や会社の大きさ、決算の時期がちがう等）。なければ空文字"),
});

export type Comparison = z.infer<typeof CompareSchema>;

// 「この会社に投資してもいい？」の解説の形。
export const InvestSchema = z.object({
  verdict: z.enum(["前向きに検討できる", "慎重に検討", "今は見送りが無難"]),
  verdict_reason: z.string().describe("そう考えた理由。決算書の数字を2つ以上入れて、100字程度"),
  plus: z.array(z.string()).describe("投資するうえでの魅力 2〜4個"),
  minus: z.array(z.string()).describe("投資するうえでのリスク・心配 2〜4個"),
  valuation: z.string().describe("株価から見た割安・割高の目安。株価がわからなければその旨"),
  check_next: z.array(z.string()).describe("投資する前に、決算書以外で確かめたいこと 3〜5個"),
  fit: z.string().describe("どんな考え方の人に向いている会社か。50字程度"),
});

export type Invest = z.infer<typeof InvestSchema>;
