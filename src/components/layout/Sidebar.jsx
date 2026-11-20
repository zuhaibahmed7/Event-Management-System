import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  CalendarDays,
  CalendarPlus,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Compass,
  FolderTree,
  LayoutDashboard,
  MapPin,
  ShieldCheck,
  Ticket,
  User,
  Users,
  ClipboardList,
} from 'lucide-react';
import { USER_ROLES } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';

function getRoleNavItems(user) {
  if (!user) return [];
  if (user.role === USER_ROLES.ATTENDEE) {
    return [
      { label: 'Overview', to: '/attendee', icon: LayoutDashboard, exact: true },
      { label: 'Browse Events', to: '/attendee/browse', icon: Compass },
      { label: 'Registrations', to: '/attendee/registrations', icon: Ticket },
      { label: 'Notifications', to: '/attendee/notifications', icon: Bell },
      { label: 'Profile', to: '/attendee/profile', icon: User },
    ];
  }
  if (user.role === USER_ROLES.ORGANIZER) {
    if (!user.organizerApproved) {
      return [
        { label: 'Approval Status', to: '/organizer', icon: ShieldCheck, exact: true },
        { label: 'Profile', to: '/organizer/profile', icon: User },
      ];
    }
    return [
      { label: 'Overview', to: '/organizer', icon: LayoutDashboard, exact: true },
      { label: 'My Events', to: '/organizer/events', icon: CalendarDays },
      { label: 'Create Event', to: '/organizer/events/new', icon: CalendarPlus },
      { label: 'Registrations', to: '/organizer/registrations', icon: CheckSquare },
      { label: 'Attendance', to: '/organizer/attendance', icon: Users },
      {
        label: 'Reports & Analytics',
        to: '/organizer/reports',
        icon: BarChart3,
        matchPrefixes: ['/organizer/reports', '/organizer/analytics'],
      },
      { label: 'Profile', to: '/organizer/profile', icon: User },
    ];
  }
  if (user.role === USER_ROLES.ADMIN) {
    return [
      { label: 'Overview', to: '/admin', icon: LayoutDashboard, exact: true },
      { label: 'Approvals', to: '/admin/approvals', icon: ShieldCheck },
      { label: 'Users', to: '/admin/users', icon: Users },
      { label: 'All Events', to: '/admin/events', icon: CalendarDays },
      { label: 'Venues', to: '/admin/venues', icon: MapPin },
      { label: 'Categories', to: '/admin/categories', icon: FolderTree },
      { label: 'Reports', to: '/admin/reports', icon: BarChart3 },
      { label: 'Audit Log', to: '/admin/audit-log', icon: ClipboardList },
    ];
  }
  return [];
}

export function Sidebar() {
  const { user } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const items = getRoleNavItems(user);
  const roleTitle =
    user.role === USER_ROLES.ADMIN
      ? 'Administrator Portal'
      : user.role === USER_ROLES.ORGANIZER
        ? 'Organizer Portal'
        : 'Attendee Portal';

  const isActive = (item) => {
    if (item.exact) return location.pathname === item.to;
    if (item.matchPrefixes) {
      return item.matchPrefixes.some((prefix) => location.pathname.startsWith(prefix));
    }
    return location.pathname.startsWith(item.to);
  };

  return (
    <>
      <aside className="sidebar" data-collapsed={collapsed} aria-label="Portal sidebar">
        <div className="sidebar-header">
          {!collapsed && <span className="sidebar-role-title">{roleTitle}</span>}
          <button
            type="button"
            className="btn-icon"
            style={{ width: 34, height: 34, minHeight: 34 }}
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <nav className="sidebar-nav">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.to}
                to={item.to}
                className="sidebar-link"
                data-active={active}
                title={collapsed ? item.label : undefined}
              >
                <Icon size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Mobile portal navigation">
        {items.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link
              key={item.to}
              to={item.to}
              className="mobile-bottom-link"
              data-active={active}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{item.label.split(' ')[0]}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
