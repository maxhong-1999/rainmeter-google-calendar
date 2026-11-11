export async function loadCalendarFeedText(feed, {
  fetchText = globalThis.fetch,
  wait = ms => new Promise(resolve => setTimeout(resolve, ms)),
  validate = () => {},
  timeoutMs = 8000,
} = {}) {
  let lastError;
  for (const delay of [0, 250, 1000]) {
    if (delay) await wait(delay);
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), timeoutMs);
    try {
      const response = await fetchText(feed.path + '?ts=' + Date.now(), { cache: 'no-store', signal: abort.signal });
      if (!response.ok) throw new Error('Calendar cache could not be read');
      const text = await response.text();
      if (!/^BEGIN:VCALENDAR\r?$/m.test(text) || !/^END:VCALENDAR\s*$/m.test(text)) {
        throw new Error('Calendar cache is incomplete');
      }
      validate(text);
      return text;
    } catch (error) { lastError = error; }
    finally { clearTimeout(timer); }
  }
  throw lastError;
}
