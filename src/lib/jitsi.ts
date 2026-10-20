// Audio + screen-share only lecture: camera starts off and its button is removed.
const TRAINER_TOOLBAR = ["microphone", "desktop", "chat", "raisehand", "participants-pane", "tileview", "fullscreen", "settings", "hangup"];
// Students may only toggle their own mic (and leave).
const STUDENT_TOOLBAR = ["microphone", "hangup"];

export const withLectureConfig = (url: string, role: "trainer" | "student" = "student") => {
  const TOOLBAR = role === "trainer" ? TRAINER_TOOLBAR : STUDENT_TOOLBAR;
  if (!/^https:\/\/meet\.jit\.si\//i.test(url)) return url;
  const base = url.split("#")[0];
  const cfg = [
    "config.startWithVideoMuted=true",
    "config.startAudioOnly=true",
    `config.toolbarButtons=${encodeURIComponent(JSON.stringify(TOOLBAR))}`,
    "config.prejoinConfig.hideDisplayName=false",
    ...(role === "student" ? ["config.disableRemoteMute=true", "config.remoteVideoMenu.disabled=true", "config.disableSelfViewSettings=true", "interfaceConfig.SETTINGS_SECTIONS=[]"] : []),
  ].join("&");
  return `${base}#${cfg}`;
};
