const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

/** Counts CJK characters individually and everything else as whitespace-separated words. */
export function countWords(text: string): number {
  const cjkCount = text.match(CJK)?.length ?? 0;
  const latinCount = text
    .replace(CJK, " ")
    .match(/[A-Za-z0-9]+(?:['’][A-Za-z]+)?/g)?.length ?? 0;
  return cjkCount + latinCount;
}

/** Number of unchecked Markdown tasks. */
export function countOpenTasks(text: string): number {
  const matches = text.match(/^[ \t]*[-*+][ \t]+\[[ \t]\][ \t]+\S/gm);
  return matches?.length ?? 0;
}
