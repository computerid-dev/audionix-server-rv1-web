import { NextRequest, NextResponse } from 'next/server';
import {
  deadline,
  getYTMusicClient,
  normalizeAlbum,
  normalizeArtist,
  normalizePlaylist,
  normalizeSearchItem,
  normalizeSong,
  normalizeVideo,
} from '@/lib/server/ytmusic';
import {
  enforceAudioOnly,
  enforceAudioOnlyItems,
  hasLyricOrAudioHint,
} from '@/lib/server/audioOnly';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = (searchParams.get('q') || '').trim();
  const type = (searchParams.get('type') || 'all').toLowerCase();
  const gl = searchParams.get('gl') || 'ID';
  const suggest = searchParams.get('suggest') === '1';

  if (!query) {
    return NextResponse.json({ results: [], suggestions: [] });
  }

  try {
    const yt = await getYTMusicClient({ gl, hl: 'en' });

    if (suggest) {
      const suggestions = await deadline(yt.getSearchSuggestions(query), 8000, 'suggest');
      return NextResponse.json({ suggestions: suggestions.slice(0, 8) });
    }

    if (type === 'songs') {
      const songs = await enforceAudioOnly(yt, (await deadline(yt.searchSongs(query), 12000, 'search songs')).map(normalizeSong), 4);
      return NextResponse.json({
        results: songs.map((track) => ({ ...track, kind: 'TRACK' })),
      });
    }

    if (type === 'videos') {
      // "Videos" is now the lyrics tab: only lyric videos and audio uploads are returned,
      // because they stay in sync with the synced lyrics (music videos do not).
      const videos = await deadline(yt.searchVideos(`${query} lyrics`), 12000, 'search videos');
      const lyricTracks = videos
        .map(normalizeVideo)
        .filter((track) => hasLyricOrAudioHint(track.title));
      return NextResponse.json({
        results: lyricTracks.map((track) => ({ ...track, kind: 'TRACK' })),
      });
    }

    if (type === 'albums') {
      const albums = await deadline(yt.searchAlbums(query), 12000, 'search albums');
      return NextResponse.json({
        results: albums.map((a) => ({ ...normalizeAlbum(a), kind: 'ALBUM' })),
      });
    }

    if (type === 'artists') {
      const artists = await deadline(yt.searchArtists(query), 12000, 'search artists');
      return NextResponse.json({
        results: artists.map((a) => ({ ...normalizeArtist(a), kind: 'ARTIST' })),
      });
    }

    if (type === 'playlists') {
      const playlists = await deadline(yt.searchPlaylists(query), 12000, 'search playlists');
      return NextResponse.json({
        results: playlists.map((p) => ({
          ...normalizePlaylist(p),
          kind: 'PLAYLIST',
        })),
      });
    }

    const mixed = await deadline(yt.search(query), 12000, 'search');
    const normalized = mixed
      .map(normalizeSearchItem)
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const audioOnly = await enforceAudioOnlyItems(yt, normalized, 8);
    return NextResponse.json({ results: audioOnly });
  } catch (error) {
    console.error('Search API error:', error);
    return NextResponse.json(
      { error: 'Search temporarily unavailable', results: [], suggestions: [] },
      { status: 500 }
    );
  }
}
