import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getVideoUploadMime, isCompatibleVideoFile, isDirectVideoUrl, MAX_VIDEO_UPLOAD_BYTES, VIDEO_UPLOAD_ACCEPT } from '../src/lib/media/video.ts'

test('accepts iPhone QuickTime input without changing the playable URL policy', () => {
  for (const type of ['video/quicktime', '', 'application/octet-stream']) {
    const clip = new File(['media'], 'IMG_3787.MOV', { type })
    assert.equal(getVideoUploadMime(clip), 'video/quicktime')
    assert.equal(isCompatibleVideoFile(clip).valid, true)
  }
  assert.match(VIDEO_UPLOAD_ACCEPT, /\.mov/)
  assert.equal(isDirectVideoUrl('https://example.com/IMG_3787.mov'), false)
})

test('preserves existing formats and rejects unrelated and oversize inputs', () => {
  for (const [name, type] of [['clip.mp4','video/mp4'], ['clip.webm', 'video/webm'], ['clip.ogv', 'video/ogg'], ['clip.MP4', '']]) {
    assert.equal(isCompatibleVideoFile(new File(['media'],name,{type})).valid, true)
  }
  assert.equal(isCompatibleVideoFile(new File([], 'empty.mov', {type: 'video/quicktime'})).valid, false)
  assert.equal(isCompatibleVideoFile(new File(['media'], 'photo.png', {type: 'image/png'})).valid, false)
  assert.equal(isCompatibleVideoFile({name:'large.mov',type:'video/quicktime',size:MAX_VIDEO_UPLOAD_BYTES+1}).valid, false)
})
