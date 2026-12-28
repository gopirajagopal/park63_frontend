/** Opens WhatsApp with the notice ready to send. The person picks the group. */
export function whatsappLink(notice: { id: string; title: string }) {
  const text = `${notice.title}\n${window.location.origin}/announcements/${notice.id}`
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}
