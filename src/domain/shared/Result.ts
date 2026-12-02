// Explicit success/failure without exceptions crossing layer boundaries.
export type Result<T, E = DomainError> = { ok: true; value: T } | { ok: false; error: E }
export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value })
export const fail = <E>(error: E): Result<never, E> => ({ ok: false, error })

export type DomainError = { code: string; message: string }
export const domainError = (code: string, message: string): DomainError => ({ code, message })
