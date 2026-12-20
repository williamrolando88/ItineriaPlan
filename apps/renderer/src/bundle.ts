import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundle } from '@remotion/bundler'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const entryPoint = path.resolve(__dirname, 'remotion/index.ts')
const outDir = path.resolve(__dirname, '../remotion-bundle')

const location = await bundle({
  entryPoint,
  outDir,
})

console.log(`Remotion bundle written to ${location}`)
