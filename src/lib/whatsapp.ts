export function buildWhatsAppMessage(
  buddyName: string,
  employeeName: string,
  joiningDate: string | Date,
): string {
  const date = new Date(joiningDate).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
  return (
    `Hi ${buddyName},\n` +
    `You have been assigned as the Buddy for ${employeeName}, who joined us on ${date}.\n\n` +
    `Please use the link below to access your Buddy checklist and complete the milestone check-ins at Day 30, Day 60, and Day 90.\n\n` +
    `Your Checklist Link: https://envirocarelabs.com/wp-content/uploads/2026/06/Buddy_Checklist.pdf\n\n` +
    `If you have any questions or need any assistance, please feel free to reach out to the HR team.\n\n` +
    `Thank you for your support, commitment, and for helping create a positive onboarding experience. We truly appreciate your contribution!\n\n` +
    `Happy Buddying!`
  )
}

export function buildWhatsAppUrl(
  phone: string,
  buddyName: string,
  employeeName: string,
  joiningDate: string | Date,
): string {
  const digits  = phone.replace(/\D/g, '')
  const message = buildWhatsAppMessage(buddyName, employeeName, joiningDate)
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}