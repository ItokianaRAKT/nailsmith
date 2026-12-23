const WORD = /[\p{L}\d]+(?:\.[\p{L}\d]+)*[+#]*/gu
/** Acronyms that legitimately change between French and English. */
const TRANSLATED_ACRONYMS: [string, string][] = [
  ['ia', 'ai'],
  ['bdd', 'db'],
]

export function wordsOf(text: string): Set<string> {
  const words = new Set(text.toLowerCase().match(WORD))
  for (const [fr, en] of TRANSLATED_ACRONYMS) {
    if (words.has(fr)) words.add(en)
    if (words.has(en)) words.add(fr)
  }
  return words
}

const numbersOf = (text: string) => text.match(/\d+/g) ?? []

/** Node.js, AWS, C#, or a capitalized word inside a sentence. */
const looksLikeName = (word: string, start: boolean) => /.[\p{Lu}\d.+#]/u.test(word) || (!start && /^\p{Lu}/u.test(word))

/**
 * Safety net behind the prompt: true when a generated sentence holds a number missing from its source,
 * or a technology that the offer asks for and the inventory never mentions.
 * shortcut: a plain lowercase claim, or a name opening the sentence, goes through; upgrade with a second model as judge.
 */
export function inventsFacts(output: string, source: string, inventory: Set<string>, offer: Set<string>): boolean {
  const numbers = new Set(numbersOf(source))
  if (numbersOf(output).some((number) => !numbers.has(number))) return true
  return [...output.matchAll(WORD)].some(({ 0: word, index }) => {
    const key = word.toLowerCase()
    return looksLikeName(word, index === 0) && offer.has(key) && !inventory.has(key)
  })
}
