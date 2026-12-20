// This page's address with one fresh `_cb`, replacing any already there, so reloads don't pile them up.
export const freshUrl = () => {
  const url = new URL(window.location.href);
  url.searchParams.set('_cb', Date.now());
  return url.href;
};
