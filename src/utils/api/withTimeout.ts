export async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  // #region agent log
  const timeoutStart = Date.now();

  
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let isResolved = false;
  
  const timeoutPromise = new Promise<T>((_, reject) => {
    timeoutId = setTimeout(() => {
      if (!isResolved) {
        isResolved = true;
        // #region agent log
        const timeoutElapsed = Date.now() - timeoutStart;
        // #endregion
        reject(new Error(message));
      }
    }, timeoutMs);
  });
  
  try {
    const result = await Promise.race([promise, timeoutPromise]);
    isResolved = true;
    if (timeoutId) clearTimeout(timeoutId);
    // #region agent log
    const successElapsed = Date.now() - timeoutStart;
    // #endregion
    return result;
  } catch (error) {
    isResolved = true;
    if (timeoutId) clearTimeout(timeoutId);
    // #region agent log
    const errorElapsed = Date.now() - timeoutStart;
    // #endregion
    throw error;
  }
}

