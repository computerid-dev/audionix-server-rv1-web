import assert from 'node:assert/strict';
import test from 'node:test';
import type { Track } from '../core/types';
import { classifyTrack, hasLyricOrAudioHint } from './audioOnly';

const VIDEO_FRAME = 'https://i.ytimg.com/vi/abc/hqdefault.jpg';
const ALBUM_ART = 'https://lh3.googleusercontent.com/abc=w360-h360';

function makeTrack(title: string, type: Track['type'], thumbnail: string, hasAlbum = false): Track {
  return {
    videoId: 'abc',
    title,
    artist: 'Artist',
    artists: [{ artistId: null, name: 'Artist' }],
    album: hasAlbum ? { albumId: 'alb', name: 'Album' } : null,
    duration: 200,
    thumbnail,
    type,
  };
}

test('music videos are rejected', () => {
  assert.equal(classifyTrack(makeTrack('Artist - Song (Official Music Video)', 'VIDEO', VIDEO_FRAME)), 'video');
  assert.equal(classifyTrack(makeTrack('Song [Official MV]', 'VIDEO', VIDEO_FRAME)), 'video');
  assert.equal(classifyTrack(makeTrack('Lagu (Video Klip Resmi)', 'VIDEO', VIDEO_FRAME)), 'video');
  assert.equal(classifyTrack(makeTrack('Song (Live at Wembley)', 'VIDEO', VIDEO_FRAME)), 'video');
});

test('lyric videos, audio uploads and album art tracks are accepted', () => {
  assert.equal(classifyTrack(makeTrack('Song (Official Lyric Video)', 'VIDEO', VIDEO_FRAME)), 'audio');
  assert.equal(classifyTrack(makeTrack('Song (Official Audio)', 'VIDEO', VIDEO_FRAME)), 'audio');
  assert.equal(classifyTrack(makeTrack('Song (Lirik)', 'VIDEO', VIDEO_FRAME)), 'audio');
  assert.equal(classifyTrack(makeTrack('Song (Live)', 'SONG', ALBUM_ART, true)), 'audio');
});

test('ambiguous songs are kept but flagged for a lookup', () => {
  assert.equal(classifyTrack(makeTrack('Song', 'SONG', VIDEO_FRAME)), 'unsure');
});

test('lyrics tab only accepts lyric or audio uploads', () => {
  assert.equal(hasLyricOrAudioHint('Song (Official Lyric Video)'), true);
  assert.equal(hasLyricOrAudioHint('Song (Official Video)'), false);
});
