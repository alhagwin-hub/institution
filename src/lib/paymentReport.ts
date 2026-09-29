import logo from "@/assets/logo.png";

const safeLogo = (u?: string) => {
  if (!u) return logo;
  try {
    const url = new URL(u, window.location.origin);
    return url.protocol === "https:" || url.protocol === "http:" || u.startsWith("/") ? u : logo;
  } catch {
    return logo;
  }
};

export type PaymentRow = {
  id: string;
  full_name_ar: string | null;
  full_name_en?: string | null;
  national_id?: string | null;
  nationality?: string | null;
  phone?: string | null;
  email?: string | null;
  education_level?: string | null;
  course_title: string | null;
  paid_amount: string | null;
  payment_status: string | null;
  payment_provider?: string | null;
  paymob_transaction_id?: string | null;
  tabby_payment_id?: string | null;
  webhook_received_at: string | null;
  created_at: string | null;
};

export const STATUS_LABEL: Record<string, string> = {
  paid: "مدفوع",
  captured: "محصّل",
  authorized: "معتمد (بانتظار التحصيل)",
  pending: "قيد الانتظار",
  failed: "فشل",
  rejected: "مرفوض",
  cancelled: "ملغي",
  expired: "منتهي",
  refunded: "مسترجع",
};

export const STATUS_COLOR: Record<string, string> = {
  paid: "bg-green-100 text-green-700",
  captured: "bg-green-100 text-green-700",
  authorized: "bg-blue-100 text-blue-700",
  pending: "bg-yellow-100 text-yellow-700",
  failed: "bg-red-100 text-red-700",
  rejected: "bg-red-100 text-red-700",
  cancelled: "bg-muted text-muted-foreground",
  expired: "bg-muted text-muted-foreground",
  refunded: "bg-purple-100 text-purple-700",
};

export const fmtDate = (d: string | null | undefined) =>
  d
    ? new Date(d).toLocaleString("ar-SA", { dateStyle: "medium", timeStyle: "short" })
    : "—";

/** يحدّد طريقة الدفع من مزوّد الدفع المسجّل (Paymob/Tabby) أو من معرّفات العملية. */
export const paymentMethod = (r: PaymentRow) => {
  const provider = (r.payment_provider || "").toLowerCase();
  if (provider === "paymob" || r.paymob_transaction_id) return "Paymob — باي موب";
  if (provider === "tabby" || r.tabby_payment_id) return "تابي — ادفع لاحقًا (Tabby — Pay Later)";
  if (r.payment_status && ["paid", "captured", "authorized"].includes(r.payment_status))
    return "تابي (Tabby)";
  return "—";
};

const esc = (v: unknown) =>
  String(v ?? "—").replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string
  );

const defaultLogoUrl = () => new URL(logo, window.location.origin).href;

const shell = (title: string, body: string, logoSrc = defaultLogoUrl()) => `<!doctype html>
<html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: "Tajawal","Segoe UI",Arial,sans-serif; color:#16202b; margin:0; }
  header { display:flex; align-items:center; gap:16px; border-bottom:3px solid #0e7a63; padding-bottom:12px; margin-bottom:18px; }
  header img { height:74px; width:74px; object-fit:contain; }
  .inst { font-size:18px; font-weight:800; }
  .sub { font-size:12px; color:#5b6b7a; margin-top:3px; }
  h1 { font-size:16px; margin:0 0 4px; }
  .meta { font-size:11px; color:#5b6b7a; margin-bottom:14px; }
  table { width:100%; border-collapse:collapse; font-size:11.5px; }
  th, td { border:1px solid #cfd8e0; padding:7px 8px; text-align:right; }
  thead th { background:#eef6f4; font-weight:700; }
  tbody tr:nth-child(even) td { background:#fafcfc; }
  .kv td:first-child { width:32%; background:#f4f8f8; font-weight:700; }
  footer { margin-top:22px; font-size:10.5px; color:#7a8794; border-top:1px solid #dde5ea; padding-top:8px; display:flex; justify-content:space-between; }
  h2 { font-size:13px; margin:18px 0 8px; color:#0e7a63; }
</style></head>
<body>
<header>
  <img src="${esc(safeLogo(logoSrc))}" alt="شعار المعهد" />
  <div>
    <div class="inst">معهد بناء المستقبل المشرق العالي للتدريب</div>
    <div class="sub">Bright Future Building Higher Training Institute</div>
  </div>
</header>
${body}
<footer><span>تم إصدار التقرير آلياً من لوحة الإدارة</span><span>${esc(
  new Date().toLocaleString("ar-SA")
)}</span></footer>
<script>window.onload=()=>{setTimeout(()=>{window.print();},400)}<\/script>
</body></html>`;

const openPrint = (html: string) => {
  const w = window.open("", "_blank", "width=900,height=1000");
  if (!w) return false;
  w.document.write(html);
  w.document.close();
  return true;
};

export const printPaymentsReport = (rows: PaymentRow[], filterLabel: string, logoSrc?: string) => {
  const total = rows.reduce((s, r) => {
    const n = parseFloat(String(r.paid_amount || "").replace(/[^\d.]/g, ""));
    return s + (isNaN(n) ? 0 : n);
  }, 0);

  const body = `
  <h1>تقرير حالات الدفع</h1>
  <div class="meta">التصنيف: ${esc(filterLabel)} — عدد السجلات: ${rows.length} — إجمالي المبالغ المسجّلة: ${total.toLocaleString("ar-SA")} ر.س</div>
  <table>
    <thead><tr>
      <th>#</th><th>اسم الطالبة</th><th>رقم الهوية</th><th>الجوال</th>
      <th>المقرر المدفوع</th><th>المبلغ</th><th>طريقة الدفع</th><th>الحالة</th><th>تاريخ الطلب</th>
    </tr></thead>
    <tbody>
      ${rows
        .map(
          (r, i) => `<tr>
        <td>${i + 1}</td>
        <td>${esc(r.full_name_ar || r.full_name_en)}</td>
        <td>${esc(r.national_id)}</td>
        <td>${esc(r.phone)}</td>
        <td>${esc(r.course_title)}</td>
        <td>${esc(r.paid_amount)}</td>
        <td>${esc(paymentMethod(r))}</td>
        <td>${esc(STATUS_LABEL[r.payment_status || "pending"] || r.payment_status)}</td>
        <td>${esc(fmtDate(r.created_at))}</td>
      </tr>`
        )
        .join("")}
    </tbody>
  </table>`;
  return openPrint(shell("تقرير حالات الدفع", body, logoSrc));
};

export const printPaymentReceipt = (r: PaymentRow, logoSrc?: string) => {
  const body = `
  <h1>تقرير عملية دفع</h1>
  <div class="meta">رقم السجل: ${esc(r.id)}</div>
  <h2>بيانات الطالبة</h2>
  <table class="kv"><tbody>
    <tr><td>الاسم بالعربي</td><td>${esc(r.full_name_ar)}</td></tr>
    <tr><td>الاسم بالإنجليزي</td><td>${esc(r.full_name_en)}</td></tr>
    <tr><td>رقم الهوية</td><td>${esc(r.national_id)}</td></tr>
    <tr><td>الجنسية</td><td>${esc(r.nationality)}</td></tr>
    <tr><td>الجوال</td><td>${esc(r.phone)}</td></tr>
    <tr><td>البريد الإلكتروني</td><td>${esc(r.email)}</td></tr>
    <tr><td>المؤهل العلمي</td><td>${esc(r.education_level)}</td></tr>
    <tr><td>طريقة الدفع</td><td>${esc(paymentMethod(r))}</td></tr>
  </tbody></table>
  <h2>المقرر والدفع</h2>
  <table><thead><tr><th>المقرر المدفوع</th><th>المبلغ</th><th>الحالة</th><th>تاريخ الطلب</th><th>آخر تحديث</th></tr></thead>
  <tbody><tr>
    <td>${esc(r.course_title)}</td>
    <td>${esc(r.paid_amount)}</td>
    <td>${esc(STATUS_LABEL[r.payment_status || "pending"] || r.payment_status)}</td>
    <td>${esc(fmtDate(r.created_at))}</td>
    <td>${esc(fmtDate(r.webhook_received_at))}</td>
  </tr></tbody></table>
  ${r.tabby_payment_id ? `<div class="meta" style="margin-top:10px">معرّف عملية تابي: ${esc(r.tabby_payment_id)}</div>` : ""}`;
  return openPrint(shell("تقرير عملية دفع", body, logoSrc));
};
