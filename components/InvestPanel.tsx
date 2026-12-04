"use client";

import { useState } from "react";
import type { Analysis, Invest } from "../lib/schema";

const LIGHT: Record<Invest["verdict"], "g" | "y" | "r"> = {
  前向きに検討できる: "g",
  慎重に検討: "y",
  今は見送りが無難: "r",
};

// 「この会社に投資してもいい？」の欄。ボタンを押したときだけ AI に聞く。
export function InvestPanel({ analysis, initial }: { analysis: Analysis; initial?: Invest }) {
  const [memo, setMemo] = useState("");
  const [result, setResult] = useState<{ invest: Invest; memo: string } | null>(
    initial ? { invest: initial, memo: "" } : null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function check() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/invest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysis, memo }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.invest) throw new Error(data?.error ?? "うまくチェックできませんでした。");
      setResult({ invest: data.invest, memo });
    } catch (e) {
      setError(e instanceof Error ? e.message : "通信できませんでした。");
    } finally {
      setBusy(false);
    }
  }

  if (!result) {
    return (
      <section className="card invest no-print">
        <h3>💰 この会社に投資してもいい？</h3>
        <p className="invest-lead">
          決算書から見た「投資するならここを見る」を整理します。株価や時価総額がわかれば入れてください（割安か割高かの目安も出します）。
        </p>
        <div className="invest-form">
          <input
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            maxLength={300}
            disabled={busy}
            placeholder="例: 株価1,250円、時価総額500億円（わからなければ空でOK）"
          />
          <button className="primary" onClick={check} disabled={busy}>
            {busy ? "考えています…（1分ほど）" : "投資目線でチェック"}
          </button>
        </div>
        {error && <p className="error">⚠️ {error}</p>}
      </section>
    );
  }

  const r = result.invest;
  const lamp = LIGHT[r.verdict] ?? "y";
  return (
    <section className="card invest">
      <h3>💰 この会社に投資してもいい？</h3>
      <p className="invest-lead">決算書から見た、投資目線のチェック{result.memo && `（メモ: ${result.memo}）`}</p>
      <div className="verdict">
        <span className="signal" aria-hidden="true">
          <span className={lamp === "r" ? "on r" : ""} />
          <span className={lamp === "y" ? "on y" : ""} />
          <span className={lamp === "g" ? "on g" : ""} />
        </span>
        <b>{r.verdict}</b>
      </div>
      <p>{r.verdict_reason}</p>
      <div className="two-col">
        <div className="card good">
          <h3>✨ 投資するうえでの魅力</h3>
          <ul>{r.plus.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
        <div className="card warn">
          <h3>⚠️ リスク・心配なところ</h3>
          <ul>{r.minus.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      </div>
      <div className="valuation">
        <b>📏 株価から見た目安</b>
        <p>{r.valuation}</p>
      </div>
      <p><b>🔎 投資する前に確かめたいこと</b></p>
      <ul>{r.check_next.map((s) => <li key={s}>{s}</li>)}</ul>
      <p><b>🙋 向いている人：</b>{r.fit}</p>
      <p className="disclaimer">
        これは決算書だけをもとにした「考えるための材料」で、投資をすすめるものではありません。株価は決算書以外のこと（景気・ニュース・人気）でも大きく動きます。実際に投資するときは、最新の株価や会社の発表を確かめ、無理のない金額で、ご自身の判断で行ってください。
      </p>
      <button className="ghost no-print" onClick={() => setResult(null)}>条件を変えてもう一度</button>
    </section>
  );
}
