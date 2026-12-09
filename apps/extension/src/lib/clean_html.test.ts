import { describe, expect, it } from 'bun:test'
import { Window } from 'happy-dom'
import { extractCleanHtml } from './clean_html'

describe('extractCleanHtml', () => {
  it('removes scripts/styles/svgs/iframes/comments/inline handlers and keeps application/ld+json', () => {
    const win = new Window()
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>  Hotel Paradise  </title>
          <link rel="stylesheet" href="/app.css" />
          <style>.hero { color: red; }</style>
          <script src="/analytics.js"></script>
          <script type="application/ld+json">{"@type":"Hotel","name":"Hotel Paradise"}</script>
        </head>
        <body style="margin:0" onload="track()">
          <!-- secret tracking comment -->
          <main onclick="hack()">
            <h1>Hotel Paradise</h1>
            <svg viewBox="0 0 10 10"><path d="M0 0h10v10z" /></svg>
            <iframe src="https://ads.example.com"></iframe>
            <noscript>Enable JS</noscript>
          </main>
        </body>
      </html>
    `)

    const result = extractCleanHtml(win.document as unknown as Document, 'https://www.booking.com/hotel/1')

    expect(result.url).toBe('https://www.booking.com/hotel/1')
    expect(result.pageTitle).toBe('Hotel Paradise')
    expect(result.capturedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)

    expect(result.html).toContain('<h1>Hotel Paradise</h1>')
    expect(result.html).toContain('application/ld+json')
    expect(result.html).toContain('"@type":"Hotel"')

    expect(result.html).not.toContain('analytics.js')
    expect(result.html).not.toContain('<style')
    expect(result.html).not.toContain('app.css')
    expect(result.html).not.toContain('<svg')
    expect(result.html).not.toContain('<iframe')
    expect(result.html).not.toContain('<noscript')
    expect(result.html).not.toContain('secret tracking comment')
    expect(result.html).not.toContain('margin:0')
    expect(result.html).not.toContain('onload=')
    expect(result.html).not.toContain('onclick=')
  })
})
