// Audio + screen-share only lecture: camera starts off and its button is removed.
const TRAINER_TOOLBAR = ["microphone", "desktop", "chat", "raisehand", "participants-pane", "tileview", "fullscreen", "settings", "hangup"];
// Students can toggle their own mic, use lecture chat, and leave.
const STUDENT_TOOLBAR = ["microphone", "chat", "hangup"];

export const withLectureConfig = (url: string, role: "trainer" | "student" = "student", name?: string | null) => {
  const TOOLBAR = role === "trainer" ? TRAINER_TOOLBAR : STUDENT_TOOLBAR;
  if (!/^https:\/\/meet\.jit\.si\//i.test(url)) return url;
  const base = url.split("#")[0];
  const cfg = [
    // Keep mobile users in the browser instead of opening an uninstalled app.
    "config.disableDeepLinking=true",
    "config.deeplinking.disabled=true",
    "config.startWithVideoMuted=true",
    // Do not use startAudioOnly: it blocks receiving the trainer screen share.
    `config.toolbarButtons=${encodeURIComponent(JSON.stringify(TOOLBAR))}`,
    // Students get the join screen: its click lets the phone play lecture audio.
    `config.prejoinConfig.enabled=${role === "student"}`,
    "config.readOnlyName=true",
    // Lighter media on weak/filtered networks: low screen-share frame rate and resolution, fewer streams.
    "config.desktopSharingFrameRate.min=2",
    "config.desktopSharingFrameRate.max=5",
    "config.resolution=360",
    "config.constraints.video.height.ideal=360",
    "config.constraints.video.height.max=480",
    "config.enableLayerSuspension=true",
    "config.channelLastN=2",
    "config.disableAudioLevels=true",
    "config.enableNoisyMicDetection=false",
    "config.p2p.enabled=false",
    `config.subject=${encodeURIComponent(JSON.stringify("الانضمام للمحاضرة"))}`,
    `config.localSubject=${encodeURIComponent(JSON.stringify("الانضمام للمحاضرة"))}`,
    ...(name ? [`userInfo.displayName=${encodeURIComponent(JSON.stringify(name))}`] : []),
    // Students join muted so many open mics don't cause echo/noise over the trainer.
    ...(role === "student" ? ["config.startWithAudioMuted=true", "config.disableRemoteMute=true", "config.remoteVideoMenu.disabled=true", "config.disableSelfViewSettings=true", "interfaceConfig.SETTINGS_SECTIONS=[]"] : []),
  ].join("&");
  return `${base}#${cfg}`;
};

// Site profile name used as the fixed, read-only name inside the lecture.
export const getLectureName = async (supabase: any): Promise<string | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("full_name, full_name_ar").eq("user_id", user.id).maybeSingle();
  return (data?.full_name_ar || data?.full_name || "").trim() || null;
};
