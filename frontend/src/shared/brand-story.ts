export type StorySpan = {
  text: string
  bold: boolean
  italic: boolean
}

export type StoryBlock =
  | { kind: 'paragraph'; spans: StorySpan[] }
  | { kind: 'list'; items: StorySpan[][] }

export function parseStory(source: string): StoryBlock[] {
  const text = source.replace(/\r\n/g, '\n').trim()
  if (!text) return []
  return text.split(/\n{2,}/).map((chunk) => {
    const lines = chunk.split('\n')
    if (lines.every((line) => line.startsWith('- '))) {
      return { kind: 'list', items: lines.map((line) => parseInline(line.slice(2))) }
    }
    return { kind: 'paragraph', spans: parseInline(chunk) }
  })
}

export function storyToHtml(source: string) {
  return parseStory(source)
    .map((block) => {
      if (block.kind === 'list') {
        const items = block.items.map((item) => `<li>${spansToHtml(item)}</li>`).join('')
        return `<ul>${items}</ul>`
      }
      return `<p>${spansToHtml(block.spans)}</p>`
    })
    .join('')
}

export function htmlToStory(html: string) {
  const document = new DOMParser().parseFromString(html, 'text/html')
  const blocks: string[] = []
  for (const node of document.body.childNodes) pushBlock(node, blocks)
  return blocks.join('\n\n').replace(/\n{3,}/g, '\n\n').trim()
}

function parseInline(source: string): StorySpan[] {
  const spans: StorySpan[] = []
  let bold = false
  let italic = false
  let buffer = ''
  const flush = () => {
    if (!buffer) return
    spans.push({ text: buffer, bold, italic })
    buffer = ''
  }
  for (let index = 0; index < source.length; index += 1) {
    if (source.startsWith('**', index)) {
      flush()
      bold = !bold
      index += 1
      continue
    }
    if (source[index] === '*') {
      flush()
      italic = !italic
      continue
    }
    buffer += source[index]
  }
  flush()
  return spans.length > 0 ? spans : [{ text: '', bold: false, italic: false }]
}

function spansToHtml(spans: StorySpan[]) {
  return spans
    .map((span) => {
      let html = escapeHtml(span.text).replaceAll('\n', '<br>')
      if (span.italic) html = `<em>${html}</em>`
      if (span.bold) html = `<strong>${html}</strong>`
      return html
    })
    .join('')
}

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function pushBlock(node: Node, blocks: string[]) {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = (node.textContent ?? '').trim()
    if (text) blocks.push(text)
    return
  }
  if (!(node instanceof HTMLElement)) return
  const tag = node.tagName
  if (tag === 'UL' || tag === 'OL') {
    const items = [...node.children]
      .filter((child) => child.tagName === 'LI')
      .map((item) => `- ${inlineText(item).trim()}`)
      .filter((item) => item !== '-')
    if (items.length > 0) blocks.push(items.join('\n'))
    return
  }
  const text = inlineText(node).trim()
  if (text) blocks.push(text)
}

function inlineText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? ''
  if (!(node instanceof HTMLElement)) return ''
  const tag = node.tagName
  if (tag === 'BR') return '\n'
  if (tag === 'UL' || tag === 'OL') {
    return [...node.children]
      .filter((child) => child.tagName === 'LI')
      .map((item) => `- ${inlineText(item).trim()}`)
      .filter((item) => item !== '-')
      .join('\n')
  }
  const inner = [...node.childNodes].map((child) => inlineText(child)).join('')
  const weight = node.style.fontWeight
  const bold = tag === 'STRONG' || tag === 'B' || weight === 'bold' || Number(weight) >= 600
  const italic = tag === 'EM' || tag === 'I' || node.style.fontStyle === 'italic'
  if (bold) return `**${inner}**`
  if (italic) return `*${inner}*`
  return inner
}
