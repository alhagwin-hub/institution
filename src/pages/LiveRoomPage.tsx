import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AgoraRTC, {
  type IAgoraRTCClient, type IAgoraRTCRemoteUser, type IMicrophoneAudioTrack,
  type ILocalVideoTrack, type ILocalAudioTrack,
} from "agora-rtc-sdk-ng";
import type { RealtimeChannel } from "@supabase/supabase-js";
import {
  Loader2, Mic, MicOff, MonitorUp, PhoneOff, Users, Send, Radio, MessageSquare, X,
  Circle, Square, Upload, VolumeX, Link2, Maximize,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";
import Seo from "@/components/Seo";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

AgoraRTC.setLogLevel(3);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const MIC_CFG = { encoderConfig: "speech_standard" as const, AEC: true, ANS: true, AGC: true };

type ChatMsg = { id: number; from: string; text: string; mine: boolean; ts: number };
type Person = { id: string; name: string; me: boolean; mic: boolean; role: string };

const LiveRoomPage = () => {
  const { sectionId } = useParams<{ sectionId: string }>();
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const en = lang === "en";
  const t = (ar: string, e: string) => (en ? e : ar);

  const clientRef = useRef<IAgoraRTCClient | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const micRef = useRef<IMicrophoneAudioTrack | null>(null);
  const screenRef = useRef<{ video: ILocalVideoTrack; audio: ILocalAudioTrack | null } | null>(null);
  const meRef = useRef<{ uid: string; name: string; role: string }>({ uid: "", name: "", role: "student" });

  const [guestName, setGuestName] = useState("");
  const [needName, setNeedName] = useState(false);
  const [tapped, setTapped] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [role, setRole] = useState<"trainer" | "student" | null>(null);
  const [connected, setConnected] = useState(false);
  const [hasConnected, setHasConnected] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [remoteUsers, setRemoteUsers] = useState<IAgoraRTCRemoteUser[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [micsLocked, setMicsLocked] = useState(false);
  const micsLockedRef = useRef(false);
  const chatOpenRef = useRef(false);
  const msgId = useRef(0);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [recording, setRecording] = useState(false);
  const [confirmRec, setConfirmRec] = useState(false);
  const [savingRec, setSavingRec] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recStartRef = useRef(0);
  const leavingRef = useRef(false);
  const [shareMenu, setShareMenu] = useState(false);

  useEffect(() => { chatOpenRef.current = chatOpen; if (chatOpen) setUnread(0); }, [chatOpen]);

  // Restart every incoming voice without leaving the lecture.
  // resubscribe=true also re-fetches the audio streams (manual "fix sound").
  async function fixAudio(resubscribe: boolean) {
    const client = clientRef.current;
    if (!client) return;
    for (const u of client.remoteUsers) {
      try {
        if (resubscribe && u.hasAudio) {
          try { u.audioTrack?.stop(); } catch { /* */ }
          await client.unsubscribe(u, "audio").catch(() => {});
          await client.subscribe(u, "audio");
        }
        u.audioTrack?.play();
      } catch { /* */ }
    }
  }

  // Recreate my microphone if the device/OS killed it (phone call, app switch, unplugged headset)
  const healMicRef = useRef<() => Promise<void>>(async () => {});
  healMicRef.current = async () => {
    const client = clientRef.current; const old = micRef.current;
    if (!client || !old) return;
    const dead = old.getMediaStreamTrack().readyState === "ended";
    if (!dead && client.connectionState === "CONNECTED") return;
    const wasOn = old.enabled;
    try {
      const mic = await AgoraRTC.createMicrophoneAudioTrack(MIC_CFG);
      mic.on("track-ended", () => { void healMicRef.current(); });
      await client.unpublish(old).catch(() => {});
      old.close();
      micRef.current = mic;
      if (!wasOn) await mic.setEnabled(false);
      if (client.connectionState === "CONNECTED") await client.publish(mic);
    } catch { /* permission lost — user can tap the mic button again */ }
  };

  const rejoinRef = useRef<() => void>(() => {});
  const [connFailed, setConnFailed] = useState(false);

  // Phones (especially iPhone) pause sound/mic when the screen locks or the app is switched
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState !== "visible") return;
      void fixAudio(false);
      const m = micRef.current;
      if (m && m.getMediaStreamTrack().readyState === "ended") void healMicRef.current();
      if (clientRef.current?.connectionState === "DISCONNECTED") rejoinRef.current();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("online", onVis);
    // Periodic health check for the trainer's microphone
    const i = setInterval(() => {
      const m = micRef.current;
      if (m && m.getMediaStreamTrack().readyState === "ended") void healMicRef.current();
    }, 5000);
    return () => { document.removeEventListener("visibilitychange", onVis); window.removeEventListener("online", onVis); clearInterval(i); };
  }, []);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  const syncUsers = useCallback(() => {
    const c = clientRef.current;
    if (c) setRemoteUsers([...c.remoteUsers]);
  }, []);

  const trackPresence = useCallback((mic: boolean) => {
    const ch = channelRef.current; const me = meRef.current;
    ch?.track({ uid: me.uid, name: me.name, role: me.role, mic }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!tapped) return;
    let cancelled = false;
    leavingRef.current = false;

    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session && !guestName) { setNeedName(true); return; }
      const body = session ? { section_id: sectionId } : { section_id: sectionId, guest_name: guestName };
      const { data, error } = await supabase.functions.invoke("agora-token", { body });
      if (error || !data?.token) {
        toast.error(session ? t("لا تملك صلاحية الدخول لهذه المحاضرة", "You don't have access to this lecture") : t("لم تبدأ المحاضرة بعد، أو أن الرابط غير صحيح", "The lecture hasn't started yet or the link is invalid"));
        if (session) navigate(-1); else { setGuestName(""); setNeedName(true); }
        return;
      }
      if (cancelled) return;
      meRef.current = { uid: data.uid, name: data.name, role: data.role };
      setRole(data.role);

      // Chat, attendees list and trainer controls over a realtime channel
      const ch = supabase.channel(`live:${data.room}`, { config: { presence: { key: data.uid }, broadcast: { self: false } } });
      channelRef.current = ch;
      ch.on("presence", { event: "sync" }, () => {
        const st = ch.presenceState<{ uid: string; name: string; role: string; mic: boolean }>();
        const list: Person[] = Object.entries(st).map(([key, arr]) => {
          const m = arr[arr.length - 1];
          return { id: key, name: m.name, role: m.role, mic: !!m.mic, me: key === data.uid };
        });
        list.sort((a, b) => Number(b.me) - Number(a.me) || Number(b.role === "trainer") - Number(a.role === "trainer"));
        setPeople(list);
      })
        .on("presence", { event: "join" }, ({ key }) => {
          if (meRef.current.role === "trainer" && micsLockedRef.current && key !== data.uid) {
            ch.send({ type: "broadcast", event: "ctl", payload: { type: "mute-all", to: key } });
          }
        })
        .on("broadcast", { event: "chat" }, ({ payload }) => {
          setMsgs((m) => [...m, { id: ++msgId.current, from: payload.from, text: payload.text, mine: false, ts: payload.ts || Date.now() }]);
          if (!chatOpenRef.current) setUnread((n) => n + 1);
        })
        .on("broadcast", { event: "ctl" }, ({ payload }) => {
          if (payload.to && payload.to !== meRef.current.uid) return;
          if (meRef.current.role === "trainer") return;
          if (payload.type === "mute-all") {
            micsLockedRef.current = true; setMicsLocked(true);
            if (micRef.current) { void micRef.current.setEnabled(false); setMicOn(false); trackPresence(false); }
            toast.info(t("قام المدرب بكتم المايكروفونات", "The trainer muted all microphones"));
          } else if (payload.type === "unlock-mics") {
            micsLockedRef.current = false; setMicsLocked(false);
            toast.info(t("سمح المدرب بفتح المايك", "The trainer allowed microphones"));
          }
        })
        .subscribe((status) => { if (status === "SUBSCRIBED") trackPresence(false); });

      // Media over Agora
      const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
      clientRef.current = client;
      let tok = data;
      AgoraRTC.onAutoplayFailed = () => setAudioBlocked(true);
      client.on("user-published", async (user, mediaType) => {
        // Retry a few times — a failed subscribe used to leave the student silent
        for (let i = 0; i < 4; i++) {
          try {
            await client.subscribe(user, mediaType);
            if (mediaType === "audio") user.audioTrack?.play();
            if (mediaType === "video") {
              client.setRemoteVideoStreamType(user.uid, 0).catch(() => {});
              // On a weak connection drop the screen video first so the voice keeps flowing
              client.setStreamFallbackOption(user.uid, 2).catch(() => {});
            }
            break;
          } catch { await sleep(1000 * (i + 1)); }
        }
        syncUsers();
      });
      client.on("user-unpublished", syncUsers);
      client.on("user-joined", syncUsers);
      client.on("user-left", syncUsers);

      // Fresh token (same identity for guests so they aren't counted twice)
      const fetchToken = async () => {
        const b = tok.uid?.startsWith("guest-") ? { ...body, guest_uid: tok.uid } : body;
        for (let i = 0; i < 3; i++) {
          const { data: d } = await supabase.functions.invoke("agora-token", { body: b });
          if (d?.token) return d;
          await sleep(1500 * (i + 1));
        }
        return null;
      };

      // Re-send my mic / screen after a rejoin
      const republish = async () => {
        if (micRef.current && micRef.current.getMediaStreamTrack().readyState === "ended") await healMicRef.current();
        const tracks = [micRef.current, screenRef.current?.video, screenRef.current?.audio].filter(Boolean) as (ILocalAudioTrack | ILocalVideoTrack)[];
        if (tracks.length) await client.publish(tracks).catch(() => {});
        if (meRef.current.role === "trainer") client.enableDualStream().catch(() => {});
      };

      // Full rejoin when the media service gives up reconnecting by itself
      let rejoining = false;
      let rejoinCount = 0; let rejoinWindow = Date.now();
      const rejoin = async () => {
        if (rejoining || cancelled || leavingRef.current) return;
        if (Date.now() - rejoinWindow > 120000) { rejoinWindow = Date.now(); rejoinCount = 0; }
        if (++rejoinCount > 6) { setConnFailed(true); return; }
        rejoining = true; setConnFailed(false); setConnected(false);
        let ok = false;
        for (let i = 0; i < 5 && !cancelled && !leavingRef.current; i++) {
          if (!navigator.onLine) { await sleep(2000); i--; continue; }
          const fresh = await fetchToken();
          if (fresh) {
            tok = fresh;
            try {
              await client.leave().catch(() => {});
              await client.join(tok.appId, tok.room, tok.token, tok.uid);
              await republish();
              ok = true; break;
            } catch { /* retry */ }
          }
          await sleep(2000 * (i + 1));
        }
        rejoining = false;
        if (ok) { setConnected(true); void fixAudio(false); trackPresence(!!micRef.current?.enabled); }
        else if (!cancelled) setConnFailed(true);
      };
      rejoinRef.current = () => { rejoinCount = 0; void rejoin(); };

      client.on("connection-state-change", (cur, prev, reason) => {
        setConnected(cur === "CONNECTED");
        if (cur === "CONNECTED") { setHasConnected(true); setConnFailed(false); }
        // After an automatic reconnect, restart all incoming sound
        if (cur === "CONNECTED" && prev === "RECONNECTING") void fixAudio(false);
        if (cur === "DISCONNECTED" && reason !== "LEAVE" && !leavingRef.current && !rejoining) {
          if (reason === "UID_BANNED") {
            toast.error(t("تم فتح المحاضرة بنفس الحساب من نافذة أو جهاز آخر", "This account joined from another window or device"));
            setConnFailed(true);
            return;
          }
          void rejoin();
        }
      });
      // Headphones/speaker changed → replay sound on the new device
      AgoraRTC.onPlaybackDeviceChanged = () => { void fixAudio(false); };
      // Microphone unplugged/changed → move to the new one
      AgoraRTC.onMicrophoneChanged = () => { void healMicRef.current(); };
      client.on("token-privilege-will-expire", async () => {
        const fresh = await fetchToken();
        if (fresh?.token) { tok = fresh; await client.renewToken(fresh.token).catch(() => {}); }
      });
      client.on("token-privilege-did-expire", () => { void rejoin(); });

      // Join with retries instead of failing on the first hiccup
      let joined = false;
      for (let i = 0; i < 4 && !cancelled; i++) {
        try { await client.join(tok.appId, tok.room, tok.token, tok.uid); joined = true; break; }
        catch {
          await sleep(1500 * (i + 1));
          const fresh = await fetchToken(); if (fresh) tok = fresh;
        }
      }
      if (cancelled) { void client.leave(); return; }
      if (!joined) {
        toast.error(t("تعذر الاتصال بالمحاضرة — تأكد من الإنترنت ثم اضغط «إعادة الاتصال»", "Could not connect — check your internet and tap Reconnect"));
        setHasConnected(true); setConnFailed(true);
        return;
      }
      setHasConnected(true); setConnected(true);

      if (data.role === "trainer") {
        if (!data.personal) await supabase.from("course_sections").update({ is_live: true }).eq("id", sectionId!);
        client.enableDualStream().catch(() => {});
        try {
          const mic = await AgoraRTC.createMicrophoneAudioTrack(MIC_CFG);
          micRef.current = mic;
          mic.on("track-ended", () => { void healMicRef.current(); });
          await client.publish(mic);
          setMicOn(true); trackPresence(true);
        } catch { toast.error(t("تم رفض إذن المايك", "Microphone permission denied")); }
      }
    })();

    return () => {
      cancelled = true;
      leavingRef.current = true;
      micRef.current?.close(); micRef.current = null;
      screenRef.current?.video.close(); screenRef.current?.audio?.close(); screenRef.current = null;
      void clientRef.current?.leave(); clientRef.current = null;
      if (channelRef.current) { void supabase.removeChannel(channelRef.current); channelRef.current = null; }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionId, guestName, tapped]);

  const isRealSection = !!sectionId && sectionId !== "personal" && !sectionId.startsWith("trainer-");

  const uploadRecording = async (blob: Blob, seconds: number) => {
    setSavingRec(true);
    toast.loading(t("جارٍ حفظ التسجيل...", "Saving the recording..."), { id: "rec-save" });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("no user");
      const path = `${user.id}/${Date.now()}.webm`;
      const { error: upErr } = await supabase.storage.from("lecture-recordings").upload(path, blob, { contentType: "video/webm", upsert: false });
      if (upErr) throw upErr;
      const { error: insErr } = await supabase.from("lecture_recordings").insert({
        section_id: isRealSection ? sectionId! : null,
        trainer_id: user.id,
        room_name: isRealSection ? `section-${sectionId}` : `trainer-${user.id}`,
        title: new Date().toLocaleString(en ? "en-GB" : "ar-SA"),
        storage_path: path,
        duration_seconds: seconds,
      });
      if (insErr) throw insErr;
      toast.success(t("تم حفظ تسجيل المحاضرة", "Recording saved"), { id: "rec-save" });
    } catch {
      toast.error(t("تعذر حفظ التسجيل", "Could not save the recording"), { id: "rec-save" });
    } finally { setSavingRec(false); }
  };

  const msgsRef = useRef<ChatMsg[]>([]);
  useEffect(() => { msgsRef.current = msgs; }, [msgs]);
  const recCleanupRef = useRef<(() => void) | null>(null);

  const startRecording = () => {
    const client = clientRef.current; if (!client) return;
    if (typeof MediaRecorder === "undefined") { toast.error(t("المتصفح لا يدعم التسجيل، جرّب Chrome", "Try Chrome")); return; }
    const W = 1280, H = 720;
    const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d")!;
    const vid = document.createElement("video"); vid.muted = true; vid.playsInline = true; vid.autoplay = true;
    let currentVideo: MediaStreamTrack | null = null;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const actx = new AC(); void actx.resume();
    const dest = actx.createMediaStreamDestination();
    const sources = new Map<string, MediaStreamAudioSourceNode>();

    const findScreen = (): MediaStreamTrack | null => {
      if (screenRef.current) return screenRef.current.video.getMediaStreamTrack();
      for (const u of client.remoteUsers) if (u.videoTrack) return u.videoTrack.getMediaStreamTrack();
      return null;
    };
    const syncAudio = () => {
      const live = new Map<string, MediaStreamTrack>();
      const add = (tr?: MediaStreamTrack) => { if (tr && tr.readyState === "live") live.set(tr.id, tr); };
      add(micRef.current?.getMediaStreamTrack());
      add(screenRef.current?.audio?.getMediaStreamTrack());
      client.remoteUsers.forEach((u) => add(u.audioTrack?.getMediaStreamTrack()));
      live.forEach((tr, id) => {
        if (sources.has(id)) return;
        try { const s = actx.createMediaStreamSource(new MediaStream([tr])); s.connect(dest); sources.set(id, s); } catch { /* */ }
      });
      sources.forEach((s, id) => { if (!live.has(id)) { s.disconnect(); sources.delete(id); } });
    };
    const draw = () => {
      const tr = findScreen();
      if (tr !== currentVideo) { currentVideo = tr; vid.srcObject = tr ? new MediaStream([tr]) : null; if (tr) void vid.play().catch(() => {}); }
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, W, H);
      if (tr && vid.videoWidth > 0) {
        const r = Math.min(W / vid.videoWidth, H / vid.videoHeight);
        const w = vid.videoWidth * r, h = vid.videoHeight * r;
        ctx.drawImage(vid, (W - w) / 2, (H - h) / 2, w, h);
      } else {
        ctx.fillStyle = "#cbd5e1"; ctx.font = "bold 32px sans-serif"; ctx.textAlign = "center";
        ctx.fillText(t("المحاضرة المباشرة — صوت", "Live lecture — audio"), W / 2, H / 2);
      }
      const now = Date.now();
      const recent = msgsRef.current.filter((m) => now - m.ts < 20000).slice(-4);
      if (recent.length) {
        ctx.font = "20px sans-serif"; ctx.textAlign = "right"; ctx.direction = "rtl";
        const boxH = recent.length * 32 + 16;
        ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(W - 620, H - boxH - 16, 604, boxH);
        recent.forEach((m, i) => { ctx.fillStyle = "#fde68a"; ctx.fillText(`${m.from}: ${m.text}`.slice(0, 70), W - 32, H - boxH + 14 + i * 32); });
        ctx.direction = "inherit";
      }
    };
    syncAudio(); draw();
    const timer = window.setInterval(draw, 1000 / 15);
    const audioTimer = window.setInterval(syncAudio, 2000);
    const out = new MediaStream([...canvas.captureStream(15).getVideoTracks(), ...dest.stream.getAudioTracks()]);
    const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"].find((m) => MediaRecorder.isTypeSupported(m));
    let rec: MediaRecorder;
    try { rec = new MediaRecorder(out, mime ? { mimeType: mime, videoBitsPerSecond: 2_500_000 } : undefined); }
    catch { toast.error(t("المتصفح لا يدعم التسجيل، جرّب Chrome", "Try Chrome")); return; }
    recCleanupRef.current = () => {
      clearInterval(timer); clearInterval(audioTimer);
      sources.forEach((s) => s.disconnect()); out.getTracks().forEach((x) => x.stop());
      vid.srcObject = null; void actx.close();
    };
    chunksRef.current = [];
    rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
    rec.onstop = () => {
      const seconds = Math.round((Date.now() - recStartRef.current) / 1000);
      const blob = new Blob(chunksRef.current, { type: rec.mimeType || "video/webm" });
      chunksRef.current = [];
      recCleanupRef.current?.(); recCleanupRef.current = null;
      if (blob.size > 0) void uploadRecording(blob, seconds);
    };
    rec.start(1000);
    recorderRef.current = rec; recStartRef.current = Date.now();
    setRecSeconds(0); setRecording(true);
    toast.success(t("بدأ تسجيل المحاضرة", "Recording started"));
  };

  const stopRecording = () => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
    recorderRef.current = null; setRecording(false);
  };

  useEffect(() => {
    if (!recording) return;
    const i = setInterval(() => setRecSeconds(Math.round((Date.now() - recStartRef.current) / 1000)), 1000);
    return () => clearInterval(i);
  }, [recording]);

  const endLive = async () => {
    if (recording) stopRecording();
    if (role === "trainer") {
      if (isRealSection) await supabase.from("course_sections").update({ is_live: false }).eq("id", sectionId!);
      else if (meRef.current.uid) await supabase.from("live_rooms").update({ is_live: false }).eq("room_name", `trainer-${meRef.current.uid}`);
    }
    leavingRef.current = true;
    navigate(role === "trainer" ? "/trainer" : "/student/dashboard");
  };

  const toggleMic = async () => {
    const client = clientRef.current; if (!client) return;
    const next = !micOn;
    if (next && role !== "trainer" && micsLockedRef.current) { toast.info(t("المايك مقفل من المدرب حاليًا", "Microphones are locked by the trainer")); return; }
    try {
      if (!micRef.current) {
        const mic = await AgoraRTC.createMicrophoneAudioTrack(MIC_CFG);
        mic.on("track-ended", () => { void healMicRef.current(); });
        micRef.current = mic;
        await client.publish(mic);
      } else {
        await micRef.current.setEnabled(next);
      }
      setMicOn(next); trackPresence(next);
    } catch { toast.error(t("تم رفض إذن المايكروفون", "Microphone permission denied")); }
  };

  const muteEveryone = async () => {
    const ch = channelRef.current; if (!ch) return;
    const unlock = micsLockedRef.current;
    await ch.send({ type: "broadcast", event: "ctl", payload: { type: unlock ? "unlock-mics" : "mute-all" } });
    micsLockedRef.current = !unlock; setMicsLocked(!unlock);
    toast.success(unlock ? t("تم السماح للطلاب بفتح المايك", "Students can now unmute") : t("تم كتم مايك جميع الطلاب", "All students have been muted"));
  };

  const stopShare = async () => {
    const s = screenRef.current; const client = clientRef.current;
    if (s && client) {
      try { await client.unpublish(s.audio ? [s.video, s.audio] : [s.video]); } catch { /* */ }
      s.video.close(); s.audio?.close();
    }
    screenRef.current = null; setSharing(false);
  };

  const startShare = async (surface: "monitor" | "window") => {
    const client = clientRef.current; if (!client) return;
    setShareMenu(false);
    try {
      const res = await AgoraRTC.createScreenVideoTrack({
        encoderConfig: { width: 1920, height: 1080, frameRate: 10, bitrateMax: 2000 },
        optimizationMode: "detail",
        screenSourceType: surface === "monitor" ? "screen" : "window",
      }, "auto");
      const [video, audio] = Array.isArray(res) ? res : [res, null];
      screenRef.current = { video, audio };
      video.on("track-ended", () => { void stopShare(); });
      await client.publish(audio ? [video, audio] : [video]);
      setSharing(true);
    } catch { setSharing(false); }
  };

  const sendChat = async () => {
    const ch = channelRef.current; const text = draft.trim();
    if (!ch || !text) return;
    const ts = Date.now();
    const res = await ch.send({ type: "broadcast", event: "chat", payload: { from: meRef.current.name, text, ts } });
    if (res !== "ok") { toast.error(t("لم تُرسل الرسالة — الاتصال غير مستقر، حاول مرة أخرى", "Message not sent, try again")); return; }
    setMsgs((m) => [...m, { id: ++msgId.current, from: meRef.current.name || t("أنا", "Me"), text, mine: true, ts }]);
    setDraft("");
  };

  const enableAudio = () => { void fixAudio(false); setAudioBlocked(false); };

  // A real tap before connecting lets phones/browsers play sound immediately
  // (otherwise autoplay rules keep students silent until they rejoin).
  const unlockAndJoin = () => {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ac = new AC();
      const src = ac.createBufferSource();
      src.buffer = ac.createBuffer(1, 1, 22050);
      src.connect(ac.destination); src.start(0);
      void ac.resume().finally(() => setTimeout(() => void ac.close(), 500));
    } catch { /* */ }
    setTapped(true);
  };

  const screenUsers = remoteUsers.filter((u) => u.hasVideo && u.videoTrack);
  const trainerPresent = people.some((p) => p.role === "trainer" && !p.me);

  if (!tapped) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4" dir={en ? "ltr" : "rtl"}>
        <div className="w-full max-w-sm space-y-5 rounded-2xl border border-white/10 p-6 text-center">
          <div className="text-5xl">🎧</div>
          <h1 className="text-xl font-bold">{t("المحاضرة المباشرة", "Live lecture")}</h1>
          <p className="text-sm text-white/70">{t("اضغط على الزر للدخول وتشغيل الصوت.", "Tap the button to join and turn on sound.")}</p>
          <button onClick={unlockAndJoin} className="w-full rounded-lg bg-primary py-3 font-bold text-lg">{t("دخول المحاضرة", "Join lecture")}</button>
        </div>
      </div>
    );
  }

  if (needName && !guestName) {
    const nameOk = nameDraft.trim().split(/\s+/).filter(Boolean).length >= 3 && nameDraft.trim().length <= 80;
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4" dir={en ? "ltr" : "rtl"}>
        <form className="w-full max-w-sm space-y-4 rounded-2xl border border-white/10 p-6"
          onSubmit={(e) => { e.preventDefault(); if (nameOk) { setNeedName(false); setGuestName(nameDraft.trim().replace(/\s+/g, " ")); } }}>
          <h1 className="text-xl font-bold">{t("اكتب الاسم الثلاثي", "Enter your full name")}</h1>
          <p className="text-sm text-white/70">{t("يرجى إدخال الاسم الثلاثي للدخول إلى المحاضرة.", "Please enter your full three-part name to join the lecture.")}</p>
          <input autoFocus value={nameDraft} maxLength={80} onChange={(e) => setNameDraft(e.target.value)}
            placeholder={t("الاسم الثلاثي", "Full name")} className="w-full rounded-lg bg-white/10 px-3 py-2 outline-none" />
          <button type="submit" disabled={!nameOk} className="w-full rounded-lg bg-primary py-2 font-bold disabled:opacity-50">{t("دخول المحاضرة", "Join")}</button>
        </form>
      </div>
    );
  }

  const PeopleList = ({ small }: { small?: boolean }) => (
    <ul className="space-y-1">
      {people.map((p) => (
        <li key={p.id} className={`${small ? "text-[11px] leading-tight items-start" : "text-xs items-center"} flex gap-1.5`}>
          <span className={`${small ? "mt-1" : ""} w-1.5 h-1.5 shrink-0 rounded-full bg-emerald-400`} />
          <span className="break-words">{p.name}{p.me ? t(" (أنت)", " (you)") : ""}
            {p.mic ? <Mic className="inline w-3 h-3 ms-1 text-emerald-400" /> : <MicOff className="inline w-3 h-3 ms-1 text-white/30" />}
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="h-[100dvh] overflow-hidden bg-black text-white flex flex-col" dir={en ? "ltr" : "rtl"}>
      <Seo title="المحاضرة المباشرة | معهد بناء المستقبل المشرق" description="محاضرة بث مباشر." path={`/live/${sectionId}`} />
      <header className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          {connected && (
            <span className="inline-flex items-center gap-1.5 bg-red-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
              <Radio className="w-3.5 h-3.5 animate-pulse" /> {t("مباشر", "LIVE")}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 text-xs text-white/70"><Users className="w-4 h-4" /> {Math.max(people.length, 1)} {t("المشاركون", "Participants")}</span>
          {recording && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-red-400">
              <Circle className="w-2.5 h-2.5 fill-red-500 text-red-500 animate-pulse" /> {t("جارٍ التسجيل", "Recording")}{" "}
              {String(Math.floor(recSeconds / 60)).padStart(2, "0")}:{String(recSeconds % 60).padStart(2, "0")}
            </span>
          )}
        </div>
        <button onClick={() => setChatOpen(!chatOpen)} className="relative p-2 rounded-xl bg-white/10 hover:bg-white/20 lg:hidden">
          <MessageSquare className="w-5 h-5" />
          {unread > 0 && <span className="absolute -top-1 -end-1 min-w-5 h-5 px-1 rounded-full bg-red-600 text-[10px] font-bold flex items-center justify-center">{unread}</span>}
        </button>
      </header>

      {hasConnected && !connected && (connFailed ? (
        <button onClick={() => rejoinRef.current()} className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 text-sm font-bold py-2.5 px-4">
          {t("⚠️ انقطع الاتصال — اضغط هنا لإعادة الاتصال (بدون الخروج من الصفحة)", "⚠️ Disconnected — tap to reconnect")}
        </button>
      ) : (
        <div className="flex items-center justify-center gap-2 bg-amber-500/90 text-black text-sm font-semibold py-2 px-4">
          <Loader2 className="w-4 h-4 animate-spin" /> {t("ضعف في الإنترنت — جارٍ إعادة الاتصال تلقائيًا، لا تخرج من الصفحة...", "Reconnecting, please stay on this page...")}
        </div>
      ))}
      {audioBlocked ? (
        <button onClick={enableAudio} className="w-full bg-sky-600 hover:bg-sky-500 text-sm font-bold py-2.5">
          {t("🔊 اضغط هنا لسماع أصوات المشاركين", "🔊 Tap here to hear participants")}
        </button>
      ) : hasConnected && (
        <button onClick={() => void fixAudio(true)} className="w-full bg-white/5 hover:bg-white/10 text-white/80 text-xs font-semibold py-1.5">
          {t("🔊 الصوت لا يصل؟ اضغط هنا لإصلاحه بدون الخروج من المحاضرة", "🔊 No sound? Tap to fix without leaving")}
        </button>
      )}

      <div className="flex-1 flex min-h-0">
        <main className="flex-1 flex flex-col items-center justify-center p-4 gap-4 min-h-0 overflow-y-auto">
          {role === null ? (
            <div className="flex flex-col items-center gap-3 text-white/70">
              <Loader2 className="w-8 h-8 animate-spin" />
              <p className="text-sm">{t("جارٍ الاتصال بالمحاضرة...", "Connecting to the lecture...")}</p>
            </div>
          ) : role === "trainer" ? (
            <div className="w-full max-w-4xl">
              <p className="text-center text-xs text-white/60 mb-2">{t("أنت تبث الآن لطلاب شعبتك", "You are now broadcasting")}</p>
              <div className="w-full h-64 rounded-2xl bg-white/5 flex flex-col items-center justify-center gap-2 text-white/50">
                <MonitorUp className="w-10 h-10" />
                <p className="text-sm">{sharing ? t("شاشتك تظهر الآن للجميع", "Your screen is visible to everyone") : t("شارك شاشتك عشان تظهر للجميع", "Share your screen to show it to everyone")}</p>
              </div>
            </div>
          ) : (
            <div className="w-full flex gap-3 items-start" dir="rtl">
              <div className="flex-1 min-w-0 flex flex-col items-center justify-center gap-3">
                {screenUsers.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 text-white/60 py-10">
                    <Radio className="w-10 h-10 animate-pulse" />
                    <p className="text-sm text-center">{trainerPresent
                      ? t("أنت متصل بالمحاضرة، ويمكنك سماع المدرب. ستظهر الشاشة عند مشاركتها من قبل المدرب.", "Connected — the screen will appear when the trainer shares it.")
                      : t("بانتظار بدء المدرب للبث...", "Waiting for the trainer...")}</p>
                  </div>
                ) : screenUsers.map((u) => (
                  <div key={String(u.uid)} className="relative w-full max-w-4xl">
                    <div ref={(el) => { if (el && u.videoTrack && !el.hasChildNodes()) u.videoTrack.play(el, { fit: "contain" }); }}
                      className="w-full aspect-video max-h-[65vh] rounded-2xl bg-black overflow-hidden" />
                    <button type="button"
                      onClick={(e) => {
                        const wrap = e.currentTarget.parentElement as HTMLElement | null;
                        const v = wrap?.querySelector("video") as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
                        if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
                        if (wrap?.requestFullscreen) wrap.requestFullscreen().catch(() => v?.webkitEnterFullscreen?.());
                        else v?.webkitEnterFullscreen?.();
                      }}
                      className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-lg bg-black/60 hover:bg-black/80 px-2.5 py-1.5 text-xs font-bold text-white">
                      <Maximize className="w-4 h-4" /> {t("ملء الشاشة", "Fullscreen")}
                    </button>
                  </div>
                ))}
              </div>
              <div className="w-28 shrink-0 lg:hidden rounded-xl bg-white/5 border border-white/10 p-2 max-h-[65vh] overflow-y-auto">
                <p className="text-[11px] font-bold text-white/60 mb-1 inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {t("الحضور", "Attendees")} ({people.length})</p>
                <PeopleList small />
              </div>
            </div>
          )}

          {hasConnected && (
            <div className="flex items-center gap-2 flex-wrap justify-center">
              <button onClick={toggleMic} title={micOn ? t("كتم الصوت", "Mute") : t("تشغيل المايك", "Unmute")}
                className={`p-3.5 rounded-full transition-colors ${micOn ? "bg-white/10 hover:bg-white/20" : "bg-red-600 hover:bg-red-500"} ${role === "student" && micsLocked ? "opacity-50" : ""}`}>
                {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </button>
              <button onClick={() => setChatOpen(true)}
                className="relative inline-flex items-center gap-2 px-4 py-3 rounded-full text-sm font-bold bg-white/10 hover:bg-white/20 transition-colors lg:hidden">
                <MessageSquare className="w-5 h-5" /> {t("الدردشة", "Chat")}
                {unread > 0 && <span className="absolute -top-1 -end-1 min-w-5 h-5 px-1 rounded-full bg-red-600 text-[10px] font-bold flex items-center justify-center">{unread}</span>}
              </button>
              {role === "trainer" && (
                <>
                  <button
                    onClick={async () => {
                      const id = sectionId === "personal" ? `trainer-${meRef.current.uid}` : sectionId;
                      const link = `${window.location.origin}/live/${id}`;
                      try { await navigator.clipboard.writeText(link); toast.success(t("تم نسخ رابط الجلسة", "Session link copied")); }
                      catch { window.prompt(t("انسخ الرابط", "Copy the link"), link); }
                    }}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-full text-sm font-bold bg-white/10 hover:bg-white/20 transition-colors">
                    <Link2 className="w-4 h-4" /> {t("نسخ رابط الجلسة", "Copy link")}
                  </button>
                  <button onClick={muteEveryone} className="inline-flex items-center gap-2 px-4 py-3 rounded-full text-sm font-bold bg-white/10 hover:bg-white/20 transition-colors">
                    {micsLocked ? <><Mic className="w-4 h-4" /> {t("السماح بالمايك للجميع", "Allow mics")}</> : <><VolumeX className="w-4 h-4" /> {t("كتم مايك الجميع", "Mute everyone")}</>}
                  </button>
                  <div className="relative">
                    <button onClick={() => (sharing ? void stopShare() : setShareMenu((v) => !v))} title={sharing ? t("إيقاف المشاركة", "Stop sharing") : t("مشاركة الشاشة", "Share screen")}
                      className={`p-3.5 rounded-full transition-colors ${sharing ? "bg-primary" : "bg-white/10 hover:bg-white/20"}`}>
                      <MonitorUp className="w-5 h-5" />
                    </button>
                    {shareMenu && !sharing && (
                      <div className="absolute bottom-full mb-2 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 w-52 rounded-xl bg-neutral-900 border border-white/10 shadow-xl p-1 z-20">
                        <button onClick={() => startShare("monitor")} className="w-full text-start px-3 py-2 rounded-lg text-sm hover:bg-white/10">{t("الشاشة كاملة", "Entire screen")}</button>
                        <button onClick={() => startShare("window")} className="w-full text-start px-3 py-2 rounded-lg text-sm hover:bg-white/10">{t("نافذة أو تطبيق فقط", "Window only")}</button>
                      </div>
                    )}
                  </div>
                  <button onClick={recording ? stopRecording : () => setConfirmRec(true)} disabled={savingRec}
                    className={`inline-flex items-center gap-2 px-4 py-3 rounded-full text-sm font-bold transition-colors disabled:opacity-60 ${recording ? "bg-red-600 hover:bg-red-500" : "bg-white/10 hover:bg-white/20"}`}>
                    {savingRec ? <><Upload className="w-4 h-4 animate-pulse" /> {t("جارٍ حفظ التسجيل...", "Saving...")}</>
                      : recording ? <><Square className="w-4 h-4 fill-current" /> {t("إيقاف التسجيل", "Stop recording")}</>
                      : <><Circle className="w-4 h-4 fill-red-500 text-red-500" /> {t("بدء تسجيل المحاضرة", "Start recording")}</>}
                  </button>
                </>
              )}
              <button onClick={endLive} title={t("إنهاء المحاضرة", "Leave")} className="p-3.5 rounded-full bg-red-600 hover:bg-red-500 transition-colors">
                <PhoneOff className="w-5 h-5" />
              </button>
            </div>
          )}
        </main>

        <aside className={`${chatOpen ? "fixed inset-0 z-50 bg-black flex" : "hidden"} lg:static lg:flex lg:w-80 border-white/10 lg:border-s flex-col min-h-0`}>
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <h3 className="font-bold text-sm inline-flex items-center gap-2"><MessageSquare className="w-4 h-4" /> {t("الدردشة", "Chat")}</h3>
            <button onClick={() => setChatOpen(false)} className="lg:hidden p-1"><X className="w-5 h-5" /></button>
          </div>
          <div className="px-4 py-2 border-b border-white/10 max-h-40 overflow-y-auto">
            <p className="text-[11px] font-bold text-white/60 mb-1 inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {t("المشاركون", "Participants")} ({people.length})</p>
            <PeopleList />
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-2">
            {msgs.map((m) => (
              <div key={m.id} className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs ${m.mine ? "bg-primary text-white ms-auto" : "bg-white/10"}`}>
                <p className="font-bold text-[10px] opacity-70 mb-0.5 flex justify-between gap-2">
                  <span>{m.from}</span>
                  <span className="font-normal" dir="ltr">{new Date(m.ts).toLocaleTimeString(en ? "en-GB" : "ar-SA", { hour: "2-digit", minute: "2-digit" })}</span>
                </p>
                <p className="break-words">{m.text}</p>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <div className="p-3 border-t border-white/10 flex gap-2">
            <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendChat()}
              placeholder={t("اكتب رسالة...", "Type a message...")} className="flex-1 bg-white/10 rounded-xl px-3 py-2 text-sm outline-none placeholder:text-white/40" />
            <button onClick={sendChat} className="p-2.5 rounded-xl bg-primary hover:bg-primary/90"><Send className="w-4 h-4" /></button>
          </div>
        </aside>
      </div>

      <AlertDialog open={confirmRec} onOpenChange={setConfirmRec}>
        <AlertDialogContent dir={en ? "ltr" : "rtl"}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("هل أنت متأكد من بدء التسجيل؟", "Start recording?")}</AlertDialogTitle>
            <AlertDialogDescription>{t("سيتم تسجيل المحاضرة كاملة: مشاركة الشاشة وأصوات المشاركين والدردشة.", "The whole lecture will be recorded.")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("إلغاء", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setConfirmRec(false); startRecording(); }}>{t("نعم، ابدأ التسجيل", "Yes, start")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default LiveRoomPage;
