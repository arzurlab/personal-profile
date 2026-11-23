/**
 * Shown while a public page streams in. It mirrors the bio card's layout so
 * the real card replaces it without the page jumping around.
 */
export default function Loading() {
  return (
    <main className="dark bio-page scene aurora" aria-busy="true">
      <div className="bio-stage is-entered">
        <div className="bio-card glass bio-skeleton" role="status">
          <span className="sr-only">Loading profile…</span>
          <span className="sk sk-avatar" />
          <span className="sk sk-line" style={{ width: "46%", height: 26 }} />
          <span className="sk sk-line" style={{ width: "28%" }} />
          <span className="sk sk-line" style={{ width: "78%", marginTop: 10 }} />
          <span className="sk sk-line" style={{ width: "64%" }} />
          <span className="sk sk-block" />
          <span className="sk-icons">
            {Array.from({ length: 4 }, (_, i) => (
              <span key={i} className="sk sk-icon" />
            ))}
          </span>
        </div>
        <p className="bio-loading-text" aria-hidden="true">
          loading<span>.</span>
          <span>.</span>
          <span>.</span>
        </p>
      </div>
    </main>
  );
}
