import { highlightMessage } from "../highlight.js";

const textSize = (length) => (length <= 400 ? "text-[28px]" : length <= 1200 ? "text-[22px]" : "text-[18px]");

// The client's message with every quoted phrase highlighted in the colour of its item's status.
// With onSelect each phrase is a link; without it (the Home example) it is plain text.
export default function AnnotatedMessage({ message, items, selectedId, onSelect, className }) {
  const { segments } = highlightMessage(message, items);

  return (
    <p className={`font-quote leading-[1.75] break-words whitespace-pre-wrap ${className ?? textSize(message.length)}`}>
      {segments.map(({ text, itemId }, n) => {
        if (!itemId) return text;
        const item = items.find((i) => i.id === itemId);
        const mark = `mark mark-${item.status}`;
        if (!onSelect) return <span key={n} className={mark}>{text}</span>;
        return (
          // A link, not a button: browsers never break a button across two lines.
          <a
            key={n}
            href="#x-ray"
            aria-label={`${text} (${item.status}: ${item.title})`}
            aria-current={itemId === selectedId ? "true" : undefined}
            className={mark}
            onClick={(event) => {
              event.preventDefault();
              onSelect(itemId);
            }}
          >
            {text}
          </a>
        );
      })}
    </p>
  );
}
