"use client";

import { useState } from "react";

export default function CopyLink({ url }: { url: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "stretch", flexWrap: "wrap" }}>
      <input readOnly value={url} className="mono" style={{ flex: 1, minWidth: 220, border: "1.5px solid var(--line)", borderRadius: 12, padding: "10px 12px", background: "var(--cream)", fontSize: ".85rem" }} />
      <button
        type="button"
        className="btn btn-ghost"
        style={{ padding: "10px 18px" }}
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setOk(true);
          setTimeout(() => setOk(false), 1600);
        }}
      >
        {ok ? "Kopieret" : "Kopiér"}
      </button>
    </div>
  );
}
