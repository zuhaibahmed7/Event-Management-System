import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Calendar,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronDown,
  Clock,
  Compass,
  GraduationCap,
  Home,
  Info,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  Ticket,
  UserCheck,
  UserCog,
  UserPlus,
  X,
} from 'lucide-react';
import { BRAND, DEMO_PRESETS, USER_ROLES } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Avatar } from '../ui/BasicPrimitives.jsx';
import { BrandLogo } from '../ui/BrandLogo.jsx';

function getRoleMeta(user, isGuest) {
  if (isGuest || !user) {
    return {
      label: 'Guest',
      badgeTone: 'neutral',
      dashboardHome: '/login',
      profilePath: '/login',
      notifTarget: '/login',
    };
  }
  if (user.role === USER_ROLES.ADMIN) {
    return {
      label: 'Admin',
      badgeTone: 'info',
      dashboardHome: '/admin',
      profilePath: '/admin/profile',
      notifTarget: '/admin/approvals',
    };
  }
  if (user.role === USER_ROLES.ORGANIZER) {
    return {
      label: user.organizerApproved ? 'Organizer' : 'Pending Org',
      badgeTone: user.organizerApproved ? 'success' : 'warning',
      dashboardHome: '/organizer',
      profilePath: '/organizer/profile',
      notifTarget: '/organizer',
    };
  }
  return {
    label: 'Attendee',
    badgeTone: 'success',
    dashboardHome: '/attendee',
    profilePath: '/attendee/profile',
    notifTarget: '/attendee/notifications',
  };
}

function getRoleNavLinks(user, isGuest, location) {
  const currentViewParam = new URLSearchParams(location.search).get('view');
  const path = location.pathname;

  const homeLink = {
    label: 'Home',
    to: '/',
    icon: Home,
    isActive: () => path === '/',
  };

  if (isGuest || !user) {
    return [
      homeLink,
      {
        label: 'Browse Events',
        to: '/events',
        icon: Compass,
        isActive: () => path.startsWith('/events') && currentViewParam !== 'map',
      },
      {
        label: 'Campus Map',
        to: '/events?view=map',
        icon: MapPin,
        isActive: () => path === '/events' && currentViewParam === 'map',
      },
      {
        label: 'About',
        to: '/about',
        icon: Info,
        isActive: () => path.startsWith('/about'),
      },
    ];
  }

  if (user.role === USER_ROLES.ATTENDEE) {
    return [
      homeLink,
      {
        label: 'Browse Events',
        to: '/attendee/browse',
        icon: Compass,
        isActive: () =>
          path === '/attendee/browse' ||
          (path.startsWith('/events') && currentViewParam !== 'map'),
      },
      {
        label: 'Registrations',
        to: '/attendee/registrations',
        icon: Ticket,
        isActive: () => path.startsWith('/attendee/registrations'),
      },
      {
        label: 'Dashboard',
        to: '/attendee',
        icon: LayoutDashboard,
        isActive: () =>
          path === '/attendee' || path.startsWith('/attendee/notifications'),
      },
      {
        label: 'Profile',
        to: '/attendee/profile',
        icon: UserCog,
        isActive: () => path === '/attendee/profile',
      },
    ];
  }

  if (user.role === USER_ROLES.ORGANIZER) {
    if (!user.organizerApproved) {
      return [
        homeLink,
        {
          label: 'Browse Events',
          to: '/events',
          icon: Compass,
          isActive: () => path.startsWith('/events'),
        },
        {
          label: 'Approval Status',
          to: '/organizer',
          icon: Clock,
          isActive: () => path === '/organizer',
        },
        {
          label: 'Profile',
          to: '/organizer/profile',
          icon: UserCog,
          isActive: () => path === '/organizer/profile',
        },
      ];
    }

    return [
      homeLink,
      {
        label: 'Browse Events',
        to: '/events',
        icon: Compass,
        isActive: () => path.startsWith('/events'),
      },
      {
        label: 'My Events',
        to: '/organizer/events',
        icon: CalendarDays,
        isActive: () => path.startsWith('/organizer/events'),
      },
      {
        label: 'Dashboard',
        to: '/organizer',
        icon: LayoutDashboard,
        isActive: () =>
          path === '/organizer' ||
          path.startsWith('/organizer/registrations') ||
          path.startsWith('/organizer/attendance') ||
          path.startsWith('/organizer/reports') ||
          path.startsWith('/organizer/analytics'),
      },
      {
        label: 'Profile',
        to: '/organizer/profile',
        icon: UserCog,
        isActive: () => path === '/organizer/profile',
      },
    ];
  }

  if (user.role === USER_ROLES.ADMIN) {
    return [
      homeLink,
      {
        label: 'Browse Events',
        to: '/events',
        icon: Compass,
        isActive: () => path.startsWith('/events'),
      },
      {
        label: 'Approvals',
        to: '/admin/approvals',
        icon: ShieldCheck,
        isActive: () => path.startsWith('/admin/approvals'),
      },
      {
        label: 'Dashboard',
        to: '/admin',
        icon: LayoutDashboard,
        isActive: () =>
          path === '/admin' ||
          (path.startsWith('/admin/') &&
            !path.startsWith('/admin/approvals') &&
            !path.startsWith('/admin/profile')),
      },
      {
        label: 'Profile',
        to: '/admin/profile',
        icon: UserCog,
        isActive: () => path === '/admin/profile',
      },
    ];
  }

  return [homeLink];
}

export function Navbar() {
  const { user, isGuest, logout, switchDemoRole } = useAuth();
  const { unreadCount } = useNotifications();
  const { isLight, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setDrawerOpen(false);
  }, [location.pathname]);

  const roleMeta = useMemo(() => getRoleMeta(user, isGuest), [user, isGuest]);
  const navLinks = useMemo(
    () => getRoleNavLinks(user, isGuest, location),
    [user, isGuest, location]
  );

  const activePresetKey = isGuest
    ? 'guest'
    : user.role === USER_ROLES.ORGANIZER && !user.organizerApproved
      ? 'pending-organizer'
      : user.role;

  const handleRoleSwitch = async (preset) => {
    const switched = await switchDemoRole(preset.key);
    setMenuOpen(false);
    setDrawerOpen(false);
    showToast({
      title: `Switched to ${preset.label}`,
      description: preset.description,
      type: 'info',
    });
    if (switched.role === USER_ROLES.ADMIN) navigate('/admin');
    else if (switched.role === USER_ROLES.ORGANIZER) navigate('/organizer');
    else if (switched.role === USER_ROLES.ATTENDEE) navigate('/attendee');
    else navigate('/');
  };

  const handleSignOut = () => {
    logout();
    setMenuOpen(false);
    setDrawerOpen(false);
    navigate('/');
    showToast({ title: 'Signed out', type: 'info' });
  };

  return (
    <header className="navbar" data-scrolled={scrolled}>
      <div className="container">
        <div className="navbar-inner">
          {/* Zone 1: Brand Wordmark */}
          <Link to="/" className="navbar-brand" aria-label={`${BRAND.name} home`}>
            <BrandLogo size="md" />
          </Link>

          {/* Zone 2: Role-Adaptive Primary Navigation Links */}
          <nav className="navbar-links" aria-label="Primary navigation" style={{ gap: 'var(--space-3)' }}>
            {navLinks.map((link) => {
              const active = link.isActive();
              const Icon = link.icon;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className="navbar-link"
                  data-active={active}
                  aria-current={active ? 'page' : undefined}
                  style={{ padding: 'var(--space-2) var(--space-3)' }}
                >
                  {active && (
                    <motion.span
                      layoutId="navbar-active-indicator"
                      className="navbar-link-indicator"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="navbar-link-content">
                    <Icon size={14} aria-hidden="true" />
                    <span>{link.label}</span>
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Actions & Profile Management Menu */}
          <div className="navbar-actions" style={{ gap: 'var(--space-3)' }}>
            <button
              type="button"
              className="btn-icon"
              onClick={toggleTheme}
              aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
              title={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
            >
              {isLight ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
            </button>

            {!isGuest ? (
              <Link
                to={roleMeta.notifTarget}
                className="btn-icon notif-bell-btn"
                aria-label={`Notifications (${unreadCount} unread)`}
              >
                <Bell size={16} aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="notif-badge tabular-nums">{unreadCount}</span>
                )}
              </Link>
            ) : (
              <Link to="/login" className="btn btn-sm btn-ghost navbar-signin-btn">
                <LogIn size={15} aria-hidden="true" />
                <span>Sign in</span>
              </Link>
            )}

            <span className="navbar-divider" aria-hidden="true" style={{ margin: '0 var(--space-2)' }} />

            <div className="profile-menu-wrap" ref={menuRef}>
              <button
                type="button"
                className="profile-trigger"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label={isGuest ? 'Account and role menu' : `${user.name} account menu`}
                onClick={() => setMenuOpen((o) => !o)}
              >
                <Avatar name={isGuest ? 'Guest' : user.name} size="sm" />
                <span
                  className="profile-trigger-label"
                  style={{ maxWidth: 112, overflow: 'hidden', textOverflow: 'ellipsis' }}
                >
                  {isGuest ? 'Guest' : (user?.name || 'User').split(' ')[0]}
                </span>
                <span className={`navbar-role-tag navbar-role-tag--${roleMeta.badgeTone}`}>
                  {roleMeta.label}
                </span>
                <ChevronDown
                  size={14}
                  className="profile-chevron"
                  data-open={menuOpen}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    className="profile-dropdown"
                    role="menu"
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                  >
                    {!isGuest ? (
                      <>
                        <div className="dropdown-user-card">
                          <Avatar name={user.name} size="sm" />
                          <div className="dropdown-user-meta">
                            <div className="dropdown-user-name">{user.name}</div>
                            <div className="dropdown-user-org">
                              {roleMeta.label} · {user.organization}
                            </div>
                          </div>
                        </div>

                        <Link
                          to={roleMeta.profilePath}
                          className="dropdown-item dropdown-item--action"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                        >
                          <span>Profile Management</span>
                          <UserCog size={15} aria-hidden="true" />
                        </Link>
                        <Link
                          to={roleMeta.dashboardHome}
                          className="dropdown-item dropdown-item--action"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                        >
                          <span>Open {roleMeta.label} Portal</span>
                          <UserCheck size={15} aria-hidden="true" />
                        </Link>
                        {user.role === USER_ROLES.ORGANIZER && user.organizerApproved && (
                          <Link
                            to="/organizer/events/new"
                            className="dropdown-item dropdown-item--action"
                            role="menuitem"
                            onClick={() => setMenuOpen(false)}
                          >
                            <span>Create New Event</span>
                            <CalendarPlus size={15} aria-hidden="true" />
                          </Link>
                        )}
                        <div className="dropdown-divider" />
                      </>
                    ) : (
                      <>
                        <div className="dropdown-user-card">
                          <Avatar name="Guest" size="sm" />
                          <div className="dropdown-user-meta">
                            <div className="dropdown-user-name">Guest Visitor</div>
                            <div className="dropdown-user-org">{BRAND.shortUniversity} Event Portal</div>
                          </div>
                        </div>
                        <div className="dropdown-divider" />
                      </>
                    )}

                    <div className="dropdown-section-label">Demo Role Switcher</div>
                    <div className="dropdown-list-group">
                      {DEMO_PRESETS.map((preset) => {
                        const selected = activePresetKey === preset.key;
                        const RoleIcon =
                          preset.key === 'admin'
                            ? ShieldCheck
                            : preset.key === 'organizer'
                              ? Calendar
                              : preset.key === 'pending-organizer'
                                ? Clock
                                : preset.key === 'attendee'
                                  ? GraduationCap
                                  : Compass;
                        return (
                          <button
                            key={preset.key}
                            type="button"
                            role="menuitem"
                            className="dropdown-item"
                            data-selected={selected}
                            onClick={() => handleRoleSwitch(preset)}
                          >
                            <div className="dropdown-item-leading">
                              <span className="dropdown-role-icon" aria-hidden="true">
                                <RoleIcon size={14} />
                              </span>
                              <div className="dropdown-item-text">
                                <div className="dropdown-item-title">{preset.label}</div>
                                <div className="dropdown-item-desc">{preset.description}</div>
                              </div>
                            </div>
                            {selected && (
                              <span className="dropdown-check-badge" aria-hidden="true">
                                <Check size={13} />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="dropdown-divider" />
                    {isGuest ? (
                      <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
                        <Link
                          to="/login"
                          className="btn btn-sm btn-primary"
                          style={{ flex: 1 }}
                          onClick={() => setMenuOpen(false)}
                        >
                          Sign in
                        </Link>
                        <Link
                          to="/signup"
                          className="btn btn-sm btn-secondary"
                          style={{ flex: 1 }}
                          onClick={() => setMenuOpen(false)}
                        >
                          Sign up
                        </Link>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="dropdown-item"
                        role="menuitem"
                        onClick={handleSignOut}
                      >
                        <span>Sign out</span>
                        <LogOut size={15} aria-hidden="true" />
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              className="btn-icon navbar-mobile-toggle"
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={19} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            className="mobile-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setDrawerOpen(false);
            }}
          >
            <motion.div
              className="mobile-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22 }}
              role="dialog"
              aria-label="Mobile Navigation"
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Link to="/" className="navbar-brand" aria-label={`${BRAND.name} home`}>
                  <BrandLogo size="sm" />
                </Link>
                <button
                  type="button"
                  className="btn-icon"
                  aria-label="Close navigation menu"
                  onClick={() => setDrawerOpen(false)}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <div className="dropdown-user-card" style={{ marginBottom: 0 }}>
                <Avatar name={isGuest ? 'Guest' : user.name} size="sm" />
                <div className="dropdown-user-meta">
                  <div className="dropdown-user-name">
                    {isGuest ? 'Guest Visitor' : user.name}
                  </div>
                  <div className="dropdown-user-org">
                    {roleMeta.label} · {isGuest ? BRAND.shortUniversity : user.organization}
                  </div>
                </div>
              </div>

              <nav className="mobile-nav-list" aria-label="Mobile navigation">
                {navLinks.map((link) => {
                  const Icon = link.icon;
                  const active = link.isActive();
                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      className="mobile-nav-link"
                      data-active={active}
                      aria-current={active ? 'page' : undefined}
                    >
                      <Icon size={16} aria-hidden="true" />
                      <span>{link.label}</span>
                    </Link>
                  );
                })}
                {!isGuest && user.role === USER_ROLES.ORGANIZER && user.organizerApproved && (
                  <Link
                    to="/organizer/events/new"
                    className="mobile-nav-link"
                    data-active={location.pathname === '/organizer/events/new'}
                  >
                    <CalendarPlus size={16} aria-hidden="true" />
                    <span>Create New Event</span>
                  </Link>
                )}
                {isGuest ? (
                  <>
                    <Link to="/login" className="mobile-nav-link">
                      <LogIn size={16} aria-hidden="true" />
                      <span>Sign in</span>
                    </Link>
                    <Link to="/signup" className="mobile-nav-link">
                      <UserPlus size={16} aria-hidden="true" />
                      <span>Create account</span>
                    </Link>
                  </>
                ) : (
                  <button
                    type="button"
                    className="mobile-nav-link"
                    style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none' }}
                    onClick={handleSignOut}
                  >
                    <LogOut size={16} aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                )}
              </nav>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

