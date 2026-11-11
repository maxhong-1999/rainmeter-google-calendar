export function createFeedRetryController({ sources, requestRefresh, setTimer = setTimeout, clearTimer = clearTimeout }) {
  const allowed = new Set(sources), attempts = new Map(), timers = new Map();
  let disposed = false;
  function failed(source) {
    if (disposed || !allowed.has(source) || timers.has(source)) return;
    const attempt = attempts.get(source) || 0;
    const delay = Math.min(15000 * 2 ** Math.min(attempt, 5), 300000);
    attempts.set(source, attempt + 1);
    timers.set(source, setTimer(() => {
      timers.delete(source);
      // Arm the next retry first, so a synchronous success can cancel it too.
      failed(source);
      try { requestRefresh(source); } catch {}
    }, delay));
  }
  function succeeded(source) {
    if (timers.has(source)) clearTimer(timers.get(source));
    timers.delete(source); attempts.delete(source);
  }
  function dispose() {
    disposed = true;
    for (const timer of timers.values()) clearTimer(timer);
    timers.clear(); attempts.clear();
  }
  return { failed, succeeded, dispose };
}
