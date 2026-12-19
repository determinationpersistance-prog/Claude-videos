/**
 * Combined TikTok + Instagram Reels safe zone on a 1080x1920 canvas.
 * Strictest of both platforms: top bar (TikTok "Following/For You", IG "Reels"),
 * right action rail (like/comment/share), bottom caption + username + music.
 */
export const W = 1080;
export const H = 1920;
export const SAFE = { top: 220, bottom: 420, left: 60, right: 140 };
export const SAFE_BOX = {
  x: SAFE.left, y: SAFE.top,
  w: W - SAFE.left - SAFE.right, // 880
  h: H - SAFE.top - SAFE.bottom, // 1280
};
/** Horizontal centre of the safe box (not the frame), so text avoids the right rail. */
export const SAFE_CX = SAFE.left + SAFE_BOX.w / 2; // 500
export const CAPTION_BOTTOM = H - SAFE.bottom - 60; // caption block baseline
export const ACCENT = "#FFD60A";
export const ACCENT2 = "#00E5FF";
