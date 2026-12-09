'use client'

import {
  BlobSource, BufferTarget, Conversion, Input, MP4, Mp4OutputFormat, Output, QTFF,
  type ConversionVideoOptions,
} from 'mediabunny'
import { MAX_VIDEO_UPLOAD_BYTES } from './video'

const CONVERSION_TIMEOUT_MS = 180_000
const SUGGEST_MP4 = 'Réessaie sur un appareil récent ou réexporte en MP4 (H.264).'

export async function prepareVideoForUpload(
  file: File,
  mime: string,
  onProgress: (fraction: number) => void,
): Promise<{ file: File; contentType: string }> {
  if (mime !== 'video/quicktime' && mime !== 'video/mp4') return { file, contentType: mime }

  const input = new Input({ formats: [QTFF, MP4], source: new BlobSource(file) })
  let conversionTimer: ReturnType<typeof setTimeout> | undefined

  try {
    const [format, video, audio] = await Promise.all([
      input.getFormat(), input.getPrimaryVideoTrack(), input.getPrimaryAudioTrack(),
    ])
    if (!video) throw new Error('Aucune piste vidéo lisible dans ce fichier.')
    const [videoCodec, audioCodec] = await Promise.all([video.getCodec(), audio?.getCodec()])
    if (mime === 'video/mp4' && format === MP4 && videoCodec === 'avc' && (!audio || audioCodec === 'aac')) {
      return { file, contentType: 'video/mp4' }
    }

    let videoOptions: ConversionVideoOptions = { codec: 'avc' }
    if (videoCodec !== 'avc') {
      const [width, height, duration] = await Promise.all([
        video.getDisplayWidth(), video.getDisplayHeight(), video.computeDuration(),
      ])
      if (!(duration > 0 && Number.isFinite(duration)) || !(width > 0 && height > 0)) {
        throw new Error('Les dimensions ou la durée de cette vidéo ne sont pas lisibles.')
      }
      const scale = Math.min(1, 1920 / Math.max(width, height), 1080 / Math.min(width, height))
      const even = (value: number) => Math.max(2, Math.floor(value * scale / 2) * 2)
      // Leave room for the audio track, timestamps and a small encoding margin.
      const bitrate = Math.min(4_500_000, Math.floor(MAX_VIDEO_UPLOAD_BYTES * 8 * .82 / duration) - 160_000)
      if (bitrate < 180_000) {
        throw new Error('Cette vidéo est trop longue pour être convertie sous 50 Mo. Raccourcis-la puis réessaie.')
      }
      videoOptions = {
        ...videoOptions, width: even(width), height: even(height), fit: 'contain',
        quality: bitrate, allowTransformationMetadata: false,
      }
    }

    const target = new BufferTarget()
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target })
    const conversion = await Conversion.init({
      input, output, tracks: 'primary', video: videoOptions, audio: { codec: 'aac' },
      // Don't carry over metadata such as the filming location into a public asset.
      tags: {},
    })

    if (!conversion.isValid || !conversion.utilizedTracks.includes(video)) {
      throw new Error(`Cet appareil ne peut pas convertir cette vidéo. ${SUGGEST_MP4}`)
    }
    if (audio && !conversion.utilizedTracks.includes(audio)) {
      throw new Error(`Cet appareil ne peut pas conserver le son de cette vidéo. ${SUGGEST_MP4}`)
    }

    conversion.onProgress = onProgress
    const timeout = new Promise<never>((_, reject) => {
      conversionTimer = setTimeout(() => {
        reject(new Error(`La conversion prend trop de temps. ${SUGGEST_MP4}`))
        void conversion.cancel().catch(() => {})
      }, CONVERSION_TIMEOUT_MS)
    })
    await Promise.race([conversion.execute(), timeout])

    const bytes = target.buffer
    if (!bytes?.byteLength) throw new Error('La conversion n’a produit aucun fichier.')
    if (bytes.byteLength > MAX_VIDEO_UPLOAD_BYTES) {
      throw new Error('La vidéo convertie dépasse 50 Mo. Raccourcis-la puis réessaie.')
    }
    const name = file.name.replace(/\.[^.]+$/, '') || 'video'
    return { file: new File([bytes], `${name}.mp4`, { type: 'video/mp4' }), contentType: 'video/mp4' }
  } catch (error) {
    if (error instanceof Error && /^(?:Aucune piste|Les dimensions|Cette vidéo|Cet appareil|La conversion|La vidéo convertie)/.test(error.message)) throw error
    throw new Error(`Impossible de lire ou de convertir ce fichier. ${SUGGEST_MP4}`)
  } finally {
    clearTimeout(conversionTimer)
    input.dispose()
  }
}
