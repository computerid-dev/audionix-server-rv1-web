import { NextRequest, NextResponse } from 'next/server';
import { SEED_TRACKS } from '@/lib/core/seed';
import { enforceAudioOnly } from '@/lib/server/audioOnly';
import { deadline, getYTMusicClient, normalizeSong } from '@/lib/server/ytmusic';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const videoId = (searchParams.get('videoId') || '').trim();
  const gl = searchParams.get('gl') || 'ID';

  if (!videoId) {
    return NextResponse.json({ tracks: [] }, { status: 400 });
  }

  try {
    const yt = await getYTMusicClient({ gl, hl: 'en' });
    const upNexts = await deadline(yt.getUpNexts(videoId), 12000, 'up next');
    const tracks = await enforceAudioOnly(yt, upNexts.map(normalizeSong), 6);
    return NextResponse.json({ tracks });
  } catch (error) {
    console.error('UpNext API error:', error);
    return NextResponse.json({
      tracks: SEED_TRACKS.filter((t) => t.videoId !== videoId),
    });
  }
}
