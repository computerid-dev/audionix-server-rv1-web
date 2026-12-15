import { NextRequest, NextResponse } from 'next/server';
import { SEED_TRACKS } from '@/lib/core/seed';
import type { HomeShelf, Track } from '@/lib/core/types';
import {
  deadline,
  getYTMusicClient,
  normalizeHomeSections,
  normalizeSong,
  withTimeout,
} from '@/lib/server/ytmusic';
import { enforceAudioOnly, enforceAudioOnlyShelves } from '@/lib/server/audioOnly';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const FRESH_MS = 3 * 60 * 1000;
const homeCache = new Map<string, { at: number; body: unknown }>();

const MOOD_QUERY_MAP: Record<string, string> = {
  energize: 'upbeat pop dance hits',
  relax: 'chill acoustic ambient indie',
  focus: 'lofi beats instrumental study',
  workout: 'high energy workout gym music',
  commute: 'feel good driving songs',
  party: 'top dance party hits',
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const gl = searchParams.get('gl') || 'ID';
  const mood = (searchParams.get('mood') || 'all').toLowerCase();
  const cookie = req.headers.get('x-yt-cookie') || undefined;

  const cacheKey = `${gl}:${mood}:${cookie ? 'cookie' : 'anon'}`;
  const cached = homeCache.get(cacheKey);
  if (cached && Date.now() - cached.at < FRESH_MS) {
    return NextResponse.json(cached.body);
  }

  try {
    const yt = await getYTMusicClient({ gl, hl: 'en', cookies: cookie });

    if (mood !== 'all' && MOOD_QUERY_MAP[mood]) {
      const [songs, playlists] = await Promise.all([
        deadline(yt.searchSongs(MOOD_QUERY_MAP[mood]), 12000, 'mood songs').then((res) => res.slice(0, 16)),
        withTimeout(yt.searchPlaylists(MOOD_QUERY_MAP[mood]), 12000, []).then((res) => res.slice(0, 8)),
      ]);

      const moodTracks = songs.map(normalizeSong);
      const shelves: HomeShelf[] = [
        {
          id: `mood-tracks-${mood}`,
          title: `${mood.charAt(0).toUpperCase() + mood.slice(1)} Picks`,
          items: moodTracks.map((t) => ({ ...t, kind: 'TRACK' as const })),
        },
        {
          id: `mood-playlists-${mood}`,
          title: `${mood.charAt(0).toUpperCase() + mood.slice(1)} Mixes & Playlists`,
          items: playlists.map((p) => ({
            type: 'PLAYLIST' as const,
            kind: 'PLAYLIST' as const,
            playlistId: p.playlistId,
            title: p.name,
            artist: p.artist?.name || 'YouTube Music',
            thumbnail: p.thumbnails[p.thumbnails.length - 1]?.url || '',
          })),
        },
      ];

      const moodBody = {
        shelves,
        quickPickCandidates: moodTracks,
        source: 'ytmusic-api',
      };
      homeCache.set(cacheKey, { at: Date.now(), body: moodBody });
      return NextResponse.json(moodBody);
    }

    const [rawSections, chartSongs] = await Promise.all([
      deadline(yt.getHomeSections(), 12000, 'home sections'),
      withTimeout(yt.searchSongs(gl === 'ID' ? 'top hits indonesia' : 'top global hits'), 10000, []),
    ]);

    const shelves = await enforceAudioOnlyShelves(yt, normalizeHomeSections(rawSections), 8);
    const chartTracks: Track[] = await enforceAudioOnly(
      yt,
      chartSongs.slice(0, 16).map(normalizeSong),
      0
    );

    const shelfTracks: Track[] = [];
    for (const shelf of shelves) {
      for (const item of shelf.items) {
        if (item.kind === 'TRACK') {
          shelfTracks.push(item);
        }
      }
    }

    const quickPickCandidates =
      chartTracks.length > 0 ? [...chartTracks, ...shelfTracks] : shelfTracks;

    // YouTube Music mengatur beranda berdasarkan IP server, bukan parameter gl. Supaya pengguna
    // Indonesia tetap melihat lagu lokal di paling atas, rak "Hits Indonesia" selalu disisipkan di depan.
    const localShelf: HomeShelf[] =
      gl.toUpperCase() === 'ID' && chartTracks.length > 0
        ? [
            {
              id: 'top-indonesia',
              title: 'Hits Indonesia',
              items: chartTracks.map((t) => ({ ...t, kind: 'TRACK' as const })),
            },
          ]
        : [];
    const allShelves = [...localShelf, ...shelves];

    const body = {
      shelves: allShelves,
      quickPickCandidates: quickPickCandidates.slice(0, 32),
      source: 'ytmusic-api',
    };
    if (allShelves.length > 0) homeCache.set(cacheKey, { at: Date.now(), body });
    return NextResponse.json(body);
  } catch (error) {
    console.error('Home API fallback triggered:', error);
    // Kalau YouTube lagi lambat, pakai hasil terakhir yang berhasil (walau sudah lama) daripada seed.
    if (cached) return NextResponse.json(cached.body);
    return NextResponse.json({
      shelves: [
        {
          id: 'fallback-essentials',
          title: 'Essential Mixes',
          items: SEED_TRACKS.map((t) => ({ ...t, kind: 'TRACK' as const })),
        },
      ],
      quickPickCandidates: SEED_TRACKS,
      source: 'fallback',
    });
  }
}
