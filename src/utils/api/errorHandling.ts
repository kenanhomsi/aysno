/**
 * Centralized error handling utilities for API calls
 */

/**
 * Check if an error is retryable (timeout or auth-related)
 */
export const isRetryableError = (error: any): boolean => {
  if (!error) return false;
  
  // Check for AbortError (timeout)
  if (error.name === 'AbortError' || error.message?.includes('aborted')) {
    return true;
  }
  
  // Check for auth errors (401, JWT expired, etc.)
  if (
    error.status === 401 ||
    error.code === 'PGRST301' ||
    error.message?.toLowerCase().includes('jwt') ||
    error.message?.toLowerCase().includes('token')
  ) {
    return true;
  }
  
  // Check for network errors
  if (error.message?.toLowerCase().includes('network') || 
      error.message?.toLowerCase().includes('fetch')) {
    return true;
  }
  
  return false;
};

/**
 * Check if an error is an authentication error
 */
export const isAuthError = (error: any): boolean => {
  if (!error) return false;
  return (
    error.status === 401 ||
    error.code === 'PGRST301' ||
    error.message?.toLowerCase().includes('jwt') ||
    error.message?.toLowerCase().includes('token') ||
    error.message?.toLowerCase().includes('unauthorized')
  );
};

/**
 * Extract user-friendly error message from error object
 */
export const getErrorMessage = (error: any): string => {
  if (!error) return 'An unknown error occurred';
  
  if (typeof error === 'string') return error;
  
  if (error.message) return error.message;
  
  if (error.error?.message) return error.error.message;
  
  if (isAuthError(error)) {
    return 'Authentication failed. Please log in again.';
  }
  
  return 'An error occurred. Please try again.';
};
