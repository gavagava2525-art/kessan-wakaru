"use client";

import { useRef, useState } from "react";
import type { Analysis } from "../lib/schema";
import { SAMPLE } from "../lib/sample";

type State =
  | { kind: "idle" }
  | { kind: "loading"; fileName: string }
  | { kind: "error"; message: string }
  | { kind: "done"; analysis: Analysis };

const ACCEPT = ".pdf,.xlsx,.xls,.csv,.txt,.png,.jpg,.jpeg,.webp";

const STEPS = [
  "決算書を読んでいます…",
  "大事な数字を探しています…",
  "前の年と比べています…",
  "わかりやすい言葉に直しています…",
  "これからの打ち手を考えています…",
];

export default function Home() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [dragOver, setDragOver] = useState(false);
  const [step, setStep] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  async function analyze(file: File) {
    setState({ kind: "loading", fileName: file.name });
    setStep(0);
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 9000);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/analyze", { method: "POST", body });
      const data = await res.json().catch(() => ({ error: "サーバーから正しい返事がありませんでした。" }));
      if (!res.ok || !data.analysis) {
        setState({ kind: "error", message: data.error ?? "うまく解説できませんでした。" });
      } else {
        setState({ kind: "done", analysis: data.analysis });
      }
    } catch {
      setState({ kind: "error", message: "通信できませんでした。インターネット接続を確かめてください。" });
    } finally {
      clearInterval(timer);
    }
  }

  function onFiles(files: FileList | null) {
    const f = files?.[0];
    if (f) analyze(f);
  }

  return (
    <main>
      <header className="hero">
        <div className="logo">📊 けっさんワカル</div>
        <h1>
          決算書を、<span className="mark">中学生にもわかる言葉</span>で。
        </h1>
        <p className="lead">
          ファイルをアップロードするだけ。会社の「今」と「これからやるべきこと」を、
          たとえ話や点数でやさしく解説します。
        </p>
      </header>

      {state.kind !== "done" && (
        <section className="upload-wrap">
          <div
            className={`drop ${dragOver ? "over" : ""} ${state.kind === "loading" ? "busy" : ""}`}
            onClick={() => state.kind !== "loading" && inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (state.kind !== "loading") onFiles(e.dataTransfer.files);
            }}
          >
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT}
              hidden
              onChange={(e) => {
                onFiles(e.target.files);
                e.target.value = "";
              }}
            />
            {state.kind === "loading" ? (
              <>
                <div className="spinner" />
                <p className="drop-title">{STEPS[step]}</p>
                <p className="drop-sub">「{state.fileName}」を解説中。1〜2分ほどかかります。</p>
              </>
            ) : (
              <>
                <div className="drop-icon">📄</div>
                <p className="drop-title">ここに決算書をドラッグ＆ドロップ</p>
                <p className="drop-sub">またはクリックして選ぶ（PDF・Excel・CSV・画像 / 20MBまで）</p>
              </>
            )}
          </div>
          {state.kind === "error" && <p className="error">⚠️ {state.message}</p>}
          {state.kind !== "loading" && (
            <button className="link-btn" onClick={() => setState({ kind: "done", analysis: SAMPLE })}>
              まずはサンプルの解説を見てみる →
            </button>
          )}
          <ul className="how">
            <li><b>1</b>決算書（決算短信・有価証券報告書など）を用意</li>
            <li><b>2</b>アップロード</li>
            <li><b>3</b>やさしい解説と打ち手が届く</li>
          </ul>
        </section>
      )}

      {state.kind === "done" && (
        <Result analysis={state.analysis} onReset={() => setState({ kind: "idle" })} />
      )}

      <footer>
        この解説はAIが作ったもので、まちがいをふくむことがあります。投資などの判断は、元の決算書や専門家の意見もあわせて確かめてください。
      </footer>
    </main>
  );
}

function Result({ analysis: a, onReset }: { analysis: Analysis; onReset: () => void }) {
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
                <span className="stars" aria-label={`5点中${s.score}点`}>
                  {"★".repeat(clamp(s.score))}
                  <span className="dim">{"★".repeat(5 - clamp(s.score))}</span>
                </span>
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

      <div className="center">
        <button className="primary" onClick={onReset}>別の決算書を解説する</button>
      </div>
    </div>
  );
}

function clamp(n: number) {
  return Math.max(1, Math.min(5, Math.round(n)));
}

function changeClass(c: string) {
  if (/^[+＋]/.test(c) || c.includes("増")) return "up";
  if (/^[-−▲△]/.test(c) || c.includes("減")) return "down";
  return "";
}
