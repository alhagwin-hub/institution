import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Room, RoomEvent, Track, type RemoteParticipant, type RemoteTrackPublication,
  type RemoteTrack, ConnectionState, VideoQuality, ScreenSharePresets,
} from "livekit-client";
import {
  Loader2, Mic, MicOff, Video, VideoOff, MonitorUp, PhoneOff, Users, Send, Radio, MessageSquare, X,
  Circle, Square, Upload, VolumeX, Link2, Maximize,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";
import Seo from "@/components/Seo";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

type ChatMsg = { id: number; from: string; text: string; mine: boolean; ts: number };

const copy = {
  ar: {
    connecting: "جارٍ الاتصال بالمحاضرة...",
    waiting: "بانتظار بدء المدرب للبث...",
    live: "مباشر",
    participants: "المشاركون",
    startCamera: "تشغيل الكاميرا",
    stopCamera: "إيقاف الكاميرا",
    mute: "كتم الصوت",
    unmute: "تشغيل الصوت",
    shareScreen: "مشاركة الشاشة",
    stopShare: "إيقاف المشاركة",
    leave: "إنهاء المحاضرة",
    chatPlaceholder: "اكتب رسالة...",
    chat: "الدردشة",
    noAccess: "لا تملك صلاحية الدخول لهذه المحاضرة",
    ended: "انتهت المحاضرة",
    trainerView: "أنت تبث الآن لطلاب شعبتك",
    startRec: "بدء تسجيل المحاضرة",
    stopRec: "إيقاف التسجيل",
    recording: "جارٍ التسجيل",
    recStarted: "بدأ تسجيل المحاضرة",
    recSaving: "جارٍ حفظ التسجيل...",
    recSaved: "تم حفظ تسجيل المحاضرة",
    recFailed: "تعذر حفظ التسجيل",
    recNoTracks: "شغّل الكاميرا أو المايك قبل بدء التسجيل",
    recUnsupported: "المتصفح لا يدعم التسجيل، جرّب Chrome",
    muteAll: "كتم مايك الجميع",
    mutedAll: "تم كتم مايك جميع الطلاب",
    reconnecting: "انقطع الاتصال — جارٍ إعادة الاتصال تلقائيًا...",
    reconnected: "تمت إعادة الاتصال بالمحاضرة",
    connectionLost: "تعذرت إعادة الاتصال. اخرج من المحاضرة وادخل من جديد.",
    enableAudio: "🔊 اضغط هنا لسماع أصوات المشاركين",
    chatFailed: "لم تُرسل الرسالة — الاتصال غير مستقر، حاول مرة أخرى",
    mutedByTrainer: "قام المدرب بكتم المايكروفونات",
    micDenied: "تم رفض إذن المايكروفون",
    allowMics: "السماح بالمايك للجميع",
    micsAllowed: "تم السماح للطلاب بفتح المايك",
    micsAllowedByTrainer: "سمح المدرب بفتح المايك",
    micLocked: "المايك مقفل من المدرب حاليًا",
  },
  en: {
    connecting: "Connecting to the lecture...",
    waiting: "Waiting for the trainer to start broadcasting...",
    live: "LIVE",
    participants: "Participants",
    startCamera: "Start camera",
    stopCamera: "Stop camera",
    mute: "Mute",
    unmute: "Unmute",
    shareScreen: "Share screen",
    stopShare: "Stop sharing",
    leave: "Leave lecture",
    chatPlaceholder: "Type a message...",
    chat: "Chat",
    noAccess: "You don't have access to this lecture",
    ended: "Lecture ended",
    trainerView: "You are now broadcasting to your section",
    startRec: "Start recording",
    stopRec: "Stop recording",
    recording: "Recording",
    recStarted: "Recording started",
    recSaving: "Saving the recording...",
    recSaved: "Recording saved",
    recFailed: "Could not save the recording",
    recNoTracks: "Turn on the camera or mic before recording",
    recUnsupported: "Your browser doesn't support recording, try Chrome",
    muteAll: "Mute everyone",
    mutedAll: "All students have been muted",
    reconnecting: "Connection dropped — reconnecting automatically...",
    reconnected: "Reconnected to the lecture",
    connectionLost: "Could not reconnect. Please leave and rejoin the lecture.",
    enableAudio: "🔊 Tap here to hear participants",
    chatFailed: "Message not sent — connection is unstable, try again",
    mutedByTrainer: "The trainer muted all microphones",
    micDenied: "Microphone permission denied",
    allowMics: "Allow everyone's mic",
    micsAllowed: "Students can now unmute",
    micsAllowedByTrainer: "The trainer allowed microphones",
    micLocked: "Microphones are locked by the trainer",
  },
} as const;

const LiveRoomPage = () => {
  const { sectionId } = useParams<{ sectionId: string }>();
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const c = copy[(lang === "en" ? "en" : "ar") as "ar" | "en"];

  const roomRef = useRef<Room | null>(null);
  const [guestName, setGuestName] = useState("");
  const [needName, setNeedName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [state, setState] = useState<ConnectionState>(ConnectionState.Disconnected);
  const [role, setRole] = useState<"trainer" | "student" | null>(null);
  const [hasConnected, setHasConnected] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [remoteTracks, setRemoteTracks] = useState<{ id: string; track: RemoteTrack }[]>([]);
  const [count, setCount] = useState(1);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [trainerPresent, setTrainerPresent] = useState(false);
  const [people, setPeople] = useState<{ id: string; name: string; me: boolean; mic?: boolean }[]>([]);
  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const localVideoRef = useRef<HTMLVideoElement>(null);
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
  const wantMicRef = useRef(false);
  const [micsLocked, setMicsLocked] = useState(false);
  const micsLockedRef = useRef(false);
  const wantCamRef = useRef(false);
  const chatOpenRef = useRef(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [unread, setUnread] = useState(0);
  useEffect(() => { chatOpenRef.current = chatOpen; if (chatOpen) setUnread(0); }, [chatOpen]);

  const refreshTracks = useCallback((room: Room) => {
    const tracks: { id: string; track: RemoteTrack }[] = [];
    let trainer = false;
    room.remoteParticipants.forEach((p: RemoteParticipant) => {
      p.trackPublications.forEach((pub: RemoteTrackPublication) => {
        // Force subscription + highest quality so camera/screen show instantly for everyone
        if (!pub.isSubscribed) { try { pub.setSubscribed(true); } catch { /* ignore */ } }
        // Screen share always top priority; camera stays light so voice never starves
        if (pub.kind === Track.Kind.Video) {
          const q = pub.source === Track.Source.ScreenShare ? VideoQuality.HIGH : VideoQuality.MEDIUM;
          try { pub.setVideoQuality(q); } catch { /* ignore */ }
        }
        if (pub.track && (pub.kind === Track.Kind.Video || pub.kind === Track.Kind.Audio)) {
          if (pub.kind === Track.Kind.Video && pub.isMuted) return;
          if (pub.source === Track.Source.Camera) return; // camera not used
          tracks.push({ id: pub.trackSid + (pub.kind === Track.Kind.Audio ? "-a" : ""), track: pub.track });
        }
      });
      if (p.trackPublications.size > 0) trainer = true; // any publisher is the trainer
    });
    // Screen share first
    tracks.sort((a, b) => Number(b.track.source === Track.Source.ScreenShare) - Number(a.track.source === Track.Source.ScreenShare));
    setRemoteTracks(tracks);
    setTrainerPresent(trainer);
    setCount(room.remoteParticipants.size + 1);
    const list: { id: string; name: string; me: boolean; mic?: boolean }[] = [];
    const lp = room.localParticipant;
    if (lp) list.push({ id: lp.identity, name: lp.name || lp.identity, me: true, mic: lp.isMicrophoneEnabled });
    room.remoteParticipants.forEach((p) => list.push({ id: p.identity, name: p.name || p.identity, me: false, mic: p.isMicrophoneEnabled }));
    setPeople(list);
  }, []);

  const attachTracks = useCallback(() => {
    remoteTracks.forEach(({ id, track }) => {
      const el = videoRefs.current.get(id);
      if (el) track.attach(el);
    });
  }, [remoteTracks]);

  useEffect(() => { attachTracks(); }, [attachTracks]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  useEffect(() => {
    let cancelled = false;
    leavingRef.current = false;
    let room: Room | null = null;

    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session && !guestName) { setNeedName(true); return; }
      const tokenBody = session ? { section_id: sectionId } : { section_id: sectionId, guest_name: guestName };

      const { data, error } = await supabase.functions.invoke("livekit-token", { body: tokenBody });
      if (error || !data?.token) {
        toast.error(session ? c.noAccess : (lang === "en" ? "The lecture hasn't started yet or the link is invalid" : "لم تبدأ المحاضرة بعد، أو أن الرابط غير صحيح"));
        if (session) navigate(-1); else { setGuestName(""); setNeedName(true); }
        return;
      }
      if (cancelled) return;
      setRole(data.role);

      room = new Room({
        adaptiveStream: false,
        dynacast: true,
        publishDefaults: {
          // Screen share: readable text, high priority, lighter layer for weak connections
          screenShareEncoding: { maxBitrate: 1_200_000, maxFramerate: 8, priority: "high" },
          screenShareSimulcastLayers: [ScreenSharePresets.h360fps3, ScreenSharePresets.h720fps5],
          // Camera kept light so it never competes with voice
          videoEncoding: { maxBitrate: 450_000, maxFramerate: 20, priority: "low" },
          simulcast: true,
          videoCodec: "vp8",
          // Zoom-like voice: Opus speech bitrate, top network priority, redundancy against packet loss
          audioPreset: { maxBitrate: 48_000, priority: "high" },
          red: true,
          dtx: false,
          stopMicTrackOnMute: false,
        },
        audioCaptureDefaults: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
        reconnectPolicy: { nextRetryDelayInMs: (ctx) => (ctx.retryCount > 30 ? null : Math.min(1000 * (ctx.retryCount + 1), 5000)) },
      });
      roomRef.current = room;
      const refresh = () => refreshTracks(room!);

      const rejoin = async (attempt = 0) => {
        if (cancelled || leavingRef.current || !room) return;
        setState(ConnectionState.Reconnecting);
        try {
          const { data: fresh } = await supabase.functions.invoke("livekit-token", { body: tokenBody });
          await room.connect(fresh?.url || data.url, fresh?.token || data.token);
          refresh();
          // restore what the user had on before the drop
          if (wantMicRef.current) await room.localParticipant.setMicrophoneEnabled(true).catch(() => {});
          if (wantCamRef.current) await room.localParticipant.setCameraEnabled(true).catch(() => {});
          toast.success(c.reconnected);
        } catch {
          if (attempt < 20) setTimeout(() => void rejoin(attempt + 1), Math.min(2000 * (attempt + 1), 10000));
          else toast.error(c.connectionLost);
        }
      };

      room
        .on(RoomEvent.LocalTrackUnpublished, (pub) => { if (pub.source === Track.Source.ScreenShare) setSharing(false); })
        .on(RoomEvent.TrackSubscriptionFailed, () => setTimeout(refresh, 1000))
        .on(RoomEvent.ConnectionStateChanged, (s) => setState(s))
        .on(RoomEvent.TrackSubscribed, refresh)
        .on(RoomEvent.TrackUnsubscribed, refresh)
        .on(RoomEvent.TrackPublished, refresh)
        .on(RoomEvent.TrackUnpublished, refresh)
        .on(RoomEvent.TrackMuted, refresh)
        .on(RoomEvent.LocalTrackPublished, refresh)
        .on(RoomEvent.TrackUnmuted, refresh)
        .on(RoomEvent.ParticipantConnected, (p) => {
          refresh();
          // Tell late joiners that mics are locked
          if (micsLockedRef.current && roomRef.current) {
            const payload = new TextEncoder().encode(JSON.stringify({ type: "mute-all" }));
            roomRef.current.localParticipant.publishData(payload, { reliable: true, destinationIdentities: [p.identity] }).catch(() => {});
          }
        })
        .on(RoomEvent.ParticipantDisconnected, refresh)
        .on(RoomEvent.Reconnected, () => { refresh(); toast.success(c.reconnected); })
        .on(RoomEvent.AudioPlaybackStatusChanged, () => setAudioBlocked(!room!.canPlaybackAudio))
        .on(RoomEvent.Disconnected, () => {
          setState(ConnectionState.Disconnected);
          if (!cancelled && !leavingRef.current) void rejoin();
        })
        .on(RoomEvent.DataReceived, (payload, participant) => {
          try {
            const parsed = JSON.parse(new TextDecoder().decode(payload));
            if (parsed.type === "chat") {
              setMsgs((m) => [...m, { id: ++msgId.current, from: participant?.name || participant?.identity || "?", text: parsed.text, mine: false, ts: Date.now() }]);
              if (!chatOpenRef.current) setUnread((n) => n + 1);
            }
            let fromTrainer = false;
            try { fromTrainer = JSON.parse(participant?.metadata || "{}").role === "trainer"; } catch { /* */ }
            if (parsed.type === "unlock-mics" && fromTrainer) {
              micsLockedRef.current = false;
              setMicsLocked(false);
              toast.info(c.micsAllowedByTrainer);
            }
            if (parsed.type === "mute-all" && fromTrainer) {
              const lp = roomRef.current?.localParticipant;
              micsLockedRef.current = true;
              setMicsLocked(true);
              if (lp) {
                lp.setMicrophoneEnabled(false).catch(() => {});
                setMicOn(false);
                wantMicRef.current = false;
                toast.info(c.mutedByTrainer);
              }
            }
          } catch { /* ignore */ }
        });

      await room.connect(data.url, data.token);
      if (!cancelled) setHasConnected(true);
      refresh();
      setAudioBlocked(!room.canPlaybackAudio);
      room.startAudio().catch(() => {});

      const personalRoom = !!data.personal;
      if (data.role === "trainer") {
        if (!personalRoom) await supabase.from("course_sections").update({ is_live: true }).eq("id", sectionId);
        // Auto-start mic only (camera removed — voice + screen share only)
        try {
          await room.localParticipant.setMicrophoneEnabled(true);
          setMicOn(true);
          wantMicRef.current = true;
        } catch { toast.error(lang === "en" ? "Microphone permission denied" : "تم رفض إذن المايك"); }
      }
    })();

    // Safety net: every 3s make sure every published track (esp. screen share) is subscribed & shown
    const watchdog = window.setInterval(() => {
      const r = roomRef.current;
      if (!r || r.state !== ConnectionState.Connected) return;
      let missing = false;
      r.remoteParticipants.forEach((p) => p.trackPublications.forEach((pub) => {
        if (!pub.isSubscribed || (!pub.track && !pub.isMuted)) missing = true;
      }));
      if (missing) refreshTracks(r);
    }, 3000);

    return () => {
      cancelled = true;
      leavingRef.current = true;
      window.clearInterval(watchdog);
      if (room) {
        room.disconnect();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionId, guestName]);

  // Attach local camera preview
  useEffect(() => {
    const room = roomRef.current;
    if (room && camOn && localVideoRef.current) {
      const pub = room.localParticipant.getTrackPublication(Track.Source.Camera);
      if (pub?.track) pub.track.attach(localVideoRef.current);
    }
  }, [camOn, state]);

  const isRealSection = !!sectionId && sectionId !== "personal" && !sectionId.startsWith("trainer-");

  const uploadRecording = async (blob: Blob, seconds: number) => {
    setSavingRec(true);
    toast.loading(c.recSaving, { id: "rec-save" });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("no user");
      const path = `${user.id}/${Date.now()}.webm`;
      const { error: upErr } = await supabase.storage
        .from("lecture-recordings")
        .upload(path, blob, { contentType: "video/webm", upsert: false });
      if (upErr) throw upErr;
      const { error: insErr } = await supabase.from("lecture_recordings").insert({
        section_id: isRealSection ? sectionId! : null,
        trainer_id: user.id,
        room_name: isRealSection ? `section-${sectionId}` : `trainer-${user.id}`,
        title: new Date().toLocaleString(lang === "en" ? "en-GB" : "ar-SA"),
        storage_path: path,
        duration_seconds: seconds,
      });
      if (insErr) throw insErr;
      toast.success(c.recSaved, { id: "rec-save" });
    } catch {
      toast.error(c.recFailed, { id: "rec-save" });
    } finally {
      setSavingRec(false);
    }
  };

  // Full-session recorder: canvas (shared screen + chat overlay) + mix of all voices.
  const msgsRef = useRef<ChatMsg[]>([]);
  useEffect(() => { msgsRef.current = msgs; }, [msgs]);
  const recCleanupRef = useRef<(() => void) | null>(null);

  const startRecording = () => {
    const room = roomRef.current;
    if (!room) return;
    if (typeof MediaRecorder === "undefined") { toast.error(c.recUnsupported); return; }

    const W = 1280, H = 720;
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d")!;
    const vid = document.createElement("video");
    vid.muted = true; vid.playsInline = true; vid.autoplay = true;
    let currentVideoTrack: MediaStreamTrack | null = null;

    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const actx = new AC();
    void actx.resume();
    const dest = actx.createMediaStreamDestination();
    const sources = new Map<string, MediaStreamAudioSourceNode>();

    const findScreenTrack = (): MediaStreamTrack | null => {
      const lp = room.localParticipant.getTrackPublication(Track.Source.ScreenShare);
      if (lp?.track && !lp.isMuted) return lp.track.mediaStreamTrack;
      for (const p of room.remoteParticipants.values()) {
        const pub = p.getTrackPublication(Track.Source.ScreenShare);
        if (pub?.track && !pub.isMuted) return pub.track.mediaStreamTrack;
      }
      return null;
    };

    const syncAudio = () => {
      const live = new Map<string, MediaStreamTrack>();
      const add = (t?: MediaStreamTrack) => { if (t && t.kind === "audio" && t.readyState === "live") live.set(t.id, t); };
      room.localParticipant.trackPublications.forEach((pub) => add(pub.track?.mediaStreamTrack));
      room.remoteParticipants.forEach((p) => p.trackPublications.forEach((pub) => add(pub.track?.mediaStreamTrack)));
      live.forEach((t, id) => {
        if (sources.has(id)) return;
        try {
          const s = actx.createMediaStreamSource(new MediaStream([t]));
          s.connect(dest);
          sources.set(id, s);
        } catch { /* ignore */ }
      });
      sources.forEach((s, id) => { if (!live.has(id)) { s.disconnect(); sources.delete(id); } });
    };

    const draw = () => {
      const t = findScreenTrack();
      if (t !== currentVideoTrack) {
        currentVideoTrack = t;
        vid.srcObject = t ? new MediaStream([t]) : null;
        if (t) void vid.play().catch(() => {});
      }
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, W, H);
      if (t && vid.videoWidth > 0) {
        const r = Math.min(W / vid.videoWidth, H / vid.videoHeight);
        const w = vid.videoWidth * r, h = vid.videoHeight * r;
        ctx.drawImage(vid, (W - w) / 2, (H - h) / 2, w, h);
      } else {
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "bold 32px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(lang === "en" ? "Live lecture — audio" : "المحاضرة المباشرة — صوت", W / 2, H / 2);
      }
      // chat overlay: last 4 messages from the last 20s
      const now = Date.now();
      const recent = msgsRef.current.filter((m) => now - m.ts < 20000).slice(-4);
      if (recent.length) {
        ctx.font = "20px sans-serif";
        ctx.textAlign = "right";
        ctx.direction = "rtl";
        const boxH = recent.length * 32 + 16;
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(W - 620, H - boxH - 16, 604, boxH);
        recent.forEach((m, i) => {
          ctx.fillStyle = "#fde68a";
          const line = `${m.from}: ${m.text}`.slice(0, 70);
          ctx.fillText(line, W - 32, H - boxH + 14 + i * 32);
        });
        ctx.direction = "inherit";
      }
    };

    syncAudio();
    draw();
    const timer = window.setInterval(() => { draw(); }, 1000 / 15);
    const audioTimer = window.setInterval(syncAudio, 2000);

    const out = new MediaStream([
      ...canvas.captureStream(15).getVideoTracks(),
      ...dest.stream.getAudioTracks(),
    ]);
    const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"]
      .find((m) => MediaRecorder.isTypeSupported(m));
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(out, mime ? { mimeType: mime, videoBitsPerSecond: 2_500_000 } : undefined);
    } catch {
      toast.error(c.recUnsupported); return;
    }
    recCleanupRef.current = () => {
      clearInterval(timer); clearInterval(audioTimer);
      sources.forEach((s) => s.disconnect());
      out.getTracks().forEach((t) => t.stop());
      vid.srcObject = null;
      void actx.close();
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
    recorderRef.current = rec;
    recStartRef.current = Date.now();
    setRecSeconds(0);
    setRecording(true);
    toast.success(c.recStarted);
  };

  const stopRecording = () => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
    recorderRef.current = null;
    setRecording(false);
  };

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setRecSeconds(Math.round((Date.now() - recStartRef.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [recording]);

  const endLive = async () => {
    if (recording) stopRecording();
    if (role === "trainer" && sectionId && sectionId !== "personal" && !sectionId.startsWith("trainer-")) {
      await supabase.from("course_sections").update({ is_live: false }).eq("id", sectionId);
    }
    leavingRef.current = true;
    roomRef.current?.disconnect();
    navigate(role === "trainer" ? "/trainer" : "/student/dashboard");
  };

  const toggleCam = async () => {
    const room = roomRef.current; if (!room) return;
    const next = !camOn;
    await room.localParticipant.setCameraEnabled(next);
    setCamOn(next);
    wantCamRef.current = next;
  };
  const toggleMic = async () => {
    const room = roomRef.current; if (!room) return;
    const next = !micOn;
    if (next && role !== "trainer" && micsLockedRef.current) { toast.info(c.micLocked); return; }
    try {
      await room.localParticipant.setMicrophoneEnabled(next);
      setMicOn(next);
      wantMicRef.current = next;
    } catch {
      toast.error(c.micDenied);
    }
  };

  const muteEveryone = async () => {
    const room = roomRef.current; if (!room) return;
    const unlock = micsLockedRef.current;
    const payload = new TextEncoder().encode(JSON.stringify({ type: unlock ? "unlock-mics" : "mute-all" }));
    await room.localParticipant.publishData(payload, { reliable: true });
    micsLockedRef.current = !unlock;
    setMicsLocked(!unlock);
    toast.success(unlock ? c.micsAllowed : c.mutedAll);
  };
  const [shareMenu, setShareMenu] = useState(false);
  const startShare = async (surface: "monitor" | "window") => {
    const room = roomRef.current; if (!room) return;
    setShareMenu(false);
    try {
      await room.localParticipant.setScreenShareEnabled(true, {
        audio: true,
        systemAudio: "include",
        selfBrowserSurface: "exclude",
        surfaceSwitching: "include",
        preferCurrentTab: false,
        video: { displaySurface: surface },
      } as never);
      setSharing(true);
    } catch { setSharing(false); }
  };
  const toggleShare = async () => {
    const room = roomRef.current; if (!room) return;
    if (!sharing) { setShareMenu((v) => !v); return; }
    try { await room.localParticipant.setScreenShareEnabled(false); } catch { /* ignore */ }
    setSharing(false);
  };

  const sendChat = async () => {
    const room = roomRef.current; const text = draft.trim();
    if (!room || !text) return;
    const payload = new TextEncoder().encode(JSON.stringify({ type: "chat", text }));
    try {
      await room.localParticipant.publishData(payload, { reliable: true });
    } catch {
      toast.error(c.chatFailed);
      return;
    }
    setMsgs((m) => [...m, { id: ++msgId.current, from: room.localParticipant.name || (lang === "en" ? "Me" : "أنا"), text, mine: true, ts: Date.now() }]);
    setDraft("");
  };

  const enableAudio = async () => {
    try { await roomRef.current?.startAudio(); } catch { /* ignore */ }
    const results = await Promise.all(
      Array.from(document.querySelectorAll("audio")).map((a) => a.play().then(() => true).catch(() => false)),
    );
    setAudioBlocked(!(roomRef.current?.canPlaybackAudio ?? true) || results.includes(false));
  };

  const videoList = remoteTracks.filter((t) => t.track.kind === Track.Kind.Video);
  const audioList = remoteTracks.filter((t) => t.track.kind === Track.Kind.Audio);

  if (needName && !guestName) {
    const nameOk = nameDraft.trim().split(/\s+/).filter(Boolean).length >= 3 && nameDraft.trim().length <= 80;
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4" dir={lang === "en" ? "ltr" : "rtl"}>
        <form
          className="w-full max-w-sm space-y-4 rounded-2xl border border-white/10 p-6"
          onSubmit={(e) => { e.preventDefault(); if (nameOk) { setNeedName(false); setGuestName(nameDraft.trim().replace(/\s+/g, " ")); } }}
        >
          <h1 className="text-xl font-bold">{lang === "en" ? "Enter your full name" : "اكتب الاسم الثلاثي"}</h1>
          <p className="text-sm text-white/70">{lang === "en" ? "Please enter your full three-part name to join the lecture." : "يرجى إدخال الاسم الثلاثي للدخول إلى المحاضرة."}</p>
          <input
            autoFocus
            value={nameDraft}
            maxLength={80}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder={lang === "en" ? "Full name" : "الاسم الثلاثي"}
            className="w-full rounded-lg bg-white/10 px-3 py-2 outline-none"
          />
          <button type="submit" disabled={!nameOk} className="w-full rounded-lg bg-emerald-600 py-2 font-bold disabled:opacity-50">
            {lang === "en" ? "Join" : "دخول المحاضرة"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] overflow-hidden bg-black text-white flex flex-col" dir={lang === "en" ? "ltr" : "rtl"}>
      <Seo title="المحاضرة المباشرة | معهد بناء المستقبل المشرق" description="محاضرة بث مباشر." path={`/live/${sectionId}`} />

      <header className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          {state === ConnectionState.Connected && (
            <span className="inline-flex items-center gap-1.5 bg-red-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
              <Radio className="w-3.5 h-3.5 animate-pulse" /> {c.live}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 text-xs text-white/70">
            <Users className="w-4 h-4" /> {count} {c.participants}
          </span>
          {recording && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-red-400">
              <Circle className="w-2.5 h-2.5 fill-red-500 text-red-500 animate-pulse" /> {c.recording}{" "}
              {String(Math.floor(recSeconds / 60)).padStart(2, "0")}:{String(recSeconds % 60).padStart(2, "0")}
            </span>
          )}
        </div>
        <button onClick={() => setChatOpen(!chatOpen)} className="relative p-2 rounded-xl bg-white/10 hover:bg-white/20 lg:hidden">
          <MessageSquare className="w-5 h-5" />
          {unread > 0 && (
            <span className="absolute -top-1 -end-1 min-w-5 h-5 px-1 rounded-full bg-red-600 text-[10px] font-bold flex items-center justify-center">{unread}</span>
          )}
        </button>
      </header>

      {hasConnected && state !== ConnectionState.Connected && (
        <div className="flex items-center justify-center gap-2 bg-amber-500/90 text-black text-sm font-semibold py-2 px-4">
          <Loader2 className="w-4 h-4 animate-spin" />
          {c.reconnecting}
        </div>
      )}
      {audioBlocked && (
        <button onClick={enableAudio} className="w-full bg-sky-600 hover:bg-sky-500 text-sm font-bold py-2.5">
          {c.enableAudio}
        </button>
      )}

      <div className="flex-1 flex min-h-0">
        {/* Stage */}
        <main className="flex-1 flex flex-col items-center justify-center p-4 gap-4 min-h-0 overflow-y-auto">
          {role === null ? (
            <div className="flex flex-col items-center gap-3 text-white/70">
              <Loader2 className="w-8 h-8 animate-spin" />
              <p className="text-sm">{c.connecting}</p>
            </div>
          ) : (
            <>

              {role === "trainer" && (
                <div className="w-full max-w-4xl">
                  <p className="text-center text-xs text-white/60 mb-2">{c.trainerView}</p>
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className={`w-full max-h-[60vh] rounded-2xl bg-black object-contain ${camOn ? "" : "hidden"}`}
                  />
                  {!camOn && (
                    <div className="w-full h-64 rounded-2xl bg-white/5 flex flex-col items-center justify-center gap-2 text-white/50">
                      <MonitorUp className="w-10 h-10" />
                      <p className="text-sm">{lang === "en" ? "Share your screen to show it to everyone" : "شارك شاشتك عشان تظهر للجميع"}</p>
                    </div>
                  )}
                </div>
              )}

              {role === "student" && (
                <div className="w-full flex gap-3 items-start" dir="rtl">
                  {/* Screen on the right */}
                  <div className="flex-1 min-w-0 flex flex-col items-center justify-center gap-3">
                    {videoList.length === 0 ? (
                      <div className="flex flex-col items-center gap-3 text-white/60 py-10">
                        <Radio className="w-10 h-10 animate-pulse" />
                        <p className="text-sm text-center">{trainerPresent
                          ? (lang === "en" ? "Connected — you can hear the trainer. The screen will appear when the trainer shares it." : "أنت متصل بالمحاضرة، ويمكنك سماع المدرب. ستظهر الشاشة عند مشاركتها من قبل المدرب.")
                          : c.waiting}</p>
                      </div>
                    ) : videoList.map(({ id, track }) => (
                      <div key={id} className="relative w-full max-w-4xl">
                        <video
                          ref={(el) => { if (el) { videoRefs.current.set(id, el); track.attach(el); el.play().catch(() => {}); } }}
                          autoPlay
                          muted
                          playsInline
                          className="w-full max-h-[65vh] rounded-2xl bg-black object-contain"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            const wrap = e.currentTarget.parentElement as HTMLElement | null;
                            const v = wrap?.querySelector("video") as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
                            if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
                            if (wrap?.requestFullscreen) wrap.requestFullscreen().catch(() => v?.webkitEnterFullscreen?.());
                            else v?.webkitEnterFullscreen?.();
                          }}
                          className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-lg bg-black/60 hover:bg-black/80 px-2.5 py-1.5 text-xs font-bold text-white"
                          aria-label={lang === "en" ? "Fullscreen" : "ملء الشاشة"}
                        >
                          <Maximize className="w-4 h-4" /> {lang === "en" ? "Fullscreen" : "ملء الشاشة"}
                        </button>
                      </div>
                    ))}
                  </div>
                  {/* Attendees on the left (desktop already shows them in the side panel) */}
                  <div className="w-28 shrink-0 lg:hidden rounded-xl bg-white/5 border border-white/10 p-2 max-h-[65vh] overflow-y-auto">
                    <p className="text-[11px] font-bold text-white/60 mb-1 inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {lang === "en" ? "Attendees" : "الحضور"} ({people.length})
                    </p>
                    <ul className="space-y-1">
                      {people.map((p) => (
                        <li key={p.id} className="text-[11px] leading-tight flex items-start gap-1">
                          <span className="mt-1 w-1.5 h-1.5 shrink-0 rounded-full bg-emerald-400" />
                          <span className="break-words">{p.name}{p.me ? (lang === "en" ? " (you)" : " (أنت)") : ""}{p.mic ? <Mic className="inline w-3 h-3 ms-1 text-emerald-400" /> : <MicOff className="inline w-3 h-3 ms-1 text-white/30" />}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Hidden audio elements — kept mounted during reconnects */}
          {audioList.map(({ id, track }) => (
            <audio
              key={id}
              ref={(el) => {
                if (el) {
                  videoRefs.current.set(id, el as unknown as HTMLVideoElement);
                  track.attach(el);
                  // iPhone/Safari silently blocks autoplay — show the tap-to-hear button when that happens
                  el.play().catch(() => setAudioBlocked(true));
                }
              }}
              autoPlay
              playsInline
            />
          ))}

          {/* Controls */}
          {hasConnected && (
            <div className="flex items-center gap-2 flex-wrap justify-center">
              <button onClick={toggleMic} title={role === "student" && micsLocked ? c.micLocked : micOn ? c.mute : c.unmute}
                className={`p-3.5 rounded-full transition-colors ${micOn ? "bg-white/10 hover:bg-white/20" : "bg-red-600 hover:bg-red-500"} ${role === "student" && micsLocked ? "opacity-50" : ""}`}>
                {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </button>
              <button onClick={() => setChatOpen(true)} title={c.chat}
                className="relative inline-flex items-center gap-2 px-4 py-3 rounded-full text-sm font-bold bg-white/10 hover:bg-white/20 transition-colors lg:hidden">
                <MessageSquare className="w-5 h-5" /> {c.chat}
                {unread > 0 && (
                  <span className="absolute -top-1 -end-1 min-w-5 h-5 px-1 rounded-full bg-red-600 text-[10px] font-bold flex items-center justify-center">{unread}</span>
                )}
              </button>
              {role === "trainer" && (
                <>
                  <button
                    onClick={async () => {
                      const uid = (await supabase.auth.getUser()).data.user?.id;
                      const id = sectionId === "personal" && uid ? `trainer-${uid}` : sectionId;
                      const link = `${window.location.origin}/live/${id}`;
                      try { await navigator.clipboard.writeText(link); toast.success(lang === "en" ? "Session link copied" : "تم نسخ رابط الجلسة"); }
                      catch { window.prompt(lang === "en" ? "Copy the link" : "انسخ الرابط", link); }
                    }}
                    title={lang === "en" ? "Copy session link" : "نسخ رابط الجلسة"}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-full text-sm font-bold bg-white/10 hover:bg-white/20 transition-colors">
                    <Link2 className="w-4 h-4" /> {lang === "en" ? "Copy link" : "نسخ رابط الجلسة"}
                  </button>
                  <button onClick={muteEveryone} title={micsLocked ? c.allowMics : c.muteAll}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-full text-sm font-bold bg-white/10 hover:bg-white/20 transition-colors">
                    {micsLocked ? <><Mic className="w-4 h-4" /> {c.allowMics}</> : <><VolumeX className="w-4 h-4" /> {c.muteAll}</>}
                  </button>
                  <div className="relative">
                    <button onClick={toggleShare} title={sharing ? c.stopShare : c.shareScreen}
                      className={`p-3.5 rounded-full transition-colors ${sharing ? "bg-primary" : "bg-white/10 hover:bg-white/20"}`}>
                      <MonitorUp className="w-5 h-5" />
                    </button>
                    {shareMenu && !sharing && (
                      <div className="absolute bottom-full mb-2 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 w-52 rounded-xl bg-neutral-900 border border-white/10 shadow-xl p-1 z-20">
                        <button onClick={() => startShare("monitor")} className="w-full text-start px-3 py-2 rounded-lg text-sm hover:bg-white/10">
                          {lang === "en" ? "Entire screen" : "الشاشة كاملة"}
                        </button>
                        <button onClick={() => startShare("window")} className="w-full text-start px-3 py-2 rounded-lg text-sm hover:bg-white/10">
                          {lang === "en" ? "Window / app only" : "نافذة أو تطبيق فقط"}
                        </button>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={recording ? stopRecording : () => setConfirmRec(true)}
                    disabled={savingRec}
                    title={recording ? c.stopRec : c.startRec}
                    className={`inline-flex items-center gap-2 px-4 py-3 rounded-full text-sm font-bold transition-colors disabled:opacity-60 ${
                      recording ? "bg-red-600 hover:bg-red-500" : "bg-white/10 hover:bg-white/20"
                    }`}
                  >
                    {savingRec ? (
                      <><Upload className="w-4 h-4 animate-pulse" /> {c.recSaving}</>
                    ) : recording ? (
                      <><Square className="w-4 h-4 fill-current" /> {c.stopRec}</>
                    ) : (
                      <><Circle className="w-4 h-4 fill-red-500 text-red-500" /> {c.startRec}</>
                    )}
                  </button>
                </>
              )}
              <button onClick={endLive} title={c.leave} className="p-3.5 rounded-full bg-red-600 hover:bg-red-500 transition-colors">
                <PhoneOff className="w-5 h-5" />
              </button>
            </div>
          )}
        </main>

        {/* Chat sidebar */}
        <aside className={`${chatOpen ? "fixed inset-0 z-50 bg-black" : "hidden"} lg:static lg:flex lg:w-80 border-white/10 lg:border-s flex-col min-h-0 ${chatOpen ? "flex" : ""}`}>
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <h3 className="font-bold text-sm inline-flex items-center gap-2"><MessageSquare className="w-4 h-4" /> {c.chat}</h3>
            <button onClick={() => setChatOpen(false)} className="lg:hidden p-1"><X className="w-5 h-5" /></button>
          </div>
          <div className="px-4 py-2 border-b border-white/10 max-h-40 overflow-y-auto">
            <p className="text-[11px] font-bold text-white/60 mb-1 inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {c.participants} ({people.length})</p>
            <ul className="space-y-0.5">
              {people.map((p) => (
                <li key={p.id} className="text-xs flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {p.name}{p.me ? (lang === "en" ? " (you)" : " (أنت)") : ""}{p.mic ? <Mic className="inline w-3 h-3 ms-1 text-emerald-400" /> : <MicOff className="inline w-3 h-3 ms-1 text-white/30" />}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-2">
            {msgs.map((m) => (
              <div key={m.id} className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs ${m.mine ? "bg-primary text-white ms-auto" : "bg-white/10"}`}>
                <p className="font-bold text-[10px] opacity-70 mb-0.5 flex justify-between gap-2">
                  <span>{m.from}</span>
                  <span className="font-normal" dir="ltr">{new Date(m.ts).toLocaleTimeString(lang === "en" ? "en-GB" : "ar-SA", { hour: "2-digit", minute: "2-digit" })}</span>
                </p>
                <p className="break-words">{m.text}</p>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <div className="p-3 border-t border-white/10 flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendChat()}
              placeholder={c.chatPlaceholder}
              className="flex-1 bg-white/10 rounded-xl px-3 py-2 text-sm outline-none placeholder:text-white/40"
            />
            <button onClick={sendChat} className="p-2.5 rounded-xl bg-primary hover:bg-primary/90">
              <Send className="w-4 h-4" />
            </button>
          </div>
        </aside>
      </div>
      <AlertDialog open={confirmRec} onOpenChange={setConfirmRec}>
        <AlertDialogContent dir={lang === "en" ? "ltr" : "rtl"}>
          <AlertDialogHeader>
            <AlertDialogTitle>{lang === "en" ? "Start recording?" : "هل أنت متأكد من بدء التسجيل؟"}</AlertDialogTitle>
            <AlertDialogDescription>
              {lang === "en"
                ? "The whole lecture will be recorded: screen share, all voices and chat."
                : "سيتم تسجيل المحاضرة كاملة: مشاركة الشاشة وأصوات المشاركين والدردشة."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{lang === "en" ? "Cancel" : "إلغاء"}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setConfirmRec(false); startRecording(); }}>
              {lang === "en" ? "Yes, start" : "نعم، ابدأ التسجيل"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default LiveRoomPage;
