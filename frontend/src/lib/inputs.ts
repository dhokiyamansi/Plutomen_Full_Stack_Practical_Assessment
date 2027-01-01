/** An empty number input means no value. */
export const readNumber = (text: string): number | undefined =>
  text === '' ? undefined : Number(text)
