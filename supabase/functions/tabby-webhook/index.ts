import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

const TABBY_WEBHOOK_SECRET = Deno.env.get('TABBY_WEBHOOK_SECRET') ?? ''

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Fail closed: never accept unauthenticated requests. If no secret is
    // configured, reject everything rather than trusting arbitrary payloads.
    if (!TABBY_WEBHOOK_SECRET) {
      console.error('TABBY_WEBHOOK_SECRET is not configured; rejecting webhook request')
      return new Response(JSON.stringify({ error: 'Webhook not configured' }), { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }
    const provided = req.headers.get('x-tabby-secret') ?? req.headers.get('authorization')
    if (provided !== TABBY_WEBHOOK_SECRET && provided !== `Bearer ${TABBY_WEBHOOK_SECRET}`) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const payload = await req.json().catch(() => null)
    if (!payload) {
      return new Response(JSON.stringify({ error: 'Invalid payload' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const referenceId = payload?.order?.reference_id
    const paymentId = payload?.id
    const status = payload?.status // CREATED, AUTHORIZED, CLOSED, REJECTED, EXPIRED

    if (!referenceId) {
      return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const map: Record<string, string> = {
      AUTHORIZED: 'paid',
      CLOSED: 'paid',
      REJECTED: 'failed',
      EXPIRED: 'failed',
      CREATED: 'pending',
    }
    const paymentStatus = map[status] ?? 'pending'

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const { error } = await supabase
      .from('enrollment_forms')
      .update({
        payment_status: paymentStatus,
        tabby_payment_id: paymentId ?? null,
        tabby_status: status ?? null,
        webhook_received_at: new Date().toISOString(),
      })
      .eq('id', referenceId)

    if (error) {
      console.error('Update error', error)
      return new Response(JSON.stringify({ error: 'Update failed' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  } catch (e) {
    console.error(e)
    return new Response(JSON.stringify({ error: 'Internal error' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }
})