import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'

const require = createRequire(import.meta.url)
const { images } = require('../next.config.js')
const { getImgProps } = require('next/dist/shared/lib/get-img-props.js')
const { imageConfigDefault } = require('next/dist/shared/lib/image-config.js')
const defaultLoader = require('next/dist/shared/lib/image-loader.js').default

test('the catalogue renders product photos directly and keeps lazy loading', () => {
  const original = 'https://catalogue-fixture.supabase.co/storage/v1/object/public/products/piece/photo.jpeg'
  const { props } = getImgProps(
    { src: original, alt: 'T-shirt', fill: true, sizes: '(max-width: 640px) 44vw, 230px' },
    { defaultLoader, imgConf: { ...imageConfigDefault, ...images } },
  )

  assert.equal(props.src, original)
  assert.equal(props.srcSet, undefined)
  assert.equal(props.loading, 'lazy')
  assert.equal(props.alt, 'T-shirt')
  assert.equal(props.style.position, 'absolute')
})
