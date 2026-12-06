"use client";
import { useEffect, useState } from "react";
import { openWord } from "@/lib/original-word";
import { driveToken, selectGoogleDoc, createGoogleDoc } from "@/lib/drive-client";
import { saveOriginalWordCopy } from "@/app/workspace/document-actions";

function toBase64(bytes: Uint8Array) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function fromBase64(b64: string) {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

export function DesignEditor({
  clientId,
  apiKey,
  project,
  versions,
  savedDesign,
}: {
  clientId: string;
  apiKey: string;
  project: string;
  versions: { id: string; title: string; body: string }[];
  savedDesign?: { name: string; bytesBase64: string } | null;
}) {
  const [doc, setDoc] = useState<ReturnType<typeof openWord>>();
  const [lines, edit] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");

  function open(bytes: Uint8Array) {
    const file = openWord(bytes);
    setDoc(file);
    edit(file.original);
    setLink("");
  }

  useEffect(() => {
    if (savedDesign?.bytesBase64 && !doc) {
      try {
        open(fromBase64(savedDesign.bytesBase64));
        setMessage(`Restored saved design: ${savedDesign.name}`);
      } catch {
        // Ignore corrupted saved binary.
      }
    }
    // Run once on initial mount when a persisted original design is provided.
  }, []);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Document operation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="work-card">
      <h2>Edit in your own design</h2>
      <p>
        Change text inside the original Word paragraphs. Tables, images, margins and styles stay in the document.
        Longer text can reflow.
      </p>
      <label>
        Original Word file
        <input
          type="file"
          accept=".docx"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              void run(async () => {
                if (f.size > 5242880) throw Error("Maximum file size is 5 MB.");
                const bytes = new Uint8Array(await f.arrayBuffer());
                open(bytes);
                const saved = await saveOriginalWordCopy(f.name, toBase64(bytes));
                if (saved.ok) setMessage(`Loaded and saved "${f.name}" to your workspace.`);
              });
            }
          }}
        />
      </label>
      {clientId && apiKey && project && (
        <button
          type="button"
          disabled={busy}
          onClick={() => run(async () => open(await selectGoogleDoc(await driveToken(clientId), apiKey, project)))}
        >
          Import from Google Docs
        </button>
      )}
      {doc && (
        <>
          <label>
            Use text from a saved version
            <select
              defaultValue=""
              onChange={(e) => {
                const v = versions.find((r) => r.id === e.target.value);
                if (!v) return;
                const next = v.body
                  .split(/\r?\n/)
                  .filter((x) => x.trim())
                  .map((x) => x.replace(/^• /, ""));
                const meaningful = doc.original.filter((x) => x.trim());
                if (next.length !== meaningful.length) {
                  setMessage("Paragraph counts differ. Edit the paragraphs below to keep the layout.");
                  return;
                }
                let i = 0;
                edit(doc.original.map((x) => (x.trim() ? next[i++] : x)));
              }}
            >
              <option value="">Choose version</option>
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.title}
                </option>
              ))}
            </select>
          </label>
          {lines.map((line, i) => (
            <label key={i}>
              Paragraph {i + 1}
              <textarea value={line} onChange={(e) => edit(lines.map((x, j) => (j === i ? e.target.value : x)))} />
            </label>
          ))}
          <button
            type="button"
            onClick={() => {
              const url = URL.createObjectURL(doc.export(lines));
              const a = document.createElement("a");
              a.href = url;
              a.download = "tailored-resume.docx";
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            Download original-design Word
          </button>
          {clientId && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(async () =>
                  setLink(await createGoogleDoc(await driveToken(clientId), doc.export(lines), "Tailored resume"))
                )
              }
            >
              Create Google Doc
            </button>
          )}
          {link && (
            <a href={link} target="_blank" rel="noreferrer">
              Open Google Doc
            </a>
          )}
        </>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
