export type CleanHtmlResult = {
  url: string
  pageTitle: string
  html: string
  capturedAt: string
}

/**
 * Self-contained DOM cleaner: safe both for unit tests (with explicit doc/url)
 * and direct injection via `chrome.scripting.executeScript({ func: extractCleanHtml })`.
 */
export function extractCleanHtml(
  doc: Document = document,
  url: string = window.location.href
): CleanHtmlResult {
  const clone = doc.documentElement.cloneNode(true) as HTMLElement

  const dropSelector = [
    'script:not([type="application/ld+json"])',
    'style',
    'svg',
    'noscript',
    'iframe',
    'canvas',
    'video',
    'audio',
    'link[rel="stylesheet"]',
  ].join(',')

  for (const el of clone.querySelectorAll(dropSelector)) {
    el.remove()
  }

  const showComment = doc.defaultView?.NodeFilter?.SHOW_COMMENT ?? 128
  const walker = doc.createTreeWalker(clone, showComment)
  const comments: Node[] = []
  let current = walker.nextNode()
  while (current) {
    comments.push(current)
    current = walker.nextNode()
  }
  for (const comment of comments) {
    comment.parentNode?.removeChild(comment)
  }

  const stripAttrs = (el: Element) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase()
      if (name === 'style' || name.startsWith('on')) {
        el.removeAttribute(attr.name)
      }
    }
  }

  stripAttrs(clone)
  for (const el of clone.querySelectorAll('*')) {
    stripAttrs(el)
  }

  return {
    url,
    pageTitle: doc.title.trim().slice(0, 300),
    html: clone.outerHTML,
    capturedAt: new Date().toISOString(),
  }
}
