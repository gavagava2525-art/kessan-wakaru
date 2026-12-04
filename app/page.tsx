"use client";

import { useEffect, useState } from "react";
import type { Analysis, Comparison, Invest } from "../lib/schema";
import { SAMPLE, SAMPLE_B, SAMPLE_COMPARISON, SAMPLE_INVEST } from "../lib/sample";
import { AnalysisView } from "../components/AnalysisView";
import { CompareView } from "../components/CompareView";
import { DropZone } from "../components/DropZone";

type Mode = "single" | "compare";

type View =
  | { kind: "input" }
  | { kind: "single"; analysis: Analysis; invest?: Invest }
  | { kind: "compare"; a: Analysis; b: Analysis; comparison: Comparison; investA?: Invest };

const STEPS = [
  "決算書を読んでいます…",
  "大事な数字を探しています…",
  "前の年と比べています…",
  "わかりやすい言葉に直しています…",
  "これからの打ち手を考えています…",
];

class FriendlyError extends Error {}

async function postJson<T>(url: string, init: RequestInit, key: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new FriendlyError("通信できませんでした。インターネット接続を確かめてください。");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.[key]) {
    throw new FriendlyError(data?.error ?? "うまく解説できませんでした。");
  }
  return data[key] as T;
}

function analyzeFile(file: File) {
  const body = new FormData();
  body.append("file", file);
  return postJson<Analysis>("/api/analyze", { method: "POST", body }, "analysis");
}

function compareAnalyses(a: Analysis, b: Analysis) {
  return postJson<Comparison>(
    "/api/compare",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ a, b }) },
    "comparison",
  );
}

export default function Home() {
  const [mode, setMode] = useState<Mode>("single");
  const [view, setView] = useState<View>({ kind: "input" });
  const [busy, setBusy] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);

  // 解説中は数秒ごとに「いま何をしているか」の表示を進める
  useEffect(() => {
    if (!busy) return;
    setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 9000);
    return () => clearInterval(t);
  }, [busy]);

  async function run(label: string, task: () => Promise<View>) {
    setBusy(label);
    setError(null);
    try {
      setView(await task());
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(e instanceof FriendlyError ? e.message : "予期しないエラーが起きました。");
    } finally {
      setBusy(null);
    }
  }

  function analyzeSingle(file: File) {
    run(file.name, async () => ({ kind: "single", analysis: await analyzeFile(file) }));
  }

  function analyzeCompare() {
    if (!fileA || !fileB) return;
    run("compare", async () => {
      const [a, b] = await Promise.all([analyzeFile(fileA), analyzeFile(fileB)]);
      setBusy("comparing");
      const comparison = await compareAnalyses(a, b);
      return { kind: "compare", a, b, comparison };
    });
  }

  function savePdf() {
    // 印刷ダイアログで「PDFに保存」を選ぶと、ファイル名にこのタイトルが使われる
    const original = document.title;
    const name =
      view.kind === "single"
        ? view.analysis.company_name
        : view.kind === "compare"
          ? `${view.a.company_name}と${view.b.company_name}の比較`
          : "";
    document.title = `けっさんワカル_${name}`;
    // 閉じた項目もPDFに入るように、すべて開いておく
    document.querySelectorAll("details").forEach((d) => (d.open = true));
    window.print();
    document.title = original;
  }

  function reset() {
    setView({ kind: "input" });
    setError(null);
  }

  const busyTitle =
    busy === "comparing" ? "2社をくらべています…" : busy === "compare" ? `2社の${STEPS[step]}` : STEPS[step];
  const busySub =
    busy === "compare" || busy === "comparing" ? "2社分なので、2〜3分ほどかかります。" : `「${busy}」を解説中。1〜2分ほどかかります。`;

  return (
    <main>
      <header className={`hero ${view.kind !== "input" ? "small" : ""}`}>
        <div className="logo">📊 けっさんワカル</div>
        {view.kind === "input" && (
          <>
            <h1>
              決算書を、<span className="mark">中学生にもわかる言葉</span>で。
            </h1>
            <p className="lead">
              ファイルをアップロードするだけ。会社の「今」と「これからやるべきこと」、そして「投資するならどう見る？」まで、
              たとえ話や点数でやさしく解説します。
            </p>
          </>
        )}
      </header>

      {view.kind === "input" && (
        <section className="upload-wrap">
          <div className="mode-switch" role="tablist">
            <button
              role="tab"
              aria-selected={mode === "single"}
              className={mode === "single" ? "on" : ""}
              disabled={!!busy}
              onClick={() => {
                setMode("single");
                setError(null);
              }}
            >
              1社を解説する
            </button>
            <button
              role="tab"
              aria-selected={mode === "compare"}
              className={mode === "compare" ? "on" : ""}
              disabled={!!busy}
              onClick={() => {
                setMode("compare");
                setError(null);
              }}
            >
              2社をくらべる
            </button>
          </div>

          {mode === "single" ? (
            <DropZone busy={!!busy} busyTitle={busyTitle} busySub={busySub} onFile={analyzeSingle} />
          ) : busy ? (
            <DropZone busy busyTitle={busyTitle} busySub={busySub} onFile={() => {}} />
          ) : (
            <>
              <div className="pair">
                <DropZone compact label="A社" file={fileA} onFile={setFileA} />
                <DropZone compact label="B社" file={fileB} onFile={setFileB} />
              </div>
              <button className="primary" disabled={!fileA || !fileB} onClick={analyzeCompare}>
                {fileA && fileB ? "2社をくらべる" : "2社の決算書を選んでください"}
              </button>
            </>
          )}

          {error && <p className="error">⚠️ {error}</p>}

          {!busy && (
            <button
              className="link-btn"
              onClick={() =>
                setView(
                  mode === "single"
                    ? { kind: "single", analysis: SAMPLE, invest: SAMPLE_INVEST }
                    : { kind: "compare", a: SAMPLE, b: SAMPLE_B, comparison: SAMPLE_COMPARISON, investA: SAMPLE_INVEST },
                )
              }
            >
              まずはサンプルの{mode === "single" ? "解説" : "比較"}を見てみる →
            </button>
          )}

          <ul className="how">
            <li><b>1</b>決算書（決算短信・有価証券報告書など）を用意</li>
            <li><b>2</b>アップロード（くらべるなら2社分）</li>
            <li><b>3</b>やさしい解説と打ち手が届く。PDFで保存もできる</li>
          </ul>
        </section>
      )}

      {view.kind !== "input" && (
        <>
          <div className="toolbar no-print">
            <button className="ghost" onClick={reset}>← もどる</button>
            <button className="primary small" onClick={savePdf}>📥 PDFで保存</button>
          </div>
          {view.kind === "single" && <AnalysisView analysis={view.analysis} invest={view.invest} />}
          {view.kind === "compare" && (
            <CompareView a={view.a} b={view.b} comparison={view.comparison} investA={view.investA} />
          )}
          <div className="center bottom-actions no-print">
            <button className="primary" onClick={savePdf}>📥 PDFで保存</button>
            <button className="ghost" onClick={reset}>別の決算書を解説する</button>
          </div>
        </>
      )}

      <footer>
        この解説はAIが作ったもので、まちがいをふくむことがあります。投資などの判断は、元の決算書や専門家の意見もあわせて確かめてください。
      </footer>
    </main>
  );
}
