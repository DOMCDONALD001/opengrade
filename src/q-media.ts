import type { Question } from './types'

export function isImgSrc(s: string) {
  const v = (s || '').trim()
  if (!v) return false
  return /^(data:image|blob:|https?:\/\/|\/)/i.test(v) || /\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(v)
}

export function choiceSrc(q: Question, i: number, opt: string) {
  return q.choiceImages?.[i] || (q.useImages && isImgSrc(opt) ? opt : '') || ''
}

export function choiceCaption(q: Question, i: number, opt: string) {
  if (opt.startsWith('__img_')) return ''
  if (isImgSrc(opt) && !q.choiceImages?.[i]) return ''
  return opt
}

export function fileToDataUrl(file: File): Promise<string> {
  if (file.type === 'image/svg+xml') {
    return new Promise((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve(String(r.result || ''))
      r.onerror = () => reject(r.error)
      r.readAsDataURL(file)
    })
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const max = 900
      const scale = Math.min(1, max / Math.max(img.width, 1), max / Math.max(img.height, 1))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        URL.revokeObjectURL(url)
        reject(new Error('canvas'))
        return
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.84))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('image'))
    }
    img.src = url
  })
}

const MAX_ATTACH_BYTES = 1_500_000

export async function attachmentFromFile(file: File): Promise<{ name: string; mime: string; dataUrl: string }> {
  const mime = file.type || 'application/octet-stream'
  if (mime.startsWith('image/') && mime !== 'image/svg+xml') {
    const dataUrl = await fileToDataUrl(file)
    return { name: file.name, mime, dataUrl }
  }
  if (file.size > MAX_ATTACH_BYTES) {
    throw new Error('That file is larger than 1.5 MB.')
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result || ''))
    r.onerror = () => reject(r.error || new Error('Could not read file'))
    r.readAsDataURL(file)
  })
  return { name: file.name, mime, dataUrl }
}

export function shuffleOrder(length: number, key: string) {
  const a = Array.from({ length }, (_, i) => i)
  let h = 2166136261
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  for (let i = length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    const j = Math.abs(h) % (i + 1)
    const tmp = a[i]
    a[i] = a[j]
    a[j] = tmp
  }
  return a
}
