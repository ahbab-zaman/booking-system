export function customerConfirmationEmail(params: {
  customerName: string;
  businessName: string;
  serviceName: string;
  staffName: string;
  startTime: string;
  timezone: string;
  cancelUrl: string;
}): { subject: string; html: string } {
  const dateTime = formatDateTime(params.startTime, params.timezone);

  const subject = `Booking confirmed — ${params.serviceName} at ${params.businessName}`;

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:32px 16px">
    <tr><td align="center">
      <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden">
        <tr><td style="padding:32px 32px 0">
          <h1 style="margin:0;font-size:20px;font-weight:600;color:#111">Booking confirmed!</h1>
          <p style="margin:8px 0 0;font-size:14px;color:#666">Hi ${escapeHtml(params.customerName)}, your appointment at ${escapeHtml(params.businessName)} is all set.</p>
        </td></tr>
        <tr><td style="padding:20px 32px">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr><td style="padding:12px;background:#f9f9f9;border-radius:8px">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr><td style="padding:4px 0"><span style="font-size:12px;color:#888">Service</span><br><span style="font-size:14px;color:#111;font-weight:500">${escapeHtml(params.serviceName)}</span></td></tr>
                <tr><td style="padding:4px 0"><span style="font-size:12px;color:#888">Staff</span><br><span style="font-size:14px;color:#111;font-weight:500">${escapeHtml(params.staffName)}</span></td></tr>
                <tr><td style="padding:4px 0"><span style="font-size:12px;color:#888">Date & time</span><br><span style="font-size:14px;color:#111;font-weight:500">${escapeHtml(dateTime)}</span></td></tr>
              </table>
            </td></tr>
          </table>
        </td></tr>
        <tr><td style="padding:0 32px 32px">
          <p style="margin:0;font-size:13px;color:#888">Need to cancel? <a href="${escapeHtml(params.cancelUrl)}" style="color:#6366f1;text-decoration:underline">Cancel your booking</a></p>
        </td></tr>
        <tr><td style="padding:16px 32px;border-top:1px solid #eee">
          <p style="margin:0;font-size:12px;color:#aaa">${escapeHtml(params.businessName)}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { subject, html };
}

export function staffNotificationEmail(params: {
  staffName: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  serviceName: string;
  startTime: string;
  timezone: string;
  dashboardUrl: string;
}): { subject: string; html: string } {
  const dateTime = formatDateTime(params.startTime, params.timezone);

  const subject =
    `New booking — ${params.customerName} — ${params.serviceName}`;

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:32px 16px">
    <tr><td align="center">
      <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden">
        <tr><td style="padding:32px 32px 0">
          <h1 style="margin:0;font-size:20px;font-weight:600;color:#111">New booking</h1>
          <p style="margin:8px 0 0;font-size:14px;color:#666">Hi ${escapeHtml(params.staffName)}, a new booking has been confirmed.</p>
        </td></tr>
        <tr><td style="padding:20px 32px">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr><td style="padding:12px;background:#f9f9f9;border-radius:8px">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr><td style="padding:4px 0"><span style="font-size:12px;color:#888">Customer</span><br><span style="font-size:14px;color:#111;font-weight:500">${escapeHtml(params.customerName)}</span></td></tr>
                <tr><td style="padding:4px 0"><span style="font-size:12px;color:#888">Email</span><br><span style="font-size:14px;color:#111;font-weight:500">${escapeHtml(params.customerEmail)}</span></td></tr>
                ${params.customerPhone ? `<tr><td style="padding:4px 0"><span style="font-size:12px;color:#888">Phone</span><br><span style="font-size:14px;color:#111;font-weight:500">${escapeHtml(params.customerPhone)}</span></td></tr>` : ""}
                <tr><td style="padding:4px 0"><span style="font-size:12px;color:#888">Service</span><br><span style="font-size:14px;color:#111;font-weight:500">${escapeHtml(params.serviceName)}</span></td></tr>
                <tr><td style="padding:4px 0"><span style="font-size:12px;color:#888">Date & time</span><br><span style="font-size:14px;color:#111;font-weight:500">${escapeHtml(dateTime)}</span></td></tr>
              </table>
            </td></tr>
          </table>
        </td></tr>
        <tr><td style="padding:0 32px 32px">
          <a href="${escapeHtml(params.dashboardUrl)}" style="display:inline-block;padding:10px 20px;background:#6366f1;color:#fff;text-decoration:none;border-radius:6px;font-size:14px;font-weight:500">View in dashboard</a>
        </td></tr>
        <tr><td style="padding:16px 32px;border-top:1px solid #eee">
          <p style="margin:0;font-size:12px;color:#aaa">SlotFlow</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { subject, html };
}

function formatDateTime(isoString: string, timezone: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: timezone,
    timeZoneName: "short",
  }).format(date);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
