import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { AccessToken, TrackSource, RoomServiceClient } from "npm:livekit-server-sdk@2";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const body = await req.json().catch(() => null);
    const section_id: string | undefined = body?.section_id;
    if (!section_id || typeof section_id !== "string") {
      return new Response(JSON.stringify({ error: "section_id required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      // Guest join by link: section lecture only, must be live now, triple name required
      const guestName = typeof body?.guest_name === "string" ? body.guest_name.trim().replace(/\s+/g, " ") : "";
      const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const isTrainerRoom = section_id.startsWith("trainer-");
      const targetId = isTrainerRoom ? section_id.slice("trainer-".length) : section_id;
      if (!guestName || guestName.length > 80 || guestName.split(" ").length < 3 || !UUID.test(targetId)) {
        console.log("guest rejected", { hasName: !!guestName, parts: guestName.split(" ").length, uuid: UUID.test(targetId) });
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      let hostId: string | null = null;
      let secId: string | null = null;
      let roomName: string;
      if (isTrainerRoom) {
        roomName = `trainer-${targetId}`;
        // Trainer room is live only if it currently has participants in LiveKit
        const httpUrl = Deno.env.get("LIVEKIT_URL")!.replace(/^wss:/, "https:").replace(/^ws:/, "http:");
        const rsc = new RoomServiceClient(httpUrl, Deno.env.get("LIVEKIT_API_KEY")!, Deno.env.get("LIVEKIT_API_SECRET")!);
        let live = false;
        try { const ps = await rsc.listParticipants(roomName); live = ps.length > 0; } catch { live = false; }
        if (!live) {
          return new Response(JSON.stringify({ error: "Lecture not live" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        hostId = targetId;
      } else {
        const { data: sec } = await admin.from("course_sections").select("id, trainer_id, is_live").eq("id", section_id).maybeSingle();
        if (!sec || !sec.is_live) {
          return new Response(JSON.stringify({ error: "Lecture not live" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        hostId = sec.trainer_id; secId = section_id; roomName = `section-${section_id}`;
      }
      const guestId = crypto.randomUUID();
      try {
        await admin.from("live_attendance").insert({
          room_name: roomName, section_id: secId, host_trainer_id: hostId, user_id: guestId,
          full_name: `${guestName} (ضيف)`, role: "student",
        });
      } catch (e) { console.error("guest attendance failed", e); }
      const lkKey = Deno.env.get("LIVEKIT_API_KEY")!, lkSecret = Deno.env.get("LIVEKIT_API_SECRET")!, lkUrl = Deno.env.get("LIVEKIT_URL")!;
      const gt = new AccessToken(lkKey, lkSecret, {
        identity: `guest-${guestId}`, name: guestName, ttl: "4h",
        metadata: JSON.stringify({ role: "student", guest: true }),
      });
      gt.addGrant({ room: roomName, roomJoin: true, canPublish: true, canPublishSources: [TrackSource.MICROPHONE], canSubscribe: true, canPublishData: true });
      return new Response(JSON.stringify({ token: await gt.toJwt(), url: lkUrl, role: "student", room: roomName, personal: isTrainerRoom }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
    const roleList = (roles || []).map((r: { role: string }) => r.role);
    const isAdmin = roleList.includes("admin");
    const isTrainerRole = roleList.includes("trainer");

    // Personal / instant room: "personal" (own room) or "trainer-<uuid>" (join a trainer's room)
    const isPersonal = section_id === "personal" || section_id.startsWith("trainer-");
    let roomName = `section-${section_id}`;
    let isTrainer = false;

    if (isPersonal) {
      const ownerId = section_id === "personal" ? user.id : section_id.slice("trainer-".length);
      const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!UUID_RE.test(ownerId)) {
        return new Response(JSON.stringify({ error: "Invalid room" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (ownerId === user.id) {
        // Opening your own personal room requires the trainer (or admin) role
        if (!isTrainerRole && !isAdmin) {
          return new Response(JSON.stringify({ error: "Not a trainer" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
      } else if (!isAdmin) {
        // Joining someone else's personal room requires being one of that trainer's students
        const { data: allowed, error: checkErr } = await supabase.rpc("is_trainer_of_student", {
          _student_id: user.id,
          _trainer_id: ownerId,
        });
        if (checkErr || allowed !== true) {
          return new Response(JSON.stringify({ error: "Not allowed to join this room" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
      }
      roomName = `trainer-${ownerId}`;
      isTrainer = ownerId === user.id || isAdmin;
    } else {
      const { data: section } = await supabase
        .from("course_sections")
        .select("id, name, trainer_id, courses(title)")
        .eq("id", section_id)
        .single();
      if (!section) {
        return new Response(JSON.stringify({ error: "Section not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      isTrainer = section.trainer_id === user.id || isAdmin;

      if (!isTrainer) {
        const { data: membership } = await supabase
          .from("section_students").select("user_id").eq("section_id", section_id).eq("user_id", user.id).maybeSingle();
        if (!membership) {
          return new Response(JSON.stringify({ error: "Not enrolled in this section" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
      }
    }

    const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", user.id).maybeSingle();

    // Auto-record attendance (server-side, only after access was verified)
    try {
      let hostId: string | null = null;
      if (isPersonal) hostId = roomName.slice("trainer-".length);
      else {
        const { data: sec } = await supabase.from("course_sections").select("trainer_id").eq("id", section_id).maybeSingle();
        hostId = sec?.trainer_id ?? null;
      }
      const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const { data: recent } = await admin.from("live_attendance").select("id")
        .eq("room_name", roomName).eq("user_id", user.id).gte("joined_at", since).limit(1);
      if (!recent?.length) {
        await admin.from("live_attendance").insert({
          room_name: roomName,
          section_id: isPersonal ? null : section_id,
          host_trainer_id: hostId,
          user_id: user.id,
          full_name: profile?.full_name ?? null,
          role: isTrainer ? "trainer" : "student",
        });
      }
    } catch (e) { console.error("attendance log failed", e); }

    const lkKey = Deno.env.get("LIVEKIT_API_KEY");
    const lkSecret = Deno.env.get("LIVEKIT_API_SECRET");
    const lkUrl = Deno.env.get("LIVEKIT_URL");
    if (!lkKey || !lkSecret || !lkUrl) {
      console.error("livekit-token: missing config", { hasKey: !!lkKey, hasSecret: !!lkSecret, hasUrl: !!lkUrl });
      return new Response(JSON.stringify({ error: "خدمة البث غير مهيأة. تواصل مع الإدارة." }), { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const at = new AccessToken(lkKey, lkSecret, {
      identity: user.id,
      name: profile?.full_name || (isTrainer ? "Trainer" : "Student"),
      ttl: "4h",
      metadata: JSON.stringify({ role: isTrainer ? "trainer" : "student" }),
    });
    at.addGrant({
      room: roomName,
      roomJoin: true,
      // Students may publish their microphone only; trainers publish everything
      canPublish: true,
      canPublishSources: isTrainer ? undefined : [TrackSource.MICROPHONE],
      canSubscribe: true,
      canPublishData: true,
    });

    return new Response(
      JSON.stringify({ token: await at.toJwt(), url: lkUrl, role: isTrainer ? "trainer" : "student", room: roomName, personal: isPersonal }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    const err = e as Error;
    console.error("livekit-token failed:", err?.name, err?.message, err?.stack);
    return new Response(JSON.stringify({ error: "تعذر إنشاء رابط الدخول للبث", detail: err?.message ?? String(e) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
