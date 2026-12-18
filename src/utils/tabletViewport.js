// Tablets (iPad, Android tablets) draw the same layout as a big screen, scaled down to fit; phones keep their own.
// The browser does the scaling: the page is laid out 1100 CSS px wide, so every media query and every width check in
// the app sees a desktop screen, and touch and pen positions stay correct.
export const TABLET_LAYOUT_WIDTH = 1100;
const TABLET_MIN_SHORT_SIDE = 700;   // the smallest iPad (mini) is 744; the biggest phone is under 480

/** The viewport content for this device, or null to leave the normal one (phones, computers, screens already wide enough). */
export const viewportContent = ({ screenWidth, screenHeight, landscape, touchPoints }) => {
  const short = Math.min(screenWidth, screenHeight);
  if (!(touchPoints > 1) || short < TABLET_MIN_SHORT_SIDE) return null;
  const deviceWidth = landscape ? Math.max(screenWidth, screenHeight) : short;
  return deviceWidth >= TABLET_LAYOUT_WIDTH ? null : `width=${TABLET_LAYOUT_WIDTH}, initial-scale=${(deviceWidth / TABLET_LAYOUT_WIDTH).toFixed(4)}, maximum-scale=${(deviceWidth / TABLET_LAYOUT_WIDTH).toFixed(4)}, minimum-scale=${(deviceWidth / TABLET_LAYOUT_WIDTH).toFixed(4)}, user-scalable=no`;
};

export const applyTabletViewport = () => {
  if (typeof window === 'undefined') return;
  const meta = document.querySelector('meta[name="viewport"]');
  if (!meta) return;
  const normal = meta.getAttribute('content');
  const apply = () => {
    const content = viewportContent({
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
      landscape: window.matchMedia('(orientation: landscape)').matches,
      touchPoints: navigator.maxTouchPoints || 0,
    });
    meta.setAttribute('content', content || normal);
  };
  apply();
  window.addEventListener('orientationchange', apply);
};
