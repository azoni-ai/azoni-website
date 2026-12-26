// The chat shows answers as plain text, and the assistant is told to write plain
// text, but some models add Markdown anyway. This takes the marks out and keeps the
// words. Bold marks have to come in pairs, so code such as **options or 2**3 stays.
const BOLD = /(^|[^\w*])\*\*(?=\S)([^\n]*?\S)\*\*(?![\w*])/g;
// While an answer is still arriving, its last line can have a mark with no partner yet.
const OPEN_BOLD = /(^|[^\w*])\*\*(?=\S)(?=[^\n]*$)/;

export default function plainText(text, streaming = false) {
  const plain = String(text ?? '')
    .replace(/^[ \t]*```.*(\n|$)/gm, '')
    .replace(/^#{1,6}[ \t]+/gm, '')
    .replace(/^([ \t]*)\*[ \t]+/gm, '$1- ')
    .replace(BOLD, '$1$2')
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/\[([^\]\n]+)\]\((?:mailto:)?([^)\s]+)\)/g, (_, label, address) => (address.includes(label) ? label : `${label} (${address})`));
  return streaming ? plain.replace(OPEN_BOLD, '$1') : plain;
}
