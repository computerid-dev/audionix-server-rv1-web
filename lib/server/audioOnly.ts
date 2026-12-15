import type YTMusic from 'ytmusic-api';
import type { HomeShelf, HomeShelfItem, Track } from '@/lib/core/types';
import { normalizeSong, withTimeout } from '@/lib/server/ytmusic';

/**
 * Audionix only plays the audio version of a song. Official music videos carry
 * intros, outros and skits that drift away from the lyric timing, so they are swapped
 * for the matching YouTube Music "art track" or dropped. Lyric videos, visualizers and
 * plain audio uploads are kept because they line up with the lyrics.
 */

export type TrackVerdict = 'audio' | 'unsure' | 'video';

const AUDIO_HINTS = /\b(lyrics?|lyric\s+video|lirik|audio|visuali[sz]er)\b/i;

const VIDEO_HINTS: RegExp[] = [
  /\bofficial\s+(?:music\s+)?(?:video|mv|clip|film)\b/i,
  /\bmusic\s+video\b/i,
  /\bvideo\s*(?:clip|klip|musik|resmi)\b/i,
  /\b(?:klip|vidio)\s+(?:resmi|musik|video)\b/i,
  /[([]\s*(?:official\s*)?m\/?v\s*[)\]]/i,
  /\bm\/?v\s*$/i,
  /[([]\s*official\s*[)\]]/i,
  /[([]\s*live\b/i,
  /\b(?:live|konser|concert)\s+(?:at|in|from|on|session|performance|video)\b/i,
  /\b(?:behind the scenes|making of|reaction|teaser|trailer|dance practice|short film)\b/i,
];

const CACHE_LIMIT = 1000;
const LOOKUP_CONCURRENCY = 4;
const MAX_DURATION_GAP_SEC = 90;
const LOOKUP_BUDGET_MS = 7000; // total waktu pencarian pasangan audio per respons
const LOOKUP_ONE_MS = 5000; // batas tiap pencarian

const counterpartCache = new Map<string, Track | null>();

function isSquareArtwork(url: string): boolean {
  return url.includes('googleusercontent.com') || url.includes('ggpht.com');
}

/**
 * Songs from YouTube Music's own catalogue ship with square album art on
 * googleusercontent, while video uploads use 16:9 frames from ytimg.
 */
export function classifyTrack(track: Track): TrackVerdict {
  if (AUDIO_HINTS.test(track.title)) return 'audio';
  if (isSquareArtwork(track.thumbnail)) return 'audio';
  if (track.type === 'SONG' && track.album) return 'audio';
  if (VIDEO_HINTS.some((pattern) => pattern.test(track.title))) return 'video';
  return track.type === 'SONG' ? 'unsure' : 'video';
}

/** True for lyric / audio uploads, used by the "Lyrics" search tab. */
export function hasLyricOrAudioHint(title: string): boolean {
  return AUDIO_HINTS.test(title) && !VIDEO_HINTS.some((pattern) => pattern.test(title));
}

function stripNoise(value: string): string {
  return value
    .replace(/[([][^)\]]*[)\]]/g, ' ')
    .replace(/\b(?:official|music|video|lyrics?|lirik|audio|mv|hd|hq|4k|remastered)\b/gi, ' ')
    .replace(/\b(?:feat|ft)\.?\s.*$/i, ' ');
}

function toKey(value: string): string {
  return stripNoise(value)
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9\u0080-\uffff]+/g, '');
}

function titleKey(track: Pick<Track, 'title' | 'artist'>): string {
  const artistKey = toKey(track.artist);
  const [head, ...rest] = track.title.split(/\s[-–—:]\s/);
  if (rest.length > 0 && artistKey && toKey(head).includes(artistKey)) {
    return toKey(rest.join(' '));
  }
  return toKey(track.title);
}

function titlesMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return long.includes(short) && short.length / long.length >= 0.6;
}

function artistsOverlap(candidate: Track, original: Track): boolean {
  const originalText = toKey(`${original.artist} ${original.title}`);
  const names = candidate.artists.length > 0 ? candidate.artists.map((a) => a.name) : [candidate.artist];
  return names.some((name) => {
    const key = toKey(name);
    return key.length > 1 && originalText.includes(key);
  });
}

function durationsClose(a: number | null, b: number | null): boolean {
  if (a == null || b == null) return true;
  return Math.abs(a - b) <= MAX_DURATION_GAP_SEC;
}

async function findAudioCounterpart(yt: YTMusic, track: Track): Promise<Track | null> {
  if (counterpartCache.has(track.videoId)) {
    return counterpartCache.get(track.videoId) ?? null;
  }

  let match: Track | null = null;
  try {
    const query = `${stripNoise(track.title).trim()} ${track.artists[0]?.name ?? track.artist}`.trim();
    const songs = await yt.searchSongs(query);
    const wantedTitle = titleKey(track);

    for (const song of songs.slice(0, 6)) {
      const candidate = normalizeSong(song);
      if (candidate.videoId === track.videoId) continue;
      if (!titlesMatch(titleKey(candidate), wantedTitle)) continue;
      if (!artistsOverlap(candidate, track)) continue;
      if (!durationsClose(candidate.duration, track.duration)) continue;
      match = candidate;
      break;
    }
  } catch {
    // Network hiccup: do not cache, let the next request try again.
    return null;
  }

  if (counterpartCache.size >= CACHE_LIMIT) {
    const oldestKey = counterpartCache.keys().next().value;
    if (oldestKey !== undefined) counterpartCache.delete(oldestKey);
  }
  counterpartCache.set(track.videoId, match);
  return match;
}

async function mapWithLimit<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await worker(items[index]);
    }
  });
  await Promise.all(runners);
  return results;
}

/**
 * Returns one entry per input track: the track itself, its audio counterpart,
 * or null when it is a music video without any audio version.
 * `maxLookups` caps how many YouTube Music searches a single response may trigger.
 */
export async function resolveAudioTracks(
  yt: YTMusic,
  tracks: Track[],
  maxLookups = 10
): Promise<Array<Track | null>> {
  const verdicts = tracks.map(classifyTrack);
  const resolved: Array<Track | null> = tracks.map((track, index) =>
    verdicts[index] === 'audio' ? track : null
  );

  const pending = tracks
    .map((track, index) => ({ track, index }))
    .filter(({ index }) => verdicts[index] !== 'audio');
  const lookups = pending.slice(0, Math.max(0, maxLookups));

  const budgetEnd = Date.now() + LOOKUP_BUDGET_MS;
  const counterparts = await mapWithLimit(lookups, LOOKUP_CONCURRENCY, ({ track }) =>
    Date.now() > budgetEnd
      ? Promise.resolve<Track | null>(null)
      : withTimeout(findAudioCounterpart(yt, track), LOOKUP_ONE_MS, null)
  );

  lookups.forEach(({ index, track }, position) => {
    const counterpart = counterparts[position];
    if (counterpart) {
      resolved[index] = { ...counterpart, type: 'SONG' };
    } else if (verdicts[index] === 'unsure') {
      resolved[index] = track;
    }
  });

  // Anything beyond the lookup budget keeps ambiguous songs and drops clear videos.
  pending.slice(lookups.length).forEach(({ index, track }) => {
    if (verdicts[index] === 'unsure') resolved[index] = track;
  });

  return resolved;
}

export async function enforceAudioOnly(
  yt: YTMusic,
  tracks: Track[],
  maxLookups = 10
): Promise<Track[]> {
  const resolved = await resolveAudioTracks(yt, tracks, maxLookups);
  const seen = new Set<string>();
  const output: Track[] = [];
  for (const track of resolved) {
    if (!track || seen.has(track.videoId)) continue;
    seen.add(track.videoId);
    output.push(track);
  }
  return output;
}

/** Same as enforceAudioOnly but keeps albums, playlists and artists in a mixed list. */
export async function enforceAudioOnlyItems(
  yt: YTMusic,
  items: HomeShelfItem[],
  maxLookups = 10
): Promise<HomeShelfItem[]> {
  const trackSlots: number[] = [];
  const tracks: Track[] = [];
  items.forEach((item, index) => {
    if (item.kind === 'TRACK') {
      trackSlots.push(index);
      tracks.push(item);
    }
  });

  const resolved = await resolveAudioTracks(yt, tracks, maxLookups);
  const replacements = new Map<number, Track | null>();
  trackSlots.forEach((slot, position) => replacements.set(slot, resolved[position]));

  const seen = new Set<string>();
  const output: HomeShelfItem[] = [];
  items.forEach((item, index) => {
    if (item.kind !== 'TRACK') {
      output.push(item);
      return;
    }
    const track = replacements.get(index);
    if (!track || seen.has(track.videoId)) return;
    seen.add(track.videoId);
    output.push({ ...track, kind: 'TRACK' });
  });
  return output;
}

/** Applies the audio-only rule across all home shelves with one shared lookup budget. */
export async function enforceAudioOnlyShelves(
  yt: YTMusic,
  shelves: HomeShelf[],
  maxLookups = 10
): Promise<HomeShelf[]> {
  const slots: string[] = [];
  const tracks: Track[] = [];
  shelves.forEach((shelf, shelfIndex) => {
    shelf.items.forEach((item, itemIndex) => {
      if (item.kind === 'TRACK') {
        slots.push(`${shelfIndex}:${itemIndex}`);
        tracks.push(item);
      }
    });
  });

  const resolved = await resolveAudioTracks(yt, tracks, maxLookups);
  const replacements = new Map<string, Track | null>();
  slots.forEach((slot, position) => replacements.set(slot, resolved[position]));

  return shelves
    .map((shelf, shelfIndex) => {
      const seen = new Set<string>();
      const items: HomeShelfItem[] = [];
      shelf.items.forEach((item, itemIndex) => {
        if (item.kind !== 'TRACK') {
          items.push(item);
          return;
        }
        const track = replacements.get(`${shelfIndex}:${itemIndex}`);
        if (!track || seen.has(track.videoId)) return;
        seen.add(track.videoId);
        items.push({ ...track, kind: 'TRACK' });
      });
      return { ...shelf, items };
    })
    .filter((shelf) => shelf.items.length > 0);
}
