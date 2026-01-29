/**
 * Date helper utilities for converting date strings to timestamptz ranges
 * Used for Supabase date range filtering
 */

/**
 * Converts a YYYY-MM-DD date string to the start of that day in ISO format (UTC)
 * @param dateStr - Date string in YYYY-MM-DD format
 * @returns ISO string for the start of the day (00:00:00 UTC)
 */
export function dateToStartOfDay(dateStr: string | null | undefined): string | null {
  if (!dateStr) return null;
  try {
    const date = new Date(dateStr + 'T00:00:00.000Z');
    if (isNaN(date.getTime())) return null;
    return date.toISOString();
  } catch {
    return null;
  }
}

/**
 * Converts a YYYY-MM-DD date string to the end of that day in ISO format (UTC)
 * @param dateStr - Date string in YYYY-MM-DD format
 * @returns ISO string for the end of the day (23:59:59.999 UTC)
 */
export function dateToEndOfDay(dateStr: string | null | undefined): string | null {
  if (!dateStr) return null;
  try {
    const date = new Date(dateStr + 'T23:59:59.999Z');
    if (isNaN(date.getTime())) return null;
    return date.toISOString();
  } catch {
    return null;
  }
}

/**
 * Formats a date string (ISO or YYYY-MM-DD) to a readable format
 * @param dateStr - Date string
 * @returns Formatted date string (YYYY-MM-DD) or empty string if invalid
 */
export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '';
    return date.toISOString().split('T')[0];
  } catch {
    return '';
  }
}

/**
 * Formats a date string for display (e.g., "2024-01-15")
 * @param dateStr - Date string
 * @returns Formatted date string or '-' if invalid
 */
export function formatDateDisplay(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '-';
    return date.toISOString().split('T')[0];
  } catch {
    return '-';
  }
}

