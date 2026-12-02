// Leones, stored as an integer to avoid floating-point money. A value object: compare by value.
export type Money = Readonly<{ amount: number; currency: 'SLE' }>

export const leone = (amount: number): Money => ({ amount: Math.round(amount), currency: 'SLE' })
export const add = (a: Money, b: Money): Money => leone(a.amount + b.amount)
export const subtract = (a: Money, b: Money): Money => leone(a.amount - b.amount)
export const isZero = (m: Money) => m.amount === 0
export const formatMoney = (m: Money) => `Le ${m.amount.toLocaleString('en-GB')}`
