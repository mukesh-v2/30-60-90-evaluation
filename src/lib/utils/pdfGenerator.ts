// ─── Client-side PDF trigger ──────────────────────────────────────────────────
// Puppeteer runs server-side via /api/employees/[id]/pdf
// This function simply calls that route and triggers the browser download.

export async function generateEvaluationPDF(
  employeeId:   string,
  employeeName: string
): Promise<void> {
  const res = await fetch(`/api/employees/${employeeId}/pdf`)

  if (!res.ok) {
    let message = 'Failed to generate PDF'
    try {
      const json = await res.json()
      if (json?.error) message = json.error
    } catch {
      // ignore parse errors
    }
    throw new Error(message)
  }

  const blob = await res.blob()
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = `${employeeName}-Evaluation-Report.pdf`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}