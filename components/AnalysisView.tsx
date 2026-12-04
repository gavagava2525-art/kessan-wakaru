import type { Analysis, Invest } from "../lib/schema";
import { InvestPanel } from "./InvestPanel";

// 1社分の解説を表示する。
export function AnalysisView({ analysis: a, invest }: { analysis: Analysis; invest?: Invest }) {
  return (
    <div className="result">
      <section className="card summary">
        <p className="eyebrow">{a.period}</p>
        <h2>{a.company_name}</h2>
        <p className="one-line">{a.one_line_summary}</p>
        <div className="analogy">
          <span className="tag">たとえるなら…</span>
          <p>{a.analogy}</p>
        </div>
      </section>

      <section>
        <h3 className="section-title">🩺 会社の健康診断</h3>
        <div className="scores">
          {a.scores.map((s) => (
            <div className="card score" key={s.name}>
              <div className="score-head">
                <span>{s.name}</span>
                <Stars score={s.score} />
              </div>
              <div className="bar">
                <div className={`fill lv${clamp(s.score)}`} style={{ width: `${clamp(s.score) * 20}%` }} />
              </div>
              <p>{s.reason}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="section-title">🔢 大事な数字</h3>
        <div className="numbers">
          {a.key_numbers.map((n) => (
            <div className="card number" key={n.label}>
              <p className="num-label">{n.label}</p>
              <p className="num-value">
                {n.value}
                {n.change && <span className={`chg ${changeClass(n.change)}`}>{n.change}</span>}
              </p>
              <p className="num-meaning">{n.meaning}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="section-title">📚 決算書を分解すると</h3>
        {a.statements.map((s) => (
          <details className="card statement" key={s.kind} open>
            <summary>
              <span className="st-nick">{s.nickname}</span>
              <span className="st-kind">（{s.kind}）</span>
            </summary>
            <p>{s.explanation}</p>
            <ul>
              {s.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </details>
        ))}
      </section>

      <section className="two-col">
        <div className="card good">
          <h3>👍 よいところ</h3>
          <ul>{a.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
        <div className="card warn">
          <h3>👀 気をつけたいところ</h3>
          <ul>{a.concerns.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      </section>

      <section>
        <h3 className="section-title">🚀 これからの打ち手</h3>
        <ol className="actions">
          {a.actions.map((x, i) => (
            <li className="card action" key={x.title}>
              <div className="action-head">
                <span className="action-no">{i + 1}</span>
                <span className="action-title">{x.title}</span>
                <span className={`prio p${["すぐやる", "半年以内", "じっくり"].indexOf(x.priority)}`}>
                  {x.priority}
                </span>
              </div>
              <p><b>なぜ？</b> {x.why}</p>
              <p><b>どうやる？</b> {x.how}</p>
            </li>
          ))}
        </ol>
      </section>

      <InvestPanel key={a.company_name} analysis={a} initial={invest} />

      <section>
        <h3 className="section-title">📖 ことば辞典</h3>
        <dl className="card glossary">
          {a.glossary.map((g) => (
            <div key={g.term}>
              <dt>{g.term}</dt>
              <dd>{g.meaning}</dd>
            </div>
          ))}
        </dl>
      </section>

      {a.data_notes && <p className="notes">📝 {a.data_notes}</p>}
    </div>
  );
}

export function Stars({ score }: { score: number }) {
  const n = clamp(score);
  return (
    <span className="stars" aria-label={`5点中${n}点`}>
      {"★".repeat(n)}
      <span className="dim">{"★".repeat(5 - n)}</span>
    </span>
  );
}

export function clamp(n: number) {
  return Math.max(1, Math.min(5, Math.round(n)));
}

function changeClass(c: string) {
  if (/^[+＋]/.test(c) || c.includes("増")) return "up";
  if (/^[-−▲△]/.test(c) || c.includes("減")) return "down";
  return "";
}
