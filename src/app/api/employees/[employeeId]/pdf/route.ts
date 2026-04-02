import { NextRequest, NextResponse } from 'next/server'
import puppeteer from 'puppeteer'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ employeeId: string }> }
) {
  const { employeeId } = await params

  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL ||
    `${req.nextUrl.protocol}//${req.nextUrl.host}`

  // ?pdf=1 tells the page to hide sidebar, buttons, email logs
  const pageUrl = `http://localhost:${process.env.PORT ?? 4010}/employees/${employeeId}?pdf=1`

  // Forward session cookie so the page loads as authenticated
  const cookieHeader = req.headers.get('cookie') || ''

  let browser
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-web-security',  
        '--disable-gpu',
      ],
    })

    const page = await browser.newPage()
    await page.setViewport({ width: 1280, height: 900 })

    // Pass auth cookies through
    if (cookieHeader) {
      const cookies = cookieHeader
        .split(';')
        .map(pair => {
          const [name, ...rest] = pair.trim().split('=')
          return {
            name:   name.trim(),
            value:  rest.join('=').trim(),
            domain: req.nextUrl.hostname,
            path:   '/',
          }
        })
        .filter(c => c.name && c.value)

      if (cookies.length > 0) {
        await page.setCookie(...cookies)
      }
    }

    // Navigate and wait for full render
    await page.goto(pageUrl, {
      waitUntil: 'networkidle2',
      timeout:   30_000,
    })

    // Wait for main content
    await page.waitForSelector('main', { timeout: 10_000 })

    await page.evaluate(() => {
      document
        .querySelectorAll<HTMLElement>('aside, nav, [data-sidebar]')
        .forEach(el => { el.style.display = 'none' })

      const main = document.querySelector<HTMLElement>('main')
      if (main) {
        main.style.marginLeft  = '0'
        main.style.paddingLeft = '0'
      }

      document.body.style.overflow = 'visible'
    })

    // ── Spacing compression — no font size change ──────────────────────────
    await page.addStyleTag({
      content: `
        /* ── Remove all outer page gaps ── */
        body, html {
          margin: 0 !important;
          padding: 0 !important;
        }

        main {
          padding: 12px 16px !important;
        }

        /* ── Cards: tighten padding and bottom gap ── */
        .card,
        [class*="rounded-xl"],
        [class*="rounded-2xl"] {
          padding:       10px 12px !important;
          margin-bottom: 8px  !important;
        }

        /* ── Section headings: reduce vertical space ── */
        h1 { margin: 0 0 4px  !important; }
        h2 { margin: 0 0 6px  !important; }
        h3 { margin: 0 0 4px  !important; }

        /* ── Vertical spacing utilities ── */
        .space-y-8 > * + * { margin-top: 10px !important; }
        .space-y-6 > * + * { margin-top: 8px  !important; }
        .space-y-5 > * + * { margin-top: 6px  !important; }
        .space-y-4 > * + * { margin-top: 6px  !important; }
        .space-y-3 > * + * { margin-top: 4px  !important; }
        .space-y-2 > * + * { margin-top: 3px  !important; }

        /* ── Margin top utilities ── */
        .mt-8 { margin-top: 10px !important; }
        .mt-6 { margin-top: 8px  !important; }
        .mt-4 { margin-top: 6px  !important; }
        .mt-3 { margin-top: 4px  !important; }
        .mt-2 { margin-top: 3px  !important; }

        /* ── Padding utilities ── */
        .p-6  { padding: 10px 12px !important; }
        .p-5  { padding: 8px  10px !important; }
        .p-4  { padding: 7px  10px !important; }
        .px-6 { padding-left: 12px !important; padding-right: 12px !important; }
        .py-4 { padding-top: 6px   !important; padding-bottom: 6px !important; }
        .py-3 { padding-top: 5px   !important; padding-bottom: 5px !important; }
        .py-2 { padding-top: 3px   !important; padding-bottom: 3px !important; }

        /* ── Table cells ── */
        td, th {
          padding-top:    5px !important;
          padding-bottom: 5px !important;
        }

        /* ── Grid gaps ── */
        .gap-6 { gap: 8px  !important; }
        .gap-4 { gap: 6px  !important; }
        .gap-3 { gap: 4px  !important; }
        .gap-2 { gap: 3px  !important; }

        /* ── Keep cards together, avoid orphaned content ── */
        .card,
        [class*="rounded-xl"],
        [class*="rounded-2xl"] {
          page-break-inside: avoid;
          break-inside:      avoid;
        }

        /* ── Each evaluator block stays together ── */
        .space-y-5 > div,
        .space-y-4 > div {
          page-break-inside: avoid;
          break-inside:      avoid;
        }

        /* ── Never break inside a table row ── */
        tr {
          page-break-inside: avoid;
          break-inside:      avoid;
        }

        /* ── Line heights ── */
        p, li, td, th, span {
          line-height: 1.35 !important;
        }
      `,
    })

    await new Promise(r => setTimeout(r, 500))

    const pdf = await page.pdf({
      format:            'A4',
      printBackground:   true,
      // Minimal margins — let CSS control the spacing
      margin: {
        top:    '10px',
        right:  '10px',
        bottom: '10px',
        left:   '10px',
      },
      displayHeaderFooter: false,
    })

    return new NextResponse(pdf as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type':        'application/pdf',
        'Content-Disposition': `attachment; filename="Employee-Report-${employeeId}.pdf"`,
        'Cache-Control':       'no-store',
      },
    })
  } catch (err: any) {
    console.error('[PDF Route] Error:', err?.message ?? err)
    return NextResponse.json(
      { error: err?.message ?? 'Failed to generate PDF' },
      { status: 500 }
    )
  } finally {
    if (browser) await browser.close()
  }
}