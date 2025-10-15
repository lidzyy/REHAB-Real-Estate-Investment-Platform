export const eur = (n: number) => `€${n.toFixed(2).replace('.', ',')}`
export const pct = (n: number) => `${Math.round(n * 100)}%`
export const cx = (...cls: Array<string | false | null | undefined>) => cls.filter(Boolean).join(' ')
