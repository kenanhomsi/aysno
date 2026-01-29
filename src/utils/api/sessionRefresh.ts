import { supabase } from '../supabase';
import { isRetryableError } from './errorHandling';
import { withTimeout } from './withTimeout';

/**
 * Wrapper to refresh session and retry operation once on retryable errors
 */
export const retryWithSessionRefresh = async <T>(
  operation: () => Promise<T>,
  onError?: (error: any) => void
): Promise<T> => {
  const retryStart = Date.now();
  // #endregion
  
  try {
    const result = await operation();
    // #region agent log
    const retrySuccessElapsed = Date.now() - retryStart;
    // #endregion
    return result;
  } catch (error) {
    const isRetryable = isRetryableError(error);
    fetch('',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'sessionRefresh.ts:17',message:'retryWithSessionRefresh caught error',data:{isRetryable,errorMessage:error instanceof Error ? error.message : String(error)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'ALL'})}).catch(()=>{});
    // #endregion
    if (isRetryableError(error)) {
      // Try to refresh session
      try {
        
        const { error: refreshError } = await withTimeout(
          supabase.auth.refreshSession(),
          10_000,
          'Session refresh timed out. Please check your connection and try again.'
        );
        
        // #endregion
        if (!refreshError) {
      
          return await operation();
        }
      } catch (refreshErr) {
        
        console.warn('Failed to refresh session during retry:', refreshErr);
      }
    }
    
    if (onError) {
      onError(error);
    }
    throw error;
  }
};
