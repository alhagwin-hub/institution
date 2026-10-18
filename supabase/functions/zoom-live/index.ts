import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const b64url = (data: Uint8Array | string) => {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
};
const signJwt = async (payload: Record<string, unknown>, secret: string) => {
  const head = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64url(JSON.stringify(payload));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${head}.${body}`)));
  return `${head}.${body}.${b64url(sig)}`;
};

const zoomToken = async () => {
  const id = Deno.env.get("ZOOM_S2S_CLIENT_ID")!.trim();
  const secret = Deno.env.get("ZOOM_S2S_CLIENT_SECRET")!.trim();
  const acc = Deno.env.get("ZOOM_ACCOUNT_ID")!.trim();
  const r = await fetch(`https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(acc)}`, {
    method: "POST", headers: { Authorization: `Basic ${btoa(`${id}:${secret}`)}` },
  });
  const d = await r.json();
  if (!r.ok) {
    const reason = String(d.reason || d.error || r.status);
    throw new Error(/disabled/i.test(reason) ? "تطبيق الزوم غير مفعّل — فعّله من Zoom Marketplace (Activate)" : `تعذر الاتصال بالزوم: ${reason}`);
  }
  return d.access_token as string;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const body = await req.json().catch(() => null);
    const section_id = body?.section_id;
    const action = ["end", "recordings"].includes(body?.action) ? body.action : "start";
    if (typeof section_id !== "string" || !/^[0-9a-f-]{36}$/i.test(section_id)) return json({ error: "section_id required" }, 400);

    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authHeader } } });
    const token = authHeader.replace(/^Bearer\s+/i, "");
    const { data: claims } = token ? await userClient.auth.getClaims(token) : { data: null };
    const uid = claims?.claims?.sub as string | undefined;
    if (!uid || claims?.claims?.role !== "authenticated") return json({ error: "Unauthorized" }, 401);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: sec } = await admin.from("course_sections").select("trainer_id, name").eq("id", section_id).maybeSingle();
    const { data: isAdmin } = await admin.rpc("has_role", { _user_id: uid, _role: "admin" });
    if (!sec || (sec.trainer_id !== uid && !isAdmin)) return json({ error: "غير مسموح" }, 403);

    if (action === "end") {
      await admin.from("course_sections").update({ is_live: false, meet_url: null, meet_passcode: null }).eq("id", section_id);
      // Also end it on Zoom so nobody stays inside
      try {
        const { data: open } = await admin.from("zoom_meetings").select("meeting_id").eq("section_id", section_id).is("ended_at", null);
        if (open?.length) {
          const zt = await zoomToken();
          await Promise.all(open.map((m) => fetch(`https://api.zoom.us/v2/meetings/${m.meeting_id}/status`, {
            method: "PUT", headers: { Authorization: `Bearer ${zt}`, "Content-Type": "application/json" },
            body: JSON.stringify({ action: "end" }),
          }).catch(() => null)));
        }
      } catch { /* section already marked ended */ }
      await admin.from("zoom_meetings").update({ ended_at: new Date().toISOString() }).eq("section_id", section_id).is("ended_at", null);
      return json({ ok: true });
    }

    if (action === "recordings") {
      const { data: rows } = await admin.from("zoom_meetings").select("id, meeting_id, meeting_uuid, topic, started_at, ended_at")
        .eq("section_id", section_id).order("started_at", { ascending: false }).limit(30);
      const zt = await zoomToken();
      const out = [];
      for (const m of rows || []) {
        const key = m.meeting_uuid ? encodeURIComponent(encodeURIComponent(m.meeting_uuid)) : m.meeting_id;
        const r = await fetch(`https://api.zoom.us/v2/meetings/${key}/recordings`, { headers: { Authorization: `Bearer ${zt}` } });
        const d = await r.json().catch(() => ({}));
        const files = r.ok ? (d.recording_files || []).filter((f: any) => f.file_type === "MP4").map((f: any) => ({
          play_url: f.play_url, download_url: f.download_url, size: f.file_size, type: f.recording_type,
        })) : [];
        out.push({ ...m, share_url: r.ok ? d.share_url : null, password: r.ok ? d.password : null, files, status: r.ok ? "ok" : (d.code === 3301 ? "none" : String(d.message || r.status)) });
      }
      return json({ meetings: out });
    }

    const zt = await zoomToken();
    // Rejoin: reuse the section's open meeting so students already inside stay with the trainer
    const { data: openRow } = await admin.from("zoom_meetings").select("id, meeting_id").eq("section_id", section_id).is("ended_at", null)
      .order("started_at", { ascending: false }).limit(1).maybeSingle();
    let meeting: any = null;
    if (openRow) {
      const gr = await fetch(`https://api.zoom.us/v2/meetings/${openRow.meeting_id}`, { headers: { Authorization: `Bearer ${zt}` } });
      const g = await gr.json().catch(() => ({}));
      if (gr.ok && g.status !== "finished") meeting = g;
    }
    if (meeting && openRow) {
      const zr0 = await fetch("https://api.zoom.us/v2/users/me/token?type=zak", { headers: { Authorization: `Bearer ${zt}` } });
      const zak0 = (await zr0.json()).token;
      if (!zak0) return json({ error: "تعذر الحصول على صلاحية المضيف من الزوم" }, 502);
      await admin.from("course_sections").update({ is_live: true }).eq("id", section_id);
      const sdkKey0 = Deno.env.get("ZOOM_SDK_CLIENT_ID")!.trim();
      const iat0 = Math.floor(Date.now() / 1000) - 30;
      const exp0 = iat0 + 2 * 3600;
      const mn0 = String(meeting.id);
      const sig0 = await signJwt({ appKey: sdkKey0, sdkKey: sdkKey0, mn: mn0, role: 1, iat: iat0, exp: exp0, tokenExp: exp0 }, Deno.env.get("ZOOM_SDK_CLIENT_SECRET")!.trim());
      const { data: prof0 } = await admin.from("profiles").select("full_name").eq("user_id", uid).maybeSingle();
      return json({ signature: sig0, sdkKey: sdkKey0, meetingNumber: mn0, password: meeting.password || "", zak: zak0, userName: prof0?.full_name || "المدرب", meetingRowId: openRow.id });
    }

    // One Zoom host can run only one meeting at a time. Free stale meetings; refuse if another section is live.
    try {
      const lr = await fetch("https://api.zoom.us/v2/users/me/meetings?type=live&page_size=30", { headers: { Authorization: `Bearer ${zt}` } });
      const live = lr.ok ? ((await lr.json()).meetings ?? []) : [];
      for (const lm of live) {
        const { data: other } = await admin.from("zoom_meetings").select("section_id").eq("meeting_id", String(lm.id)).is("ended_at", null)
          .neq("section_id", section_id).limit(1).maybeSingle();
        if (other) {
          const { data: os } = await admin.from("course_sections").select("name").eq("id", other.section_id).maybeSingle();
          return json({ error: `قاعة Zoom مشغولة الآن بمحاضرة أخرى${os?.name ? ` (${os.name})` : ""}. يمكن عقد محاضرة واحدة في الوقت نفسه؛ يُرجى الانتظار حتى انتهائها.` }, 409);
        }
        await fetch(`https://api.zoom.us/v2/meetings/${lm.id}/status`, {
          method: "PUT", headers: { Authorization: `Bearer ${zt}`, "Content-Type": "application/json" }, body: JSON.stringify({ action: "end" }),
        });
      }
    } catch { /* fall through to create */ }

    const mr = await fetch("https://api.zoom.us/v2/users/me/meetings", {
      method: "POST",
      headers: { Authorization: `Bearer ${zt}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: `محاضرة - ${sec.name}`.slice(0, 190), type: 1,
        settings: { join_before_host: false, waiting_room: false, mute_upon_entry: true, host_video: true, auto_recording: "cloud" },
      }),
    });
    meeting = await mr.json();
    if (!mr.ok) return json({ error: `تعذر إنشاء المحاضرة: ${meeting.message || mr.status}` }, 502);

    const zr = await fetch("https://api.zoom.us/v2/users/me/token?type=zak", { headers: { Authorization: `Bearer ${zt}` } });
    const zak = (await zr.json()).token;
    if (!zak) return json({ error: "تعذر الحصول على صلاحية المضيف من الزوم" }, 502);

    await admin.from("zoom_meetings").update({ ended_at: new Date().toISOString() }).eq("section_id", section_id).is("ended_at", null);
    const { data: row } = await admin.from("zoom_meetings").insert({
      section_id, trainer_id: uid, meeting_id: String(meeting.id), meeting_uuid: meeting.uuid || null, topic: meeting.topic,
    }).select("id").single();
    await admin.from("course_sections").update({ is_live: true, meet_url: meeting.join_url, meet_passcode: meeting.password || null }).eq("id", section_id);

    const sdkKey = Deno.env.get("ZOOM_SDK_CLIENT_ID")!.trim();
    const iat = Math.floor(Date.now() / 1000) - 30;
    const exp = iat + 2 * 3600;
    const mn = String(meeting.id);
    const signature = await signJwt({ appKey: sdkKey, sdkKey, mn, role: 1, iat, exp, tokenExp: exp }, Deno.env.get("ZOOM_SDK_CLIENT_SECRET")!.trim());
    const { data: prof } = await admin.from("profiles").select("full_name").eq("user_id", uid).maybeSingle();
    return json({ signature, sdkKey, meetingNumber: mn, password: meeting.password || "", zak, userName: prof?.full_name || "المدرب", meetingRowId: row?.id });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
