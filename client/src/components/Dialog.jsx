// A popup. The browser's own <dialog> handles focus and the Escape key, which calls onClose.
// actions: [{ label, onClick, primary }]
export default function Dialog({ title, text, actions, onClose }) {
  return (
    <dialog
      ref={(box) => { if (box && !box.open) box.showModal(); }}
      onClose={onClose}
      aria-labelledby="dialog-title"
      aria-describedby="dialog-text"
      className="sheet m-auto w-[min(480px,calc(100vw-2rem))] p-6 text-ink backdrop:bg-ink/50"
    >
      <h2 id="dialog-title" className="section-title">{title}</h2>
      <p id="dialog-text" className="mt-2 break-words text-ink-soft">{text}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {actions.map(({ label, onClick, primary }) => (
          <button key={label} type="button" onClick={onClick} className={primary ? "btn-primary" : "btn"}>{label}</button>
        ))}
      </div>
    </dialog>
  );
}
