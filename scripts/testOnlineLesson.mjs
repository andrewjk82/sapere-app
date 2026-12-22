// When does a student see the Join button, and with which link?
import assert from 'node:assert/strict';
import { isOnlineFor, joinLinkFor, roomFor } from '../src/utils/meetLink.js';

const A = 'https://meet.google.com/aaa-bbbb-ccc'; const D = 'https://meet.google.com/ddd-eeee-fff';
const now = Date.parse('2026-12-22T09:00:00Z'); const h = 3600000;
const L = (hours, s = {}) => ({ at: now + hours * h, s });
const always = { alwaysOnline: true, onlineLink: D };

assert.equal(joinLinkFor([L(1)], {}, now), '', 'not online: no button');
assert.equal(joinLinkFor([L(1, { online: true, meetLink: A })], {}, now), A);
assert.equal(joinLinkFor([L(1)], always, now), D, 'always online: no press needed');
assert.equal(joinLinkFor([L(-0.1), L(168)], always, now), D, 'lesson has just started');
assert.equal(joinLinkFor([L(1, { online: false, meetLink: '' })], always, now), '', 'one in-person lesson');
assert.equal(joinLinkFor([L(1, { online: true, meetLink: A })], always, now), A, "the lesson's own link wins");
assert.equal(joinLinkFor([L(1, { attendance: 'cancelled' })], always, now), '');
assert.equal(joinLinkFor([L(-4)], always, now), '', 'over: gone after 3 hours');
assert.equal(joinLinkFor([L(-1), L(1, { online: true, meetLink: A })], {}, now), A);
assert.equal(joinLinkFor([], always, now), ''); assert.equal(joinLinkFor([L(1)], null, now), '');
assert.equal(joinLinkFor([L(1)], { alwaysOnline: true, onlineLink: 'https://evil.example/x' }, now), '', 'Meet links only');
assert.equal(isOnlineFor({ online: false }, always), false); assert.equal(isOnlineFor({}, undefined), false);
// Teacher's Start meeting opens the same room the student joins.
for (const [s, acc] of [[{}, always], [{ online: true, meetLink: A }, {}], [{ online: true, meetLink: A }, always], [{ online: false }, always], [{}, {}]]) {
  assert.equal(roomFor(s, acc), joinLinkFor([L(1, s)], acc, now));
}
console.log('online lesson: all checks passed');
