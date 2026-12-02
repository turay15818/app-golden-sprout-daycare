/** YYYY-MM-DD in the phone's own calendar day, which is what the school's API expects for a due date. */
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
