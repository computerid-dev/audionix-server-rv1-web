import { NextRequest, NextResponse } from 'next/server';
import {
  deadline,
  getYTMusicClient,
  normalizeAlbum,
  normalizePlaylist,
  normalizeSong,
  normalizeVideo,
  pickBestThumbnail,
} from '@/lib/server/ytmusic';
import { enforceAudioOnly } from '@/lib/server/audioOnly';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const kind = searchParams.get('kind');
  const id = (searchParams.get('id') || '').trim();
  const gl = searchParams.get('gl') || 'ID';

  if (!kind || !id) {
    return NextResponse.json({ error: 'Missing kind or id' }, { status: 400 });
  }

  try {
    const yt = await getYTMusicClient({ gl, hl: 'en' });

    if (kind === 'album') {
      const album = await deadline(yt.getAlbum(id), 15000, 'album');
      return NextResponse.json({
        kind: 'album',
        id: album.albumId,
        playlistId: album.playlistId,
        title: album.name,
        subtitle: `${album.artist?.name || 'Artist'}${album.year ? ` · ${album.year}` : ''}`,
        thumbnail: pickBestThumbnail(album.thumbnails),
        tracks: await enforceAudioOnly(
          yt,
          album.songs.map((s) => ({
            ...normalizeSong(s),
            thumbnail: pickBestThumbnail(s.thumbnails, s.videoId) || pickBestThumbnail(album.thumbnails),
          })),
          0
        ),
      });
    }

    if (kind === 'playlist') {
      const [playlist, videos] = await Promise.all([
        deadline(yt.getPlaylist(id), 15000, 'playlist'),
        deadline(yt.getPlaylistVideos(id), 15000, 'playlist videos'),
      ]);
      return NextResponse.json({
        kind: 'playlist',
        id: playlist.playlistId,
        title: playlist.name,
        subtitle: `${playlist.artist?.name || 'YouTube Music'} · ${videos.length || playlist.videoCount} tracks`,
        thumbnail: pickBestThumbnail(playlist.thumbnails),
        // getPlaylistVideos types every entry as VIDEO. Keep that type so the audio-only
        // pass can tell real music videos apart from album art tracks.
        tracks: await enforceAudioOnly(yt, videos.map(normalizeVideo), 24),
      });
    }

    if (kind === 'artist') {
      const artist = await deadline(yt.getArtist(id), 15000, 'artist');
      return NextResponse.json({
        kind: 'artist',
        id: artist.artistId,
        title: artist.name,
        subtitle: 'Artist',
        thumbnail: pickBestThumbnail(artist.thumbnails),
        tracks: await enforceAudioOnly(yt, artist.topSongs.map(normalizeSong), 0),
        albums: [...artist.topAlbums, ...artist.topSingles].map(normalizeAlbum),
        featuredOn: artist.featuredOn.map(normalizePlaylist),
      });
    }

    return NextResponse.json({ error: 'Unsupported detail kind' }, { status: 400 });
  } catch (error) {
    console.error('Detail API error:', error);
    return NextResponse.json(
      { error: 'Could not load details for this item' },
      { status: 500 }
    );
  }
}
