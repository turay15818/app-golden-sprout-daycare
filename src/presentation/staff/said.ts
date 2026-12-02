/** What to tell a staff member when a call fails: the server's own words when it gave them, otherwise a plain connection message. */
export const said = (e: unknown): string => {
  const x = e as { status?: number; message?: string }
  if (x?.status === 0) return 'No connection. Nothing was changed.'
  return x?.message || 'That did not save. Please try again.'
}
