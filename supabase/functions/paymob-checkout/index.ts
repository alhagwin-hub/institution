import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'

import { amountCents } from '../_shared/paymentRules.ts'
import { canStartCoursePayment } from '../_shared/diplomaForm.ts'

const BASE = 'https://ksa.paymob.com'

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function safeLog(msg: string, meta: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ fn: 'paymob-checkout', msg, ...meta }))
}

async function paymobPost(path: string, body: unknown, secretKey: string) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Token ${secretKey}`,
    },
    body: JSON.stringify(body),
  })
  const raw = await res.text()
  let data: any = {}
  try { data = raw ? JSON.parse(raw) : {} } catch { data = {} }
  if (!res.ok) {
    // Paymob returns validation details in varying shapes; log the body (it contains no secrets).
    safeLog('paymob request failed', { path, status: res.status, body: raw.slice(0, 500) })
    const err = new Error(`paymob ${path} failed: ${res.status}`) as Error & { status?: number; detail?: string }
    err.status = res.status
    err.detail = raw.slice(0, 300)
    throw err
  }
  return data
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)

  const secretKey = Deno.env.get('PAYMOB_SECRET_KEY')
  const publicKey = Deno.env.get('PAYMOB_PUBLIC_KEY')
  const integrationId = Deno.env.get('PAYMOB_INTEGRATION_ID')
  const applePayIntegrationId = Deno.env.get('PAYMOB_APPLE_PAY_INTEGRATION_ID')

  if (!secretKey || !publicKey) {
    safeLog('missing config', { secretKey: !!secretKey, publicKey: !!publicKey })
    return json({ error: 'paymob not configured' }, 500)
  }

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
    .select('id, user_id, paid_amount, payment_status, expected_amount_cents, course_id, diploma_form_accepted_at, full_name_en, full_name_ar, email, phone')
    .eq('id', enrollmentId)
    .single()
  if (fErr || !form) return json({ error: 'enrollment not found' }, 404)
  if (form.user_id !== user.id) return json({ error: 'forbidden' }, 403)
  if (form.payment_status === 'paid') return json({ error: 'already paid' }, 409)

  let course: { price: string | null; category_id: string | null } | null = null
  if (form.course_id) {
    const { data: courseRow } = await admin.from('courses').select('price, category_id').eq('id', form.course_id).single()
    course = courseRow
    if (course?.category_id) {
      const { data: category } = await admin.from('categories').select('name').eq('id', course.category_id).maybeSingle()
      if (!canStartCoursePayment(category?.name, form.diploma_form_accepted_at)) {
        return json({ error: 'diploma_form_agreement_required' }, 403)
      }
    }
  }

  let charge = form.expected_amount_cents ? Number(form.expected_amount_cents) : null
  if (!charge && form.course_id) {
    charge = amountCents(course?.price)
    if (charge) {
      const { error } = await admin.from('enrollment_forms').update({ expected_amount_cents: charge }).eq('id', form.id).is('expected_amount_cents', null)
      if (error) return json({ error: 'charge save failed' }, 500)
      const { data: saved } = await admin.from('enrollment_forms').select('expected_amount_cents').eq('id', form.id).single()
      charge = Number(saved?.expected_amount_cents) || null
    }
  }
  if (!charge || !Number.isSafeInteger(charge) || charge <= 0) return json({ error: 'amount not available' }, 400)
  const amountCentsValue = charge

  const paymentMethods: (number | string)[] = []
  if (integrationId) paymentMethods.push(Number(integrationId))
  if (applePayIntegrationId) paymentMethods.push(Number(applePayIntegrationId))
  if (paymentMethods.length === 0) {
    safeLog('missing integration id')
    return json({ error: 'paymob integration not configured' }, 500)
  }

  const [firstName, ...rest] = (form.full_name_en || form.full_name_ar || 'Student').trim().split(/\s+/)
  const lastName = rest.join(' ') || 'BBF'

  const redirectUrl = `https://bbf.edu.sa/payment/result?course=${form.course_id ?? ''}&enrollment=${form.id}`
  const webhookUrl = 'https://hfnwxpqnhznbkvnhiihq.supabase.co/functions/v1/paymob-webhook'

  // Paymob rejects a special_reference that was already used, so each attempt gets a unique
  // suffix. The webhook resolves the enrollment from the leading UUID.
  const specialReference = `${form.id}-${Date.now()}`

  const buildBody = (methods: (number | string)[]) => ({
    amount: amountCentsValue,
    currency: 'SAR',
    payment_methods: methods,
    special_reference: specialReference,
    redirection_url: redirectUrl,
    notification_url: webhookUrl,
    billing_data: {
      first_name: firstName || 'Student',
      last_name: lastName,
      email: form.email || 'na@bbf.edu.sa',
      phone_number: form.phone || '0500000000',
      apartment: 'NA', floor: 'NA', street: 'NA', building: 'NA',
      shipping_method: 'NA', postal_code: 'NA', city: 'Riyadh',
      country: 'SAU', state: 'Riyadh',
    },
    customer: {
      first_name: firstName || 'Student',
      last_name: lastName,
      email: form.email || 'na@bbf.edu.sa',
      phone_number: form.phone || '0500000000',
    },
    items: [
      {
        name: 'Course Enrollment',
        amount: amountCentsValue,
        quantity: 1,
      },
    ],
  })

  try {
    let intention: any
    try {
      intention = await paymobPost('/v1/intention/', buildBody(paymentMethods), secretKey)
    } catch (firstErr) {
      // A bad/foreign integration id (commonly the Apple Pay one) makes Paymob reject the
      // whole intention — retry with the card integration alone before giving up.
      const cardOnly = integrationId ? [Number(integrationId)] : []
      if (cardOnly.length && paymentMethods.length > 1) {
        safeLog('retrying with card integration only', { enrollment: form.id })
        intention = await paymobPost('/v1/intention/', buildBody(cardOnly), secretKey)
      } else {
        throw firstErr
      }
    }

    const clientSecret = intention?.client_secret
    const intentionId = intention?.id
    const intentionOrderId = intention?.intention_order_id ? String(intention.intention_order_id) : null
    if (!clientSecret || !intentionId) {
      safeLog('intention missing secrets', { intentionId, hasClientSecret: !!clientSecret })
      return json({ error: 'payment init failed' }, 502)
    }

    const { error: saveError } = await admin.from('enrollment_forms')
      .update({ payment_provider: 'paymob', paymob_order_id: intentionOrderId })
      .eq('id', form.id)
    if (saveError) return json({ error: 'payment reference save failed' }, 500)

    const checkoutUrl = `${BASE}/unifiedcheckout/?publicKey=${encodeURIComponent(publicKey)}&clientSecret=${encodeURIComponent(clientSecret)}`

    safeLog('checkout created', { enrollment: form.id, intention: intentionId })
    return json({ checkout_url: checkoutUrl, client_secret: clientSecret, intention_id: intentionId })
  } catch (e) {
    const detail = (e as { detail?: string })?.detail ?? ''
    safeLog('checkout failed', { enrollment: form.id, error: String(e).slice(0, 120), detail })
    return json({ error: 'payment init failed', detail }, 502)
  }
})
