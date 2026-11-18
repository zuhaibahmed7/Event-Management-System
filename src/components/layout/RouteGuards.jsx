import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { USER_ROLES } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import OrganizerPendingGate from '../../pages/organizer/OrganizerPendingGate.jsx';

export function RequireRole({ allowedRoles = [], requireOrganizerApproval = false }) {
  const { user, isGuest } = useAuth();
  const location = useLocation();

  if (isGuest) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles.length && !allowedRoles.includes(user.role)) {
    return <Navigate to="/403" replace state={{ from: location }} />;
  }

  if (
    requireOrganizerApproval &&
    user.role === USER_ROLES.ORGANIZER &&
    !user.organizerApproved
  ) {
    return <OrganizerPendingGate />;
  }

  return <Outlet />;
}
