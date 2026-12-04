"use client";

import { useRef, useState } from "react";

const ACCEPT = ".pdf,.xlsx,.xls,.csv,.txt,.png,.jpg,.jpeg,.webp";

type Props = {
  label?: string;
  file?: File | null;
  busy?: boolean;
  busyTitle?: string;
  busySub?: string;
  compact?: boolean;
  onFile: (f: File) => void;
};

// ファイルを置く場所。ドラッグ＆ドロップとクリックの両方に対応。
export function DropZone({ label, file, busy, busyTitle, busySub, compact, onFile }: Props) {
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      className={`drop ${over ? "over" : ""} ${busy ? "busy" : ""} ${compact ? "compact" : ""} ${file ? "has-file" : ""}`}
      onClick={() => !busy && inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (!busy && f) onFile(f);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
      {label && <span className="drop-label">{label}</span>}
      {busy ? (
        <>
          <div className="spinner" />
          <p className="drop-title">{busyTitle}</p>
          {busySub && <p className="drop-sub">{busySub}</p>}
        </>
      ) : file ? (
        <>
          <div className="drop-icon">✅</div>
          <p className="drop-title">{file.name}</p>
          <p className="drop-sub">クリックで選び直す</p>
        </>
      ) : (
        <>
          <div className="drop-icon">📄</div>
          <p className="drop-title">ここに決算書をドラッグ＆ドロップ</p>
          <p className="drop-sub">またはクリックして選ぶ（PDF・Excel・CSV・画像 / 20MBまで）</p>
        </>
      )}
    </div>
  );
}
