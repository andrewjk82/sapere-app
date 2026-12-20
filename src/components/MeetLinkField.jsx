import { useEffect, useState } from 'react';
import { doc, getDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { refreshOnlineLinks } from '../utils/onlineLesson';
import { meetLinkOf } from '../utils/meetLink';

// Teacher field for the Google Meet link of one student, or of every member of a group.
export default function MeetLinkField({ uids, label }) {
  const key = uids.join(',');
  const { user } = useAuth();
  const [value, setValue] = useState('');
  const [accounts, setAccounts] = useState(null);
  const [mixed, setMixed] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    let live = true;
    Promise.all(key.split(',').filter(Boolean).map((id) => getDoc(doc(db, 'users', id))))
      .then((snaps) => {
        if (!live) return;
        const found = snaps.filter((s) => s.exists());
        const links = [...new Set(found.map((s) => s.data().meetLink || ''))];
        setAccounts(found.map((s) => s.id));
        setMixed(links.length > 1);
        setValue(links.length === 1 ? links[0] : '');
      })
      .catch(() => { if (live) setStatus('Couldn’t load the link.'); });
    return () => { live = false; };
  }, [key]);

  const save = async () => {
    const link = meetLinkOf(value);
    if (value.trim() && !link) { setStatus('Use a meet.google.com link.'); return; }
    setStatus('Saving…');
    try {
      const batch = writeBatch(db);
      accounts.forEach((id) => batch.update(doc(db, 'users', id), { meetLink: link }));
      await batch.commit();
      setValue(link);
      setMixed(false);
      setStatus(link ? 'Saved' : 'Removed');
      await refreshOnlineLinks(user?.uid).catch(() => setStatus('Saved, but lessons already online kept the old link. Turn Online off and on.'));
    } catch {
      setStatus('Couldn’t save. Try again.');
    }
  };

  const noAccount = accounts && accounts.length === 0;
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <label style={{ fontSize: 12, fontWeight: 800, color: '#64748b' }}>{label || (uids.length > 1 ? 'Own Meet link for this group (blank = default link)' : 'Own Meet link (blank = default link)')}</label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input
          type="url"
          value={value}
          disabled={!accounts || noAccount}
          placeholder={mixed ? 'Members have different links' : 'https://meet.google.com/abc-defg-hij'}
          onChange={(e) => { setValue(e.target.value); setStatus(''); }}
          style={{ flex: '1 1 220px', minWidth: 0, padding: '9px 12px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 14 }}
        />
        <button type="button" onClick={save} disabled={!accounts || noAccount || (mixed && !value.trim())} style={{ padding: '9px 16px', borderRadius: 10, border: 0, background: '#6366f1', color: 'white', fontWeight: 800, cursor: 'pointer' }}>Save</button>
      </div>
      <span role="status" style={{ fontSize: 12, color: '#64748b' }}>
        {noAccount ? 'No student account to show the button to.' : status}
        {!status && accounts && accounts.length > 0 && accounts.length < uids.length ? `${uids.length - accounts.length} member(s) have no account.` : ''}
      </span>
    </div>
  );
}
