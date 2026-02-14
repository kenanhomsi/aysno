export function isAuthError(error: any): boolean {
  if (!error) return false;
  const msg: string = (error.message ?? '').toLowerCase();
  return (
    error.status === 401 ||
    error.code === 'PGRST301' ||
    msg.includes('jwt') ||
    msg.includes('token') ||
    msg.includes('unauthorized')
  );
}

export function isRetryableError(error: any): boolean {
  if (!error) return false;
  if (isAuthError(error)) return true;

  if (error.name === 'AbortError' || error.message?.includes('aborted')) {
    return true;
  }

  const msg: string = (error.message ?? '').toLowerCase();
  if (msg.includes('network') || msg.includes('fetch failed')) {
    return true;
  }

  return false;
}

export function getErrorMessage(error: any): string {
  if (!error) return 'An unknown error occurred';
  if (typeof error === 'string') return error;
  if (error.message) return error.message;
  if (error.error?.message) return error.error.message;
  if (isAuthError(error)) return 'Authentication failed. Please log in again.';
  return 'An error occurred. Please try again.';
}
