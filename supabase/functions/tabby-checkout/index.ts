import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

// Sanitize env values so they are always valid HTTP header (ByteString) values.
// Trims surrounding whitespace and removes any character outside the printable
// latin1/ASCII range (control chars, newlines, non-latin1 unicode) which would
// otherwise crash `new Request(...)` with "not a valid ByteString".
const sanitizeHeaderValue = (v: string | undefined) =>
  (v ?? '')
    .trim()
    // strip control chars (incl. \r \n \t) and anything above U+00FF
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')

const stripWrappingQuotes = (v: string) =>
  v.replace(/^[`'\"]+|[`'\"]+$/g, '').trim()

const normalizeBearerToken = (v: string | undefined) => {
  let token = sanitizeHeaderValue(v)
  token = token.replace(/^\s*(?:export\s+)?[A-Z0-9_]+\s*=\s*/i, '')
  token = token.replace(/^Authorization\s*:\s*/i, '')
  token = token.replace(/^Bearer\s+/i, '')
  token = stripWrappingQuotes(token)
  token = token.replace(/\s+/g, '')
  return token
}

let TABBY_PUBLIC_KEY = normalizeBearerToken(Deno.env.get('TABBY_PUBLIC_KEY'))
let TABBY_MERCHANT_CODE = sanitizeHeaderValue(Deno.env.get('TABBY_MERCHANT_CODE'))
let TABBY_SECRET_KEY = normalizeBearerToken(Deno.env.get('TABBY_SECRET_KEY'))
// Webhook secret is sent inside a JSON body (not a header), but keep it clean too
const TABBY_WEBHOOK_SECRET = (Deno.env.get('TABBY_WEBHOOK_SECRET') ?? '').trim()

async function loadTabbyFromDb() {
  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )
    const { data } = await admin
      .from('tabby_settings')
      .select('merchant_code, public_key, secret_key')
      .maybeSingle()
    if (data) {
      if (data.public_key) TABBY_PUBLIC_KEY = normalizeBearerToken(data.public_key)
      if (data.secret_key) TABBY_SECRET_KEY = normalizeBearerToken(data.secret_key)
      if (data.merchant_code) TABBY_MERCHANT_CODE = sanitizeHeaderValue(data.merchant_code)
    }
  } catch (e) {
    console.error('Failed to load tabby_settings from DB', e)
  }
}

const uniqueTokens = (...tokens: string[]) =>
  tokens.filter((token, index, arr) => token && arr.indexOf(token) === index)

async function ensureWebhook() {
  const authToken = TABBY_SECRET_KEY || TABBY_PUBLIC_KEY
  if (!authToken) return
  try {
    const webhookUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/tabby-webhook`
    // Build headers defensively: only include values that are non-empty and
    // valid ByteStrings so a bad secret can never crash the fetch.
    const authHeaders: Record<string, string> = {
      Authorization: `Bearer ${authToken}`,
    }
    if (TABBY_MERCHANT_CODE) {
      authHeaders['X-Merchant-Code'] = TABBY_MERCHANT_CODE
    }
    const listRes = await fetch('https://api.tabby.sa/api/v1/webhooks', {
      headers: authHeaders,
    })
    if (listRes.ok) {
      const hooks = await listRes.json()
      const exists = Array.isArray(hooks) && hooks.some((h: any) => h?.url === webhookUrl)
      if (exists) return
    }
    const registerBody: Record<string, unknown> = { url: webhookUrl, is_test: true }
    // Ask Tabby to echo a shared secret header on every event so we can trust it
    if (TABBY_WEBHOOK_SECRET) {
      registerBody.header = { title: 'x-tabby-secret', value: TABBY_WEBHOOK_SECRET }
    }
    const createRes = await fetch('https://api.tabby.sa/api/v1/webhooks', {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify(registerBody),
    })
    if (!createRes.ok) {
      console.error('webhook registration returned', createRes.status, await createRes.text())
    }
  } catch (e) {
    console.error('webhook registration failed', e)
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    await loadTabbyFromDb()
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )

    const token = authHeader.replace('Bearer ', '')
    const { data: claims, error: authErr } = await supabase.auth.getClaims(token)
    if (authErr || !claims?.claims) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }
    const userId = claims.claims.sub

    const checkoutAuthTokens = uniqueTokens(TABBY_PUBLIC_KEY, TABBY_SECRET_KEY)
    if (!checkoutAuthTokens.length) {
      console.error('Missing Tabby auth key')
      return new Response(JSON.stringify({ error: 'Tabby not configured', details: 'Tabby auth key missing' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const body = await req.json().catch(() => ({}))
    const enrollmentId = body?.enrollment_id
    if (!enrollmentId || typeof enrollmentId !== 'string') {
      return new Response(JSON.stringify({ error: 'enrollment_id required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const { data: enrollment, error: enErr } = await supabase
      .from('enrollment_forms')
      .select('*')
      .eq('id', enrollmentId)
      .eq('user_id', userId)
      .maybeSingle()

    if (enErr || !enrollment) {
      return new Response(JSON.stringify({ error: 'Enrollment not found' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    // Normalize Arabic-Indic / Eastern-Arabic numerals to ASCII before parsing
    const normalizeDigits = (s: string) =>
      s
        .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
        .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))

    // SECURITY: never trust the client-supplied enrollment_forms.paid_amount.
    // Resolve the authoritative price from the courses table server-side.
    if (!enrollment.course_id) {
      return new Response(JSON.stringify({ error: 'Enrollment has no course' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )
    const { data: course, error: courseErr } = await admin
      .from('courses')
      .select('price, title')
      .eq('id', enrollment.course_id)
      .maybeSingle()
    if (courseErr || !course) {
      return new Response(JSON.stringify({ error: 'Course not found' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }
    const amountRaw = normalizeDigits(String(course.price ?? '')).replace(/[^\d.]/g, '')
    const amount = parseFloat(amountRaw)
    if (!amount || amount <= 0) {
      return new Response(JSON.stringify({ error: 'Invalid course price' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    // Persist the authoritative amount so downstream records stay correct
    await admin
      .from('enrollment_forms')
      .update({ paid_amount: String(course.price ?? amount) })
      .eq('id', enrollment.id)

    const origin = req.headers.get('origin') ?? 'https://bbf.edu.sa'
    const returnUrl = `${origin}/courses/${enrollment.course_id ?? ''}?payment=tabby`

    await ensureWebhook()

    const tabbyBody = {
      payment: {
        amount: amount.toFixed(2),
        currency: 'SAR',
        description: course.title ?? enrollment.course_title ?? 'Course enrollment',
        buyer: {
          phone: enrollment.phone ?? '',
          email: enrollment.email ?? '',
          name: enrollment.full_name_en || enrollment.full_name_ar || 'Student',
        },
        order: {
          reference_id: enrollment.id,
          items: [
            {
              title: course.title ?? enrollment.course_title ?? 'Course',
              quantity: 1,
              unit_price: amount.toFixed(2),
              category: 'education',
            },
          ],
        },
      },
      lang: 'ar',
      merchant_code: TABBY_MERCHANT_CODE,
      merchant_urls: {
        success: returnUrl + '&status=success',
        cancel: returnUrl + '&status=cancel',
        failure: returnUrl + '&status=failure',
      },
    }

    let tabbyRes: Response | null = null
    let tabbyText = ''
    for (const [index, token] of checkoutAuthTokens.entries()) {
      tabbyRes = await fetch('https://api.tabby.sa/api/v2/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(tabbyBody),
      })
      tabbyText = await tabbyRes.text()
      if (tabbyRes.status !== 401 || index === checkoutAuthTokens.length - 1) break
      console.warn('Tabby checkout rejected auth token, retrying with alternate configured key')
    }

    if (!tabbyRes) {
      return new Response(JSON.stringify({ error: 'Tabby request failed' }), { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    let tabbyData: any = {}
    try { tabbyData = JSON.parse(tabbyText) } catch { tabbyData = { raw: tabbyText } }
    if (!tabbyRes.ok) {
      console.error('Tabby error', tabbyRes.status, tabbyText)
      return new Response(JSON.stringify({ error: 'Tabby request failed', http_status: tabbyRes.status, details: tabbyData }), { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const installments = tabbyData?.configuration?.available_products?.installments
    const webUrl = Array.isArray(installments) && installments.length ? installments[0]?.web_url : null

    if (!webUrl) {
      console.error('Tabby not available', tabbyData)
      return new Response(JSON.stringify({ error: 'Tabby unavailable', status: tabbyData?.status, rejection_reason: tabbyData?.configuration?.products }), { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    return new Response(JSON.stringify({ web_url: webUrl, session_id: tabbyData?.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (e) {
    console.error(e)
    return new Response(JSON.stringify({ error: 'Internal error' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }
})