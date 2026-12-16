const key = 'learnvanta:guest-progress';
export function guestHistory() {
  try {
    const rows = JSON.parse(localStorage.getItem(key));
    return Array.isArray(rows) ? rows.filter(item => item?.videoId) : [];
  } catch { return []; }
}
export function remember(videoId, currentTime, duration) {
  const position = {videoId, currentTime, duration, progress:Math.floor(currentTime/duration*100)};
  const rows = [position,...guestHistory().filter(item=>item.videoId!==videoId)].slice(0,50);
  try {localStorage.setItem(key,JSON.stringify(rows));return true;} catch {return false;}
}
