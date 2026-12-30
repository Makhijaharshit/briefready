// Splits the client's message into pieces so quoted phrases can be highlighted.
// Returns { segments: [{ text, itemId }], unplacedIds: [] }. itemId is null for plain text.
// Joining every segment's text always gives back the original message.
export function highlightMessage(message, items) {
  const taken = []; // { start, end, itemId }
  const unplacedIds = [];
  const overlaps = (start, end) => taken.some((t) => start < t.end && end > t.start);

  // Shortest quotes first, so a small phrase inside a longer quote still gets its own mark.
  const quoted = items.filter((i) => i.evidence?.quote);
  const shortestFirst = [...quoted].sort((a, b) => a.evidence.quote.length - b.evidence.quote.length);

  for (const item of shortestFirst) {
    const quote = item.evidence.quote;
    let start = message.indexOf(quote);
    while (start !== -1 && overlaps(start, start + quote.length)) start = message.indexOf(quote, start + 1);
    if (start === -1) unplacedIds.push(item.id);
    else taken.push({ start, end: start + quote.length, itemId: item.id });
  }

  taken.sort((a, b) => a.start - b.start);
  const segments = [];
  let at = 0;
  for (const t of taken) {
    if (t.start > at) segments.push({ text: message.slice(at, t.start), itemId: null });
    segments.push({ text: message.slice(t.start, t.end), itemId: t.itemId });
    at = t.end;
  }
  if (at < message.length) segments.push({ text: message.slice(at), itemId: null });
  return { segments, unplacedIds };
}
