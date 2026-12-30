// Asks before work is lost. The browser's own <dialog> handles focus and the Escape key.
export default function ConfirmDialog({ title, confirmLabel, onConfirm, onCancel }) {
  return (
    <dialog
      ref={(box) => { if (box && !box.open) box.showModal(); }}
      onClose={onCancel}
      aria-labelledby="confirm-title"
      className="sheet m-auto w-[min(480px,calc(100vw-2rem))] p-6 text-ink backdrop:bg-ink/50"
    >
      <h2 id="confirm-title" className="section-title">{title}</h2>
      <p className="mt-2 text-ink-soft">Your edits, answers, ticks and added items will be lost.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={onCancel} className="btn">Keep my work</button>
        <button type="button" onClick={onConfirm} className="btn-primary">{confirmLabel}</button>
      </div>
    </dialog>
  );
}
