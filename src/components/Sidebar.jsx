import React, { useEffect, useMemo, useState } from 'react';
import '../utils/clayStyle';
import './clay-sidebar.css';
import './sidebar-dock.css';
import Brand from './Brand';
import {
  LayoutDashboard,
  Presentation,
  Users,
  Calendar,
  BookOpen,
  Settings,
  LogOut,
  ShieldCheck,
  Trophy,
  Inbox,
  BookMarked,
  Bell,
  GraduationCap,
  Award,
  FileText,
  Timer,
  Clock,
  Shuffle,
  ListChecks,
  Target,
  MoreHorizontal,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useAdminFeed } from '../context/AdminFeedContext';
import { useProfile } from '../context/ProfileContext';
import { hubExamsFor, HUB_PAGES } from '../utils/examHub';
import Face from './hero/Face';
import { CURRENT_APP_VERSION } from '../constants/appVersion';

const SidebarItem = ({ icon: Icon, label, active, onClick, disabled, badge }) => (
  <button 
    onClick={disabled ? undefined : onClick}
    className={`app-sidebar__item ${active ? 'is-active' : ''} ${disabled ? 'is-disabled' : ''}`}
    title={label}
    aria-label={label}
    style={{ 
      opacity: disabled ? 0.5 : 1, 
      cursor: disabled ? 'not-allowed' : 'pointer',
      pointerEvents: disabled ? 'none' : 'auto',
      position: 'relative'
    }}
  >
    <div className="app-sidebar__item-inner">
      <Icon size={20} />
      <span>{label}</span>
    </div>
    {badge > 0 && (
      <span style={{
        background: '#ef4444',
        color: 'white',
        fontSize: '0.75rem',
        fontWeight: 'bold',
        padding: '2px 8px',
        borderRadius: '12px',
        marginLeft: 'auto'
      }}>
        {badge}
      </span>
    )}
  </button>
);

// The teacher's menu, in the order and groups it is shown everywhere: left menu on wide screens; on a tablet held upright and
// on a phone the first group is the bottom bar and the rest sits behind More.
const TEACHER_MENU = [
  { title: 'Every day', items: [
    { tab: 'Dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    { tab: 'Class', label: 'Class', Icon: Presentation },
    { tab: 'Students', label: 'Students', Icon: Users },
    { tab: 'Schedule', label: 'Schedule', Icon: Calendar },
    { tab: 'Reports', label: 'Reports & Review', short: 'Reports', Icon: Inbox },
  ] },
  { title: 'Materials', items: [
    { tab: 'Curriculum', label: 'Curriculum', short: 'Curriculum', Icon: BookOpen },
    { tab: 'Library', label: 'Library', short: 'Library', Icon: BookMarked },
  ] },
  { title: 'More', items: [
    { tab: 'TimesTableSprint', label: 'Daily Sprint', short: 'Sprint', Icon: Timer },
    { tab: 'DnaWarmupReview', label: 'DNA Warmup', short: 'Warmup', Icon: Shuffle },
    { tab: 'QuestionPreStepsReview', label: 'Question Pre-Steps', short: 'Pre-Steps', Icon: ListChecks },
    { tab: 'Settings', label: 'Settings', short: 'Settings', Icon: Settings },
  ] },
];

// Phone menu for students: a floating pill dock with 4 main pages + More (sheet with everything else).
const PhoneDock = ({ activeTab, setActiveTab, isLocked, profile, onShowLeaderboard, onShowNotifs, unreadCount, logout, teacher = false, reviewCount = 0 }) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const main = teacher ? TEACHER_MENU[0].items : [
    { tab: 'Dashboard', label: 'Home', Icon: LayoutDashboard },
    { tab: 'Challenge', label: 'Study', Icon: Trophy },
    { tab: 'TimesTableSprint', label: 'Sprint', Icon: Timer },
    { tab: 'StudyTimer', label: 'Planner', Icon: Clock },
  ];
  const more = teacher ? [...TEACHER_MENU[1].items, ...TEACHER_MENU[2].items] : [
    { tab: 'Schedule', label: 'Schedule', Icon: Calendar },
    ...(profile?.examPrepEnabled === true ? [{ tab: 'ExamPrep', label: 'Exam Prep', Icon: GraduationCap }] : []),
    ...hubExamsFor(profile).map((examId) => ({ tab: HUB_PAGES[examId].tab, label: HUB_PAGES[examId].label, Icon: examId === 'sch-acer' ? Award : Target })),
    { tab: 'Curriculum', label: 'Curriculum', Icon: BookOpen },
    { tab: 'Library', label: 'Library', Icon: BookMarked },
    { tab: 'Settings', label: 'Settings', Icon: Settings },
  ];
  const mainTabs = main.map((m) => m.tab);
  const moreActive = !mainTabs.includes(activeTab);
  const go = (tab) => { setMoreOpen(false); if (!isLocked || tab === activeTab) setActiveTab(tab); };
  return (
    <>
      <nav className="phone-dock" aria-label="Main menu">
        {main.map(({ tab, label, short, Icon }) => (
          <button key={tab} type="button" aria-label={label} title={label} disabled={isLocked && activeTab !== tab}
            className={`phone-dock__item${activeTab === tab ? ' is-active' : ''}`} onClick={() => go(tab)}>
            <Icon size={22} />{activeTab === tab && <span>{short || label}</span>}
            {tab === 'Reports' && reviewCount > 0 && <b className="phone-dock__badge">{reviewCount}</b>}
          </button>
        ))}
        <button type="button" aria-label="More" title="More" className={`phone-dock__item${moreActive || moreOpen ? ' is-active' : ''}`} onClick={() => setMoreOpen((o) => !o)}>
          <MoreHorizontal size={22} />{(moreActive || moreOpen) && <span>{(!moreOpen && teacher && more.find((m) => m.tab === activeTab)?.short) || 'More'}</span>}
        </button>
      </nav>
      {moreOpen && (
        <>
          <div className="phone-sheet__backdrop" onClick={() => setMoreOpen(false)} />
          <div className="phone-sheet" role="dialog" aria-label="More">
            <div className="phone-sheet__grip" />
            <b className="phone-sheet__title">More</b>
            <div className="phone-sheet__grid">
              {more.map(({ tab, label, Icon }) => (
                <button key={tab} type="button" className={`phone-sheet__item${activeTab === tab ? ' is-active' : ''}`} onClick={() => go(tab)}>
                  <Icon size={24} /><span>{label}</span>
                </button>
              ))}
            </div>
            <div className="phone-sheet__row">
              {onShowLeaderboard && <button type="button" onClick={() => { setMoreOpen(false); onShowLeaderboard(); }}><Trophy size={18} /> Leaderboard</button>}
              {onShowNotifs && <button type="button" onClick={() => { setMoreOpen(false); onShowNotifs(); }}><Bell size={18} /> Notifications{unreadCount > 0 ? ` (${unreadCount})` : ''}</button>}
              <button type="button" onClick={logout}><LogOut size={18} /> Sign out</button>
            </div>
          </div>
        </>
      )}
    </>
  );
};

const useMediaQuery = (query) => {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    if (mq.addEventListener) mq.addEventListener('change', update); else mq.addListener(update);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', update); else mq.removeListener(update);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, [query]);
  return matches;
};

const Sidebar = ({ activeTab, setActiveTab, isLocked, onShowLeaderboard, onShowNotifs, unreadCount = 0 }) => {
  const { user, isAdmin, logout } = useAuth();
  const { gradingCount, reportCount } = useAdminFeed();
  const { profile } = useProfile();
  // Same source of truth as the CSS media queries (window.innerWidth can disagree with them on iPad Safari, which drew
  // the phone dock without its max-width:720px styles).
  const isMobile = useMediaQuery('(max-width: 1024px)');
  const isPhone = useMediaQuery('(max-width: 720px)');
  const isUpright = useMediaQuery('(max-width: 920px)');
  // The student dock: tell the page CSS (no :has(), which some iPad/Safari versions ignore).
  useEffect(() => {
    document.documentElement.classList.toggle('has-dock', !isAdmin);
    document.documentElement.classList.toggle('is-teacher', !!isAdmin);
    return () => document.documentElement.classList.remove('has-dock', 'is-teacher');
  }, [isAdmin]);

  // Profile + admin badge counts both come from shared context providers
  // (ProfileContext / AdminFeedContext) — no per-component listeners.

  const fallbackUrl = useMemo(() => {
    if (user?.photoURL) return user.photoURL;
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user?.uid || 'sapere')}`;
  }, [user?.photoURL, user?.uid]);

  const avatarUrl = profile?.avatarUrl || (profile?.avatarStyle && profile?.avatarSeed
    ? `https://api.dicebear.com/7.x/${profile.avatarStyle}/svg?seed=${encodeURIComponent(profile.avatarSeed)}`
    : fallbackUrl);

  if (!isAdmin && isPhone) {
    return <PhoneDock activeTab={activeTab} setActiveTab={setActiveTab} isLocked={isLocked} profile={profile} onShowLeaderboard={onShowLeaderboard} onShowNotifs={onShowNotifs} unreadCount={unreadCount} logout={logout} />;
  }

  if (isAdmin && isUpright) {
    return <PhoneDock teacher reviewCount={reportCount + gradingCount} activeTab={activeTab} setActiveTab={setActiveTab} isLocked={isLocked} onShowNotifs={onShowNotifs} unreadCount={unreadCount} logout={logout} />;
  }

  return (
    <aside className={`app-sidebar${isAdmin ? '' : ' app-sidebar--dock'}`}>
      <motion.div 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="app-sidebar__brand"
      >
        <div className="app-sidebar__logo">
          <img src="/logo.png?v=4" alt="Secret Study Logo" />
        </div>
        <div>
          <h1>SECRET<br />STUDY</h1>
        </div>
      </motion.div>

      {!isAdmin && <Brand className="brand--dock" />}
      {/* Students' bottom dock: their avatar at the left end (opens the hero page). CSS shows it only in the dock. */}
      {!isAdmin && (
        <button type="button" className="app-sidebar__dock-avatar" aria-label="My avatar" title="My avatar"
          disabled={isLocked} onClick={() => window.dispatchEvent(new Event('sapere:open-hero'))}>
          <Face photo={profile?.dreamImageUrl} hero={profile?.avatar} />
        </button>
      )}

      <nav className="app-sidebar__nav">
        {isAdmin ? TEACHER_MENU.map((group) => (
          <div key={group.title} className="app-sidebar__group" role="group" aria-label={group.title}>
            <p className="app-sidebar__group-title">{group.title}</p>
            {group.items.map(({ tab, label, Icon }) => (
              <SidebarItem key={tab} icon={Icon} label={label} active={activeTab === tab} onClick={() => setActiveTab(tab)} disabled={isLocked && activeTab !== tab}
                badge={tab === 'Reports' ? reportCount + gradingCount : undefined} />
            ))}
          </div>
        )) : (<>
        <SidebarItem icon={LayoutDashboard} label="Dashboard" active={activeTab === 'Dashboard'} onClick={() => setActiveTab('Dashboard')} disabled={isLocked} />
        <SidebarItem icon={Calendar} label="Schedule" active={activeTab === 'Schedule'} onClick={() => setActiveTab('Schedule')} disabled={isLocked} />
        <SidebarItem icon={Trophy} label="Daily Study" active={activeTab === 'Challenge'} onClick={() => setActiveTab('Challenge')} disabled={isLocked && activeTab !== 'Challenge'} />
        {/* Student-facing name for the Times Table Sprint tab (renamed from
            "Times Table", 2026-10). */}
        <SidebarItem icon={Timer} label="Daily Sprint" active={activeTab === 'TimesTableSprint'} onClick={() => setActiveTab('TimesTableSprint')} disabled={isLocked && activeTab !== 'TimesTableSprint'} />

        <SidebarItem icon={Clock} label="Study Planner" active={activeTab === 'StudyTimer'} onClick={() => setActiveTab('StudyTimer')} disabled={isLocked} />

        {profile?.examPrepEnabled === true && (
          <SidebarItem icon={GraduationCap} label="Exam Prep" active={activeTab === 'ExamPrep'} onClick={() => setActiveTab('ExamPrep')} disabled={isLocked} />
        )}
        {/* OC, Selective and Scholarship (ACER) are separate pages: a student sees one item per exam the teacher ticked. */}
        {hubExamsFor(profile).map((examId) => (
          <SidebarItem key={examId} icon={examId === 'sch-acer' ? Award : Target} label={HUB_PAGES[examId].label} active={activeTab === HUB_PAGES[examId].tab} onClick={() => setActiveTab(HUB_PAGES[examId].tab)} disabled={isLocked} />
        ))}
        <SidebarItem icon={BookOpen} label="Curriculum" active={activeTab === 'Curriculum'} onClick={() => setActiveTab('Curriculum')} disabled={isLocked} />
        <SidebarItem icon={BookMarked} label="Library" active={activeTab === 'Library'} onClick={() => setActiveTab('Library')} disabled={isLocked} />
        <SidebarItem icon={Settings} label="Settings" active={activeTab === 'Settings'} onClick={() => setActiveTab('Settings')} disabled={isLocked} />
        </>)}
      </nav>

      <div className="app-sidebar__footer">
        {/* Quick-action icon row: Leaderboard, Notifications, Logout */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          gap: '4px',
          padding: '8px 4px',
          marginBottom: '8px',
          borderRadius: '12px',
          border: '1px solid #e5e7eb',
        }}>
          {!isAdmin && onShowLeaderboard && (
            <button
              onClick={onShowLeaderboard}
              title="Leaderboard"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '38px', height: '38px', borderRadius: '10px', transition: 'background 0.2s' }}
              onMouseOver={e => e.currentTarget.style.background = 'rgba(99,102,241,0.08)'}
              onMouseOut={e => e.currentTarget.style.background = 'none'}
            >
              <Trophy size={18} />
            </button>
          )}
          {onShowNotifs && (
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onShowNotifs(); }}
              title="Notifications"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '38px', height: '38px', borderRadius: '10px', position: 'relative', transition: 'background 0.2s' }}
              onMouseOver={e => e.currentTarget.style.background = 'rgba(99,102,241,0.08)'}
              onMouseOut={e => e.currentTarget.style.background = 'none'}
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span style={{ position: 'absolute', top: '6px', right: '6px', width: '8px', height: '8px', background: '#ef4444', borderRadius: '50%', border: '1.5px solid white' }} />
              )}
            </button>
          )}
          <button
            onClick={logout}
            title="Sign Out"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '38px', height: '38px', borderRadius: '10px', transition: 'background 0.2s' }}
            onMouseOver={e => e.currentTarget.style.background = 'rgba(99,102,241,0.08)'}
            onMouseOut={e => e.currentTarget.style.background = 'none'}
          >
            <LogOut size={18} />
          </button>
        </div>

        {/* Profile card — only on desktop (>920px sidebar layout) */}
        {!isMobile && (
          <div className="app-panel app-sidebar__profile" style={{
            padding: '12px',
            background: '#fff',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            boxShadow: 'none',
            marginBottom: '10px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                className={`app-avatar${isAdmin ? '' : ' clickable-avatar'}`}
                onClick={isAdmin ? undefined : () => window.dispatchEvent(new Event('sapere:open-hero'))}
                role={isAdmin ? undefined : 'button'}
                tabIndex={isAdmin ? undefined : 0}
                style={{ width: '42px', height: '42px', border: '2px solid #fff', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}
              >
                {isAdmin ? <img src={avatarUrl} alt="Avatar" /> : <Face photo={profile?.dreamImageUrl} hero={profile?.avatar} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#1e1b4b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {profile?.firstName || user?.displayName?.split(' ')[0] || 'User'}
                </div>
                <div style={{ fontSize: '0.65rem', color: '#8b5cf6', fontWeight: 700 }}>
                  {isAdmin ? 'Academic Admin' : (profile?.year || 'Student')}
                </div>
              </div>
            </div>
          </div>
        )}

        <div style={{ textAlign: 'center', fontSize: '0.65rem', fontWeight: 800, color: '#8b5cf6', opacity: 0.5, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          v{CURRENT_APP_VERSION}
        </div>
      </div>

    </aside>
  );
};

export default Sidebar;
