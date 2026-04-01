interface TemplateData {
  evaluatorName: string; employeeName: string; employeeCode: string
  department: string; joiningDate: string; evaluationLink: string
  dayTrigger: number; isFinalReminder: boolean
}

export function generateReminder90Template(d: TemplateData): { subject: string; html: string } {
  const subject = d.isFinalReminder
    ? `[Final Reminder] 90-Day Evaluation – ${d.employeeName} (${d.employeeCode})`
    : `[Reminder] 90-Day Evaluation – ${d.employeeName} (${d.employeeCode})`

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
  <style>
    body{font-family:Arial,sans-serif;background:#f4f4f4;margin:0;padding:0;color:#333}
    .wrap{max-width:600px;margin:24px auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.1)}
    .hdr{background:#059669;color:#fff;padding:24px 32px}
    .hdr h1{margin:0;font-size:20px}
    .bdy{padding:32px}
    .box{background:#ecfdf5;border-left:4px solid #059669;padding:16px;border-radius:4px;margin:20px 0}
    .row{margin:6px 0;display:flex}
    .lbl{font-weight:700;min-width:160px;color:#555}
    .btn{display:inline-block;background:#059669;color:#fff;padding:14px 32px;border-radius:6px;text-decoration:none;font-weight:700;margin:20px 0}
    .badge{background:#dc2626;color:#fff;padding:3px 8px;border-radius:4px;font-size:11px;font-weight:700;margin-left:8px}
    .ftr{background:#f9fafb;padding:16px 32px;text-align:center;color:#888;font-size:12px;border-top:1px solid #eee}
    .warn{font-size:13px;color:#dc2626}.note{font-size:13px;color:#888}
    .highlight{background:#d1fae5;border:1px solid #059669;padding:12px 16px;border-radius:6px;margin:16px 0;font-size:14px}
  </style></head><body>
  <div class="wrap">
    <div class="hdr"><h1>📋 90-Day Performance Evaluation${d.isFinalReminder ? '<span class="badge">FINAL REMINDER</span>' : ''}</h1></div>
    <div class="bdy">
      <p>Dear <strong>${d.evaluatorName}</strong>,</p>
      <p>${d.isFinalReminder
        ? 'This is your <strong>final reminder</strong> to submit the 90-day performance evaluation. This includes a <strong>confirmation recommendation</strong> for the employee.'
        : `This is reminder <strong>Day ${d.dayTrigger}</strong> to complete the 90-day performance evaluation.`}</p>
      <div class="highlight">⚠️ This evaluation includes a <strong>recommendation for employee confirmation/continuation</strong>.</div>
      <div class="box">
        <div class="row"><span class="lbl">Employee Name:</span><span>${d.employeeName}</span></div>
        <div class="row"><span class="lbl">Employee Code:</span><span>${d.employeeCode}</span></div>
        <div class="row"><span class="lbl">Department:</span><span>${d.department}</span></div>
        <div class="row"><span class="lbl">Joining Date:</span><span>${d.joiningDate}</span></div>
        <div class="row"><span class="lbl">Evaluation Period:</span><span>90 Days (Final)</span></div>
      </div>
      <a href="${d.evaluationLink}" class="btn">Complete Evaluation →</a>
      <p class="note">If the button doesn't work, copy this link:<br/><a href="${d.evaluationLink}">${d.evaluationLink}</a></p>
      <p class="warn"><strong>Note:</strong> This link is unique to you. Do not share it.</p>
    </div>
    <div class="ftr"><p>Automated message from HR Evaluation System. Do not reply to this email.</p></div>
  </div></body></html>`

  return { subject, html }
}