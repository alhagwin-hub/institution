// Audio + screen-share only lecture: camera starts off and its button is removed.
const TOOLBAR = ["microphone", "desktop", "chat", "raisehand", "participants-pane", "tileview", "fullscreen", "settings", "hangup"];

export const withLectureConfig = (url: string) => {
  if (!/^https:\/\/meet\.jit\.si\//i.test(url)) return url;
  const base = url.split("#")[0];
  const cfg = [
    "config.startWithVideoMuted=true",
    "config.startAudioOnly=true",
    `config.toolbarButtons=${encodeURIComponent(JSON.stringify(TOOLBAR))}`,
    "config.prejoinConfig.hideDisplayName=false",
  ].join("&");
  return `${base}#${cfg}`;
};
