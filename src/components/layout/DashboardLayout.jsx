import React from 'react';
import { USER_ROLES } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  CurvedPatterns,
  FloatingShapes,
  GlowOrbs,
  GridGlow,
  MeshGradient,
} from '../backgrounds/PageBackgrounds.jsx';
import { Breadcrumbs } from '../ui/BasicPrimitives.jsx';
import { Sidebar } from './Sidebar.jsx';

export function DashboardLayout({ breadcrumbs = [], children }) {
  const { user } = useAuth();

  return (
    <div className="dashboard-shell">
      <Sidebar />
      <main className="dashboard-main">
        {user.role === USER_ROLES.ADMIN && <GridGlow />}
        {user.role === USER_ROLES.ORGANIZER && (
          <>
            <MeshGradient />
            <CurvedPatterns />
          </>
        )}
        {user.role === USER_ROLES.ATTENDEE && (
          <>
            <GlowOrbs intensity={0.65} />
            <FloatingShapes />
          </>
        )}

        <div className="dashboard-content">
          <Breadcrumbs items={breadcrumbs} />
          {children}
        </div>
      </main>
    </div>
  );
}
