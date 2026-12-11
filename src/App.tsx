/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { FeedbackWidget } from './components/FeedbackWidget';
import { PortalLayout } from './components/PortalLayout';
import { UIProvider } from './context/UIContext';
import { UniversityProvider, useUniversity } from './context/UniversityContext';
import { AttendancePage } from './pages/AttendancePage';
import { CoursesPage } from './pages/CoursesPage';
import { DashboardRouter } from './pages/DashboardRouter';
import { DirectoryPage } from './pages/DirectoryPage';
import { ExamsPage } from './pages/ExamsPage';
import { FeesPage } from './pages/FeesPage';
import { GrievancesPage } from './pages/GrievancesPage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { NoticesPage } from './pages/NoticesPage';
import { PoliciesPage } from './pages/PoliciesPage';
import { ReleasesPage } from './pages/ReleasesPage';
import { TimetablePage } from './pages/TimetablePage';
import { UserRole } from './types/university';

const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}> = ({ children, allowedRoles }) => {
  const { currentUser } = useUniversity();
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/portal" replace />;
  }
  return <>{children}</>;
};

export default function App() {
  return (
    <UIProvider>
      <UniversityProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />

            <Route
              path="/portal"
              element={
                <ProtectedRoute>
                  <PortalLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardRouter />} />
              <Route path="attendance" element={<AttendancePage />} />
              <Route
                path="courses"
                element={
                  <ProtectedRoute allowedRoles={['student', 'faculty', 'admin']}>
                    <CoursesPage />
                  </ProtectedRoute>
                }
              />
              <Route path="exams" element={<ExamsPage />} />
              <Route
                path="fees"
                element={
                  <ProtectedRoute allowedRoles={['student', 'parent', 'admin']}>
                    <FeesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="grievances"
                element={
                  <ProtectedRoute allowedRoles={['student', 'faculty', 'admin']}>
                    <GrievancesPage />
                  </ProtectedRoute>
                }
              />
              <Route path="notices" element={<NoticesPage />} />
              <Route
                path="timetable"
                element={
                  <ProtectedRoute allowedRoles={['student', 'faculty', 'admin']}>
                    <TimetablePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="directory"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <DirectoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="policies"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <PoliciesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="integrations"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <IntegrationsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="releases" element={<ReleasesPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <FeedbackWidget />
        </BrowserRouter>
      </UniversityProvider>
    </UIProvider>
  );
}
