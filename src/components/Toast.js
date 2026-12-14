import { useEffect } from "react";

// Small pop-up for unlocked achievements; hides itself after a few seconds.
export default function Toast({ toast, onDone }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, [toast, onDone]);

  if (!toast) return null;
  return (
    <div className="toast" role="status" key={toast.id}>
      <span className="toast__icon" aria-hidden="true">
        {toast.icon}
      </span>
      <div>
        <b>Achievement unlocked</b>
        <small>
          {toast.title} — {toast.text}
        </small>
      </div>
    </div>
  );
}
