// Photos of a student's working (grading_queue) or of a reported question (reports) are kept in a small side doc,
// {collection}/{id}/media/images, not in the item itself. The teacher app listens to the open items live, and a live
// listener downloads each whole doc again every time the app opens — with the photos inside, that was most of the
// Firestore data-transfer bill. Now the list carries text only and a photo is read when the teacher opens the item.
// Items written before this change still hold their photos inline; every reader below handles both.
import { useEffect, useState } from 'react';
import { doc, getDoc, setDoc, writeBatch, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

const MEDIA_FIELDS = {
  grading_queue: ['answerImages', 'answerImage'],
  reports: ['workingOutPages', 'sketchDataUrl', 'workingOut'],
};
const hasImage = (v) => (Array.isArray(v) ? v.some(Boolean) : Boolean(v));
export const mediaRef = (col, id) => doc(db, col, id, 'media', 'images');

// { light, media }: media is null when there is no photo (nothing extra is written then).
export const splitMedia = (col, data) => {
  const light = { ...data };
  const media = {};
  for (const f of MEDIA_FIELDS[col]) {
    if (hasImage(data[f])) media[f] = data[f];
    if (f in light) light[f] = Array.isArray(data[f]) ? [] : null;
  }
  if (!Object.keys(media).length) return { light: data, media: null };
  light.mediaSplit = true;
  return { light, media };
};

// One atomic write: the item never appears without its photos. Returns the commit promise.
export const writeWithMedia = (col, ref, data) => {
  const { light, media } = splitMedia(col, data);
  if (!media) return setDoc(ref, light);
  const batch = writeBatch(db);
  batch.set(ref, light);
  batch.set(mediaRef(col, ref.id), media);
  return batch.commit();
};

const cache = new Map();   // `${col}/${id}` → media (a photo is read once per app session)
export const loadMedia = async (col, item) => {
  if (!item?.mediaSplit || !item.id) return item;
  const key = `${col}/${item.id}`;
  if (!cache.has(key)) {
    const p = getDoc(mediaRef(col, item.id)).then((s) => (s.exists() ? s.data() : {}));
    cache.set(key, p);
    p.catch(() => cache.delete(key));
  }
  try {
    return { ...item, ...pick(await cache.get(key), col) };
  } catch {
    return item;
  }
};

export const deleteMedia = (col, item) => (item?.mediaSplit && item.id ? deleteDoc(mediaRef(col, item.id)).catch(() => {}) : Promise.resolve());

// The item with its photos once they arrive (the text shows straight away).
export const useWithMedia = (col, item) => {
  const [loaded, setLoaded] = useState(null);
  useEffect(() => {
    if (!item?.mediaSplit) return undefined;
    let live = true;
    loadMedia(col, item).then((full) => { if (live) setLoaded(full); });
    return () => { live = false; };
  }, [col, item]);
  return item?.mediaSplit && loaded?.id === item.id ? { ...item, ...pick(loaded, col) } : item;
};

// Same for a whole list (Reports & Review, which shows every pending item's photos).
export const useListWithMedia = (col, items) => {
  const [loaded, setLoaded] = useState({});
  useEffect(() => {
    let live = true;
    (items || []).filter((i) => i?.mediaSplit && !loaded[i.id]).forEach((i) => {
      loadMedia(col, i).then((full) => { if (live) setLoaded((m) => ({ ...m, [i.id]: pick(full, col) })); });
    });
    return () => { live = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [col, items]);
  return (items || []).map((i) => (i?.mediaSplit && loaded[i.id] ? { ...i, ...loaded[i.id] } : i));
};

const pick = (full, col) => Object.fromEntries(MEDIA_FIELDS[col].filter((f) => full && f in full).map((f) => [f, full[f]]));
