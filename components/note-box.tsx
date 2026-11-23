"use client";

import { useState } from "react";
import { MessageCircle, Send } from "lucide-react";

/** Anonymous note form, collapsed behind a single button until opened. */
export function NoteBox() {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState("");
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSending(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, website }),
      });
      if (!response.ok) throw new Error();
      setContent("");
      setFeedback({ text: "Sent — thanks for the note!", error: false });
    } catch {
      setFeedback({ text: "Couldn't send that. Try again later.", error: true });
    } finally {
      setSending(false);
    }
  }

  if (!open)
    return (
      <button type="button" className="bio-note-toggle" onClick={() => setOpen(true)}>
        <MessageCircle size={16} /> Leave an anonymous note
      </button>
    );

  return (
    <form className="bio-panel bio-note" onSubmit={submit}>
      <label className="bio-panel-title" htmlFor="anonymous-note">
        Leave an anonymous note
      </label>
      <textarea
        id="anonymous-note"
        rows={4}
        minLength={2}
        maxLength={1000}
        required
        autoFocus
        placeholder="Say hi, ask something…"
        value={content}
        onChange={(event) => setContent(event.target.value)}
      />
      <input
        className="honeypot"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={website}
        onChange={(event) => setWebsite(event.target.value)}
      />
      <div className="bio-note-foot">
        <span>{content.length}/1000</span>
        <button type="submit" className="bio-pill-link" disabled={sending}>
          {sending ? "Sending…" : "Send"} <Send size={14} />
        </button>
      </div>
      {feedback && (
        <p className={`bio-note-feedback ${feedback.error ? "is-error" : ""}`} role="status">
          {feedback.text}
        </p>
      )}
    </form>
  );
}
