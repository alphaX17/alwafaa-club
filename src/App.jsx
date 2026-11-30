import { Suspense, lazy } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import SmoothScrollProvider from './components/SmoothScrollProvider';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import HomePage from './pages/HomePage';

const ArchivePage = lazy(() => import('./pages/ArchivePage'));
const BooksPage = lazy(() => import('./pages/BooksPage'));
const FacultyPage = lazy(() => import('./pages/FacultyPage'));
const GuidancePage = lazy(() => import('./pages/GuidancePage'));
const ResourcesPage = lazy(() => import('./pages/ResourcesPage'));
const ScholarshipPage = lazy(() => import('./pages/ScholarshipPage'));

const AdminHubPage = lazy(() => import('./pages/admin/AdminHubPage'));
const AdminAnnouncementPage = lazy(() => import('./pages/admin/AdminAnnouncementPage'));
const AdminGuidancePage = lazy(() => import('./pages/admin/AdminGuidancePage'));
const AdminFacultyPage = lazy(() => import('./pages/admin/AdminFacultyPage'));
const AdminResourcesPage = lazy(() => import('./pages/admin/AdminResourcesPage'));
const AdminBooksPage = lazy(() => import('./pages/admin/AdminBooksPage'));
const AdminActivitiesPage = lazy(() => import('./pages/admin/AdminActivitiesPage'));

function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#faf8f5] dark:bg-[#070b14]">
      <div className="w-8 h-8 rounded-full border-2 border-gold-500 border-t-transparent animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ToastProvider>
          <HashRouter>
            <SmoothScrollProvider>
              <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/index.html" element={<Navigate to="/" replace />} />

                <Route path="/resources" element={<ResourcesPage />} />
                <Route path="/resources.html" element={<Navigate to="/resources" replace />} />

                <Route path="/books" element={<BooksPage />} />
                <Route path="/books.html" element={<Navigate to="/books" replace />} />

                <Route path="/scholarship" element={<ScholarshipPage />} />
                <Route path="/scholarship.html" element={<Navigate to="/scholarship" replace />} />

                <Route path="/faculty" element={<FacultyPage />} />
                <Route path="/faculty.html" element={<Navigate to="/faculty" replace />} />

                <Route path="/guidance" element={<GuidancePage />} />
                <Route path="/guidance.html" element={<Navigate to="/guidance" replace />} />

                <Route path="/archive" element={<ArchivePage />} />
                <Route path="/archive.html" element={<Navigate to="/archive" replace />} />

                {/* Admin Portal Routes */}
                <Route path="/admin" element={<AdminHubPage />} />
                <Route path="/admin.html" element={<Navigate to="/admin" replace />} />

                <Route path="/admin/announcement" element={<AdminAnnouncementPage />} />
                <Route
                  path="/admin-announcement.html"
                  element={<Navigate to="/admin/announcement" replace />}
                />

                <Route path="/admin/guidance" element={<AdminGuidancePage />} />
                <Route
                  path="/admin-guidance.html"
                  element={<Navigate to="/admin/guidance" replace />}
                />

                <Route path="/admin/faculty" element={<AdminFacultyPage />} />
                <Route
                  path="/admin-faculty.html"
                  element={<Navigate to="/admin/faculty" replace />}
                />

                <Route path="/admin/resources" element={<AdminResourcesPage />} />
                <Route
                  path="/admin-resources.html"
                  element={<Navigate to="/admin/resources" replace />}
                />

                <Route path="/admin/books" element={<AdminBooksPage />} />
                <Route path="/admin-books.html" element={<Navigate to="/admin/books" replace />} />

                <Route path="/admin/activities" element={<AdminActivitiesPage />} />
                <Route
                  path="/admin-activities.html"
                  element={<Navigate to="/admin/activities" replace />}
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </Suspense>
            </SmoothScrollProvider>
          </HashRouter>
        </ToastProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
