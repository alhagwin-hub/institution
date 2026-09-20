import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'

const API = 'https://accept.paymob.com/api'

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function safeLog(msg: string, meta: Record<string, unknown> = {}) {
  // Never log API keys or card data
  console.log(JSON.stringify({ fn: 'paymob-checkout', msg, ...meta }))
}

async function paymobPost(path: string, body: unknown) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`paymob ${path} failed: ${res.status}`)
  return data
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)

  const apiKey = Deno.env.get('PAYMOB_API_KEY')
  const integrationId = Deno.env.get('PAYMOB_INTEGRATION_ID')
  if (!apiKey || !integrationId) {
    safeLog('missing config', { apiKey: !!apiKey, integrationId: !!integrationId })
    return json({ error: 'paymob not configured' }, 500)
  }

  // Authenticated user only
  const authHeader = req.headers.get('Authorization') ?? ''
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  })
  const { data: { user }, error: authErr } = await userClient.auth.getUser()
  if (authErr || !user) return json({ error: 'not authenticated' }, 401)

  let enrollmentId: string
  try {
    const body = await req.json()
    enrollmentId = String(body?.enrollment_id ?? '')
    if (!/^[0-9a-f-]{36}$/i.test(enrollmentId)) throw new Error('bad id')
  } catch {
    return json({ error: 'invalid enrollment_id' }, 400)
  }

  const admin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: form, error: fErr } = await admin
    .from('enrollment_forms')
    .select('id, user_id, paid_amount, payment_status, course_id, full_name_en, full_name_ar, email, phone')
    .eq('id', enrollmentId)
    .single()
  if (fErr || !form) return json({ error: 'enrollment not found' }, 404)
  if (form.user_id !== user.id) return json({ error: 'forbidden' }, 403)
  if (form.payment_status === 'paid') return json({ error: 'already paid' }, 409)

  // Resolve amount: paid_amount -> course price
  let amountStr = (form.paid_amount ?? '').replace(/[^0-9.]/g, '')
  if (!amountStr && form.course_id) {
    const { data: course } = await admin.from('courses').select('price').eq('id', form.course_id).single()
    amountStr = (course?.price ?? '').replace(/[^0-9.]/g, '')
  }
  const amount = Number(amountStr)
  if (!amount || amount <= 0) return json({ error: 'amount not available' }, 400)
  const amountCents = Math.round(amount * 100)

  try {
    // 1) Auth token
    const auth = await paymobPost('/auth/tokens', { api_key: apiKey })
    const token: string = auth.token

    // 2) Create order linked to the enrollment form
    const order = await paymobPost('/ecommerce/orders', {
      auth_token: token,
      delivery_needed: false,
      amount_cents: amountCents,
      currency: 'SAR',
      merchant_order_id: form.id,
      items: [],
    })

    // 3) Payment key
    const [firstName, ...rest] = (form.full_name_en || form.full_name_ar || 'Student').trim().split(/\s+/)
    const payKey = await paymobPost('/acceptance/payment_keys', {
      auth_token: token,
      amount_cents: amountCents,
      expiration: 3600,
      order_id: order.id,
      currency: 'SAR',
      integration_id: Number(integrationId),
      billing_data: {
        first_name: firstName || 'Student',
        last_name: rest.join(' ') || 'BBF',
        email: form.email || 'na@bbf.edu.sa',
        phone_number: form.phone || '0500000000',
        apartment: 'NA', floor: 'NA', street: 'NA', building: 'NA',
        shipping_method: 'NA', postal_code: 'NA', city: 'Riyadh',
        country: 'SA', state: 'Riyadh',
      },
    })

    await admin.from('enrollment_forms')
      .update({ paymob_order_id: String(order.id), payment_provider: 'paymob' })
      .eq('id', form.id)

    const iframeId = Deno.env.get('PAYMOB_IFRAME_ID')
    const url = iframeId
      ? `https://accept.paymob.com/api/acceptance/iframes/${iframeId}?payment_token=${payKey.token}`
      : null

    safeLog('checkout created', { enrollment: form.id, order: order.id })
    return json({ payment_token: payKey.token, iframe_url: url, order_id: order.id })
  } catch (e) {
    safeLog('checkout failed', { enrollment: form.id, error: String(e).slice(0, 120) })
    return json({ error: 'payment init failed' }, 502)
  }
})
