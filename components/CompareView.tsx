"use client";

import { useState } from "react";
import type { Analysis, Comparison, Invest } from "../lib/schema";
import { AnalysisView, Stars } from "./AnalysisView";

type Props = { a: Analysis; b: Analysis; comparison: Comparison; investA?: Invest };

// 2社の比較結果と、それぞれの解説を表示する。
export function CompareView({ a, b, comparison: c, investA }: Props) {
  const [tab, setTab] = useState<"A" | "B">("A");
  const scoreOf = (x: Analysis, name: string) => x.scores.find((s) => s.name === name)?.score;

  return (
    <div className="result">
      <section className="card summary">
        <div className="vs">
          <span className="co co-a">A　{a.company_name}</span>
          <span className="vs-mark">VS</span>
          <span className="co co-b">B　{b.company_name}</span>
        </div>
        <p className="one-line">{c.headline}</p>
        <div className="analogy">
          <span className="tag">たとえるなら…</span>
          <p>{c.analogy}</p>
        </div>
      </section>

      <section>
        <h3 className="section-title">🏆 健康診断くらべ</h3>
        <div className="card table-wrap">
          <table className="cmp">
            <thead>
              <tr>
                <th>項目</th>
                <th className="col-a">A社</th>
                <th className="col-b">B社</th>
                <th>理由</th>
              </tr>
            </thead>
            <tbody>
              {c.categories.map((cat) => {
                const sa = scoreOf(a, cat.name);
                const sb = scoreOf(b, cat.name);
                return (
                  <tr key={cat.name}>
                    <th>{cat.name}</th>
                    <td className={cat.winner === "A" ? "win" : ""}>
                      {sa !== undefined && <Stars score={sa} />}
                      {cat.winner === "A" && <span className="crown">勝ち</span>}
                    </td>
                    <td className={cat.winner === "B" ? "win" : ""}>
                      {sb !== undefined && <Stars score={sb} />}
                      {cat.winner === "B" && <span className="crown">勝ち</span>}
                    </td>
                    <td className="reason">
                      {cat.winner === "引き分け" && <span className="draw">引き分け</span>}
                      {cat.reason}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3 className="section-title">🔢 大事な数字くらべ</h3>
        <div className="two-col">
          {[a, b].map((x, i) => (
            <div className={`card nums-list ${i === 0 ? "border-a" : "border-b"}`} key={i}>
              <h4>{i === 0 ? "A" : "B"}　{x.company_name}</h4>
              <dl>
                {x.key_numbers.map((n) => (
                  <div key={n.label}>
                    <dt>{n.label}</dt>
                    <dd>
                      {n.value}
                      {n.change && <span className="chg-mini">（{n.change}）</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="section-title">🔍 ここがちがう</h3>
        <div className="card table-wrap">
          <table className="cmp diff">
            <thead>
              <tr>
                <th>観点</th>
                <th className="col-a">A社</th>
                <th className="col-b">B社</th>
              </tr>
            </thead>
            <tbody>
              {c.differences.map((d) => (
                <tr key={d.topic}>
                  <th>{d.topic}</th>
                  <td>{d.a}</td>
                  <td>{d.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="two-col">
        <div className="card border-a">
          <h3>💡 A社がB社から学べること</h3>
          <ul>{c.a_learns.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
        <div className="card border-b">
          <h3>💡 B社がA社から学べること</h3>
          <ul>{c.b_learns.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      </section>

      {c.caution && <p className="notes">📝 {c.caution}</p>}

      <section>
        <h3 className="section-title">📄 それぞれの会社の解説と投資目線</h3>
        <div className="tabs no-print" role="tablist">
          <button role="tab" aria-selected={tab === "A"} className={tab === "A" ? "on" : ""} onClick={() => setTab("A")}>
            A　{a.company_name}
          </button>
          <button role="tab" aria-selected={tab === "B"} className={tab === "B" ? "on" : ""} onClick={() => setTab("B")}>
            B　{b.company_name}
          </button>
        </div>
        {/* 画面ではタブで切り替え、印刷（PDF保存）では両方を出す */}
        <div className={`tab-panel ${tab === "A" ? "" : "inactive"}`}>
          <AnalysisView analysis={a} invest={investA} />
        </div>
        <div className={`tab-panel page-break ${tab === "B" ? "" : "inactive"}`}>
          <AnalysisView analysis={b} />
        </div>
      </section>
    </div>
  );
}
