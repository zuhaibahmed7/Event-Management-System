import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { USER_ROLES } from './config/brand.js';
import { AuthProvider } from './context/AuthContext.jsx';
import { NotificationProvider } from './context/NotificationContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { pageVariants, useMotionPreference } from './motion/presets.js';
import { Navbar } from './components/layout/Navbar.jsx';
import { RequireRole } from './components/layout/RouteGuards.jsx';
import { LoadingSkeleton, ToastContainer } from './components/ui/FeedbackStates.jsx';
import './services/apiSelfCheck.js';

// Lazy-loaded Public & Auth Pages
const Landing = lazy(() => import('./pages/public/Landing.jsx'));
const ExploreEvents = lazy(() => import('./pages/public/ExploreEvents.jsx'));
const EventDetails = lazy(() => import('./pages/public/EventDetails.jsx'));
const About = lazy(() => import('./pages/public/About.jsx'));
const Login = lazy(() => import('./pages/auth/Login.jsx'));
const Signup = lazy(() => import('./pages/auth/Signup.jsx'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword.jsx'));
const NotFound = lazy(() => import('./pages/errors/NotFound.jsx'));
const Forbidden = lazy(() => import('./pages/errors/Forbidden.jsx'));

// Lazy-loaded Attendee Pages
const AttendeeDashboard = lazy(() => import('./pages/attendee/AttendeeDashboard.jsx'));
const AttendeeBrowse = lazy(() => import('./pages/attendee/AttendeeBrowse.jsx'));
const MyRegistrations = lazy(() => import('./pages/attendee/MyRegistrations.jsx'));
const RegistrationDetails = lazy(() => import('./pages/attendee/RegistrationDetails.jsx'));
const NotificationsPage = lazy(() => import('./pages/attendee/NotificationsPage.jsx'));
const ProfilePage = lazy(() => import('./pages/shared/ProfilePage.jsx'));

// Lazy-loaded Organizer Pages
const OrganizerDashboard = lazy(() => import('./pages/organizer/OrganizerDashboard.jsx'));
const OrganizerEvents = lazy(() => import('./pages/organizer/OrganizerEvents.jsx'));
const EventFormPage = lazy(() => import('./pages/organizer/EventFormPage.jsx'));
const OrganizerEventDetail = lazy(() => import('./pages/organizer/OrganizerEventDetail.jsx'));
const OrganizerRegistrations = lazy(() => import('./pages/organizer/OrganizerRegistrations.jsx'));
const OrganizerAttendance = lazy(() => import('./pages/organizer/OrganizerAttendance.jsx'));
const OrganizerReports = lazy(() => import('./pages/organizer/OrganizerReports.jsx'));

// Lazy-loaded Admin Pages
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'));
const AdminApprovals = lazy(() => import('./pages/admin/AdminApprovals.jsx'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers.jsx'));
const AdminEvents = lazy(() => import('./pages/admin/AdminEvents.jsx'));
const AdminVenues = lazy(() => import('./pages/admin/AdminVenues.jsx'));
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories.jsx'));
const AdminReports = lazy(() => import('./pages/admin/AdminReports.jsx'));
const AdminAuditLog = lazy(() => import('./pages/admin/AdminAuditLog.jsx'));

function RouteSuspenseFallback() {
  return (
    <div className="container" style={{ paddingBlock: 48 }}>
      <LoadingSkeleton count={3} />
    </div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  const { reduced } = useMotionPreference();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        custom={reduced}
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        <Suspense fallback={<RouteSuspenseFallback />}>
          <Routes location={location}>
            {/* Public Routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/events" element={<ExploreEvents />} />
            <Route path="/events/:id" element={<EventDetails />} />
            <Route path="/about" element={<About />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/403" element={<Forbidden />} />
            <Route path="/404" element={<NotFound />} />

            {/* Attendee Protected Routes */}
            <Route element={<RequireRole allowedRoles={[USER_ROLES.ATTENDEE]} />}>
              <Route path="/attendee" element={<AttendeeDashboard />} />
              <Route path="/attendee/browse" element={<AttendeeBrowse />} />
              <Route path="/attendee/registrations" element={<MyRegistrations />} />
              <Route path="/attendee/registrations/:id" element={<RegistrationDetails />} />
              <Route path="/attendee/notifications" element={<NotificationsPage />} />
              <Route path="/attendee/profile" element={<ProfilePage />} />
            </Route>

            {/* Organizer Profile (accessible even while pending approval) */}
            <Route element={<RequireRole allowedRoles={[USER_ROLES.ORGANIZER]} />}>
              <Route path="/organizer/profile" element={<ProfilePage />} />
            </Route>

            {/* Organizer Approved Routes */}
            <Route
              element={
                <RequireRole
                  allowedRoles={[USER_ROLES.ORGANIZER]}
                  requireOrganizerApproval
                />
              }
            >
              <Route path="/organizer" element={<OrganizerDashboard />} />
              <Route path="/organizer/events" element={<OrganizerEvents />} />
              <Route path="/organizer/events/new" element={<EventFormPage />} />
              <Route path="/organizer/events/:id" element={<OrganizerEventDetail />} />
              <Route path="/organizer/events/:id/edit" element={<EventFormPage />} />
              <Route path="/organizer/registrations" element={<OrganizerRegistrations />} />
              <Route path="/organizer/attendance" element={<OrganizerAttendance />} />
              <Route path="/organizer/reports" element={<OrganizerReports />} />
            </Route>

            {/* Admin Protected Routes */}
            <Route element={<RequireRole allowedRoles={[USER_ROLES.ADMIN]} />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/approvals" element={<AdminApprovals />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/events" element={<AdminEvents />} />
              <Route path="/admin/venues" element={<AdminVenues />} />
              <Route path="/admin/categories" element={<AdminCategories />} />
              <Route path="/admin/reports" element={<AdminReports />} />
              <Route path="/admin/audit-log" element={<AdminAuditLog />} />
              <Route path="/admin/profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/404" replace />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <ToastProvider>
            <AuthProvider>
              <NotificationProvider>
                <a href="#app-main" className="skip-to-content">
                  Skip to content
                </a>
                <Navbar />
                <div id="app-main">
                  <AnimatedRoutes />
                </div>
                <ToastContainer />
              </NotificationProvider>
            </AuthProvider>
          </ToastProvider>
        </BrowserRouter>
      </MotionConfig>
    </ThemeProvider>
  );
}
