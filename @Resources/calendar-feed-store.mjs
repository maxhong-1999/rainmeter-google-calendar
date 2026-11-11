function compareEvents(left, right) {
  if (left.allDay !== right.allDay) return left.allDay ? -1 : 1;
  if (left.startMs !== right.startMs) return left.startMs - right.startMs;
  return left.title < right.title ? -1 : left.title > right.title ? 1 : 0;
}

export function mergeMonthMaps(sourceMaps) {
  const merged = new Map();
  for (const [source, monthMap] of sourceMaps) {
    for (const [date, events] of monthMap) {
      const target = merged.get(date) || [];
      target.push(...events.map(event => ({ ...event, source })));
      merged.set(date, target);
    }
  }
  for (const events of merged.values()) events.sort(compareEvents);
  return merged;
}

export function visibleEventsForDay(eventsByDay, date, limit = 2) {
  return (eventsByDay.get(date) || []).slice(0, limit);
}

export function createCalendarFeedStore(feeds, parseCalendar, { storage = null, cacheNamespace = 'rainmeter-calendar-readonly-v1' } = {}) {
  const lastSuccessfulTexts = new Map();
  const readFailures = new Set();
  const transportFailures = new Set();
  const generations = new Map();
  const pendingStoredTexts = new Map();
  for (const feed of feeds) {
    try {
      const text = storage?.getItem(cacheNamespace + ':' + feed.source);
      if (typeof text === 'string' && text.length <= 5 * 1024 * 1024) pendingStoredTexts.set(feed.source, text);
    } catch {}
  }

  function currentFailures() {
    return new Set([...readFailures, ...transportFailures]);
  }

  function snapshot(year, monthIndex, zone = 'Asia/Seoul') {
    const sourceMaps = [];
    for (const [source, text] of pendingStoredTexts) {
      if (!lastSuccessfulTexts.has(source)) {
        try { parseCalendar(text, year, monthIndex, zone); lastSuccessfulTexts.set(source, text); }
        catch { readFailures.add(source); }
      }
      pendingStoredTexts.delete(source);
    }
    for (const feed of feeds) {
      const text = lastSuccessfulTexts.get(feed.source);
      if (!text) continue;
      try {
        sourceMaps.push([feed.source, parseCalendar(text, year, monthIndex, zone)]);
      } catch {
        readFailures.add(feed.source);
      }
    }

    const failedSources = [...currentFailures()];
    const sync = failedSources.length === 0
      ? 'synced'
      : failedSources.length === feeds.length ? 'error' : 'partial-error';
    return {
      eventsByDay: mergeMonthMaps(sourceMaps),
      sync,
      failedSources,
      cachedSources: feeds.filter(feed => lastSuccessfulTexts.has(feed.source)).map(feed => feed.source),
    };
  }

  async function reloadMonth(year, monthIndex, loadText, zone = 'Asia/Seoul') {
    snapshot(year, monthIndex, zone); // Restore validated last-known-good data before any read fails.
    await Promise.all(feeds.map(async feed => {
      const generation = (generations.get(feed.source) || 0) + 1;
      generations.set(feed.source, generation);
      try {
        const text = await loadText(feed);
        parseCalendar(text, year, monthIndex, zone);
        if (generations.get(feed.source) !== generation) return;
        lastSuccessfulTexts.set(feed.source, text);
        try { storage?.setItem(cacheNamespace + ':' + feed.source, text); } catch {}
        readFailures.delete(feed.source);
      } catch {
        if (generations.get(feed.source) === generation) readFailures.add(feed.source);
      }
    }));
    return snapshot(year, monthIndex, zone);
  }

  function markFeedError(source) {
    transportFailures.add(source);
  }

  function markFeedSuccess(source) {
    transportFailures.delete(source);
  }

  return { reloadMonth, snapshot, markFeedError, markFeedSuccess };
}
