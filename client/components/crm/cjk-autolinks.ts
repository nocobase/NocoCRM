// A remark plugin, used after remark-gfm, that ends a bare web address
// where Chinese or Japanese text follows it. GFM ends one only at a space
// or `<`, so a full-width comma and the words after it became
// part of the link. An address written as <https://…> or
// [text](https://…) is left as it is. The Agents plugin does the same for
// its own chat (remark-cjk-autolink.ts) but does not export it.
interface Node {
  type: string;
  value?: string;
  url?: string;
  children?: Node[];
  position?: { start: { offset?: number }; end: { offset?: number } };
}

// A bare address up to a space, `<`, or a character of Chinese, Japanese or
// Korean text, its full-width punctuation, curly quotes, dashes and ellipsis
// included; the ASCII punctuation that ends a sentence is not part of it.
const ADDRESS =
  /(?<![A-Za-z0-9])(?:https?:\/\/|www\.)[^\s<\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f\uff00-\uffef\u2014\u2015\u2018-\u201f\u2026]*[^\s<\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f\uff00-\uffef\u2014\u2015\u2018-\u201f\u2026?!.,:*_~]/giu;

// The text of a link GFM made of a bare address, which spans exactly its
// text; the other two ways of writing a link span their marks too.
function bareAddress(node: Node): string | undefined {
  const text = node.children?.length === 1 ? node.children[0].value : undefined;
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  return node.type === 'link' &&
    text &&
    /^(?:https?:\/\/|www\.)/iu.test(text) &&
    start !== undefined &&
    end !== undefined &&
    end - start === text.length
    ? text
    : undefined;
}

// The address without a closing bracket that opened before it.
function unwrapped(address: string): string {
  let kept = address;
  while (kept.endsWith(')') && kept.split(')').length > kept.split('(').length)
    kept = kept.slice(0, -1);
  return kept;
}

// The text as text and links; one swallowed address may hold several.
function split(text: string): Node[] {
  const nodes: Node[] = [];
  let from = 0;
  for (const match of text.matchAll(ADDRESS)) {
    if (match.index > from)
      nodes.push({ type: 'text', value: text.slice(from, match.index) });
    const address = unwrapped(match[0]);
    nodes.push({
      type: 'link',
      url: /^www\./iu.test(address) ? `http://${address}` : address,
      children: [{ type: 'text', value: address }],
    });
    from = match.index + address.length;
  }
  if (from < text.length) nodes.push({ type: 'text', value: text.slice(from) });
  return nodes;
}

function visit(node: Node): void {
  node.children = node.children?.flatMap((child) => {
    const text = bareAddress(child);
    if (text === undefined) {
      visit(child);
      return [child];
    }
    const parts = split(text);
    // Nothing follows the address: the link as GFM made it.
    return parts.length > 1 ? parts : [child];
  });
}

export const remarkCjkAutolinks = () => visit;
