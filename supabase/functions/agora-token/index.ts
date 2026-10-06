import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { RtcTokenBuilder, RtcRole } from "npm:agora-token@2";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const makeToken = (channel: string, account: string, publisher = true) => {
  const appId = (Deno.env.get("AGORA_APP_ID") ?? "").trim();
  const cert = (Deno.env.get("AGORA_APP_CERTIFICATE") ?? "").trim();
  const ttl = publisher ? 4 * 3600 : 3 * 3600;
  const role = publisher ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;
  return {
    appId,
    token: RtcTokenBuilder.buildTokenWithUserAccount(appId, cert, channel, account, role, ttl, ttl),
  };
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!Deno.env.get("AGORA_APP_ID") || !Deno.env.get("AGORA_APP_CERTIFICATE")) {
      return json({ error: "خدمة البث غير مهيأة. تواصل مع الإدارة." }, 503);
    }
    const body = await req.json().catch(() => null);
    const section_id: string | undefined = body?.section_id;
    if (!section_id || typeof section_id !== "string" || section_id.length > 60) return json({ error: "section_id required" }, 400);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace(/^Bearer\s+/i, "");
    const { data: claims } = token ? await supabase.auth.getClaims(token) : { data: null };
    const userId = (claims?.claims?.sub as string | undefined) ?? null;
    const isAnonKey = claims?.claims?.role !== "authenticated";

    if (!userId || isAnonKey) {
      // Guest join by link (lecture must be live, triple name required)
      const guestName = typeof body?.guest_name === "string" ? body.guest_name.trim().replace(/\s+/g, " ") : "";
      const isTrainerRoom = section_id.startsWith("trainer-");
      const targetId = isTrainerRoom ? section_id.slice(8) : section_id;
      if (!guestName || guestName.length > 80 || guestName.split(" ").length < 3 || !UUID.test(targetId)) {
        return json({ error: "Unauthorized" }, 401);
      }
      let hostId: string, secId: string | null = null, roomName: string;
      if (isTrainerRoom) {
        roomName = `trainer-${targetId}`;
        const { data: lr } = await admin.from("live_rooms").select("is_live").eq("room_name", roomName).maybeSingle();
        if (!lr?.is_live) return json({ error: "Lecture not live" }, 403);
        hostId = targetId;
      } else {
        const { data: sec } = await admin.from("course_sections").select("trainer_id, is_live").eq("id", section_id).maybeSingle();
        if (!sec?.is_live) return json({ error: "Lecture not live" }, 403);
        hostId = sec.trainer_id; secId = section_id; roomName = `section-${section_id}`;
      }
      // Reconnecting guests keep their identity (no duplicate attendance, no new seat)
      const prevGuest = typeof body?.guest_uid === "string" ? body.guest_uid : "";
      const reuse = prevGuest.startsWith("guest-") && UUID.test(prevGuest.slice(6));
      const guestId = reuse ? prevGuest.slice(6) : crypto.randomUUID();
      if (!reuse) {
        await admin.from("live_attendance").insert({
          room_name: roomName, section_id: secId, host_trainer_id: hostId, user_id: guestId,
          full_name: `${guestName} (ضيف)`, role: "student",
        }).then(() => {}, () => {});
      }
      const account = `guest-${guestId}`;
      return json({ ...makeToken(roomName, account), uid: account, name: guestName, role: "student", room: roomName, personal: isTrainerRoom });
    }

    const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", userId);
    const roleList = (roles || []).map((r: { role: string }) => r.role);
    const isAdmin = roleList.includes("admin");
    const isTrainerRole = roleList.includes("trainer");

    const isPersonal = section_id === "personal" || section_id.startsWith("trainer-");
    let roomName = `section-${section_id}`;
    let isTrainer = false;
    let hostId: string | null = null;

    if (isPersonal) {
      const ownerId = section_id === "personal" ? userId : section_id.slice(8);
      if (!UUID.test(ownerId)) return json({ error: "Invalid room" }, 400);
      if (ownerId === userId) {
        if (!isTrainerRole && !isAdmin) return json({ error: "Not a trainer" }, 403);
      } else if (!isAdmin) {
        const { data: allowed } = await admin.rpc("is_trainer_of_student", { _student_id: userId, _trainer_id: ownerId });
        if (allowed !== true) return json({ error: "Not allowed to join this room" }, 403);
      }
      roomName = `trainer-${ownerId}`;
      isTrainer = ownerId === userId || isAdmin;
      hostId = ownerId;
      if (ownerId === userId) {
        await admin.from("live_rooms").upsert({ room_name: roomName, host_id: ownerId, is_live: true, updated_at: new Date().toISOString() });
      }
    } else {
      if (!UUID.test(section_id)) return json({ error: "Invalid room" }, 400);
      const { data: section } = await admin.from("course_sections").select("id, trainer_id").eq("id", section_id).maybeSingle();
      if (!section) return json({ error: "Section not found" }, 404);
      isTrainer = section.trainer_id === userId || isAdmin;
      hostId = section.trainer_id;
      if (!isTrainer) {
        const { data: m } = await admin.from("section_students").select("user_id").eq("section_id", section_id).eq("user_id", userId).maybeSingle();
        if (!m) return json({ error: "Not enrolled in this section" }, 403);
      }
    }

    const { data: profile } = await admin.from("profiles").select("full_name").eq("user_id", userId).maybeSingle();
    const name = profile?.full_name || (isTrainer ? "المدرب" : "طالب");

    try {
      const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const { data: recent } = await admin.from("live_attendance").select("id")
        .eq("room_name", roomName).eq("user_id", userId).gte("joined_at", since).limit(1);
      if (!recent?.length) {
        await admin.from("live_attendance").insert({
          room_name: roomName, section_id: isPersonal ? null : section_id, host_trainer_id: hostId,
          user_id: userId, full_name: profile?.full_name ?? null, role: isTrainer ? "trainer" : "student",
        });
      }
    } catch (e) { console.error("attendance log failed", e); }

    return json({ ...makeToken(roomName, userId), uid: userId, name, role: isTrainer ? "trainer" : "student", room: roomName, personal: isPersonal });
  } catch (e) {
    console.error("agora-token failed", e);
    return json({ error: "تعذر إنشاء رابط الدخول للبث" }, 500);
  }
});
