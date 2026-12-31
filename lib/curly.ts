/** Typewriter quotes to printed ones: "it's" becomes “it’s”. */
export function curly(text: string, start = true) {
  const opens = (before: string, next: string) =>
    (before ? /[\s([{—–/“‘]/.test(before) : start) && /\S/.test(next);
  return text
    .replace(/"/g, (_, i: number) =>
      opens(text[i - 1] ?? '', text[i + 1] ?? ' ') ? '“' : '”',
    )
    .replace(/'/g, (_, i: number) =>
      opens(text[i - 1] ?? '', text[i + 1] ?? ' ') &&
      !/^\d\d/.test(text.slice(i + 1))
        ? '‘'
        : '’',
    );
}
