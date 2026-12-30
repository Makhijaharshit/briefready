import Dialog from "./Dialog.jsx";

// Asks before work is lost.
export default function ConfirmDialog({ title, confirmLabel, onConfirm, onCancel }) {
  return (
    <Dialog
      title={title}
      text="Your edits, answers, ticks and added items will be lost."
      onClose={onCancel}
      actions={[
        { label: "Keep my work", onClick: onCancel },
        { label: confirmLabel, onClick: onConfirm, primary: true },
      ]}
    />
  );
}
