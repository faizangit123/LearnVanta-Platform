import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { AuthPromptProvider } from "./context/AuthPromptContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { MiniPlayerProvider } from "./context/MiniPlayerContext.jsx";
import ScrollToTop from "./components/ScrollToTop.jsx";
import MiniPlayer from "./components/MiniPlayer.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
const ClassesPage = React.lazy(() => import("./pages/ClassesPage.jsx"));
const VideosPage = React.lazy(() => import("./pages/VideosPage.jsx"));
const WatchHistoryPage = React.lazy(() => import("./pages/WatchHistoryPage.jsx"));
const FavoritesPage = React.lazy(() => import("./pages/FavoritesPage.jsx"));
const ContinueWatchingPage = React.lazy(() => import("./pages/ContinueWatchingPage.jsx"));
const ClassPage = React.lazy(() => import("./pages/ClassPage.jsx"));
const SubjectPage = React.lazy(() => import("./pages/SubjectPage.jsx"));
const CollegePage = React.lazy(() => import("./pages/CollegePage.jsx"));
const ChapterPage = React.lazy(() => import("./pages/ChapterPage.jsx"));
const VideoPage = React.lazy(() => import("./pages/VideoPage.jsx"));
const SearchPage = React.lazy(() => import("./pages/SearchPage.jsx"));
const NotesPage = React.lazy(() => import("./pages/NotesPage.jsx"));
const UserPlaylistsPage = React.lazy(() => import("./pages/UserPlaylistsPage.jsx"));
const AuthPage = React.lazy(() => import("./pages/AuthPage.jsx"));
const ForgotPasswordPage = React.lazy(() => import("./pages/ForgotPasswordPage.jsx"));
const ResetPasswordPage = React.lazy(() => import("./pages/ResetPasswordPage.jsx"));
const VerifyEmailPage = React.lazy(() => import("./pages/VerifyEmailPage.jsx"));
const AdminDashboard = React.lazy(() => import("./pages/AdminDashboard.jsx"));
const ProfilePage = React.lazy(() => import("./pages/ProfilePage.jsx"));
const AboutPage = React.lazy(() => import("./pages/AboutPage.jsx"));
const ContactPage = React.lazy(() => import("./pages/ContactPage.jsx"));
const PrivacyPage = React.lazy(() => import("./pages/PrivacyPage.jsx"));
const TermsPage = React.lazy(() => import("./pages/TermsPage.jsx"));
const NotFound = React.lazy(() => import("./pages/NotFound.jsx"));

function ConnectionStatus() {
  const [starter, setStarter] = React.useState(false);
  React.useEffect(() => {
    const show = () => setStarter(true);
    window.addEventListener('learnvanta:starter', show);
    return () => window.removeEventListener('learnvanta:starter', show);
  }, []);
  if (!starter) return null;
  return <aside role="status" className="catalog-status">
    Showing starter lessons while the server reconnects. Saving requires a connection.
    <button onClick={() => window.location.reload()}>Retry</button>
  </aside>;
}

const App = () => (
  <AuthProvider>
    <ThemeProvider>
      <BrowserRouter>
        <AuthPromptProvider>
          <MiniPlayerProvider>
            <ScrollToTop />
            <ConnectionStatus />
            <React.Suspense fallback={<p className="loading-screen" role="status">Loading page…</p>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/classes" element={<ClassesPage />} />
              <Route path="/videos" element={<VideosPage />} />
              {/* Protected routes - require login */}
              <Route
                path="/history"
                element={
                  <ProtectedRoute requireAuth={true}>
                    <WatchHistoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/favorites"
                element={
                  <ProtectedRoute requireAuth={true}>
                    <FavoritesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/continue-watching"
                element={
                  <ProtectedRoute requireAuth={true}>
                    <ContinueWatchingPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/class/:classId" element={<ClassPage />} />
              <Route path="/college" element={<CollegePage />} />
              <Route path="/subject/:subjectId" element={<SubjectPage />} />
              <Route path="/chapter/:chapterId" element={<ChapterPage />} />
              <Route path="/video/:videoId" element={<VideoPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route
                path="/notes"
                element={
                  <ProtectedRoute requireAuth={true}>
                    <NotesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/playlists"
                element={
                  <ProtectedRoute requireAuth={true}>
                    <UserPlaylistsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/login" element={<AuthPage />} />
              <Route path="/register" element={<AuthPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              {/* Admin route - protected, requires admin role */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAuth={true} requireAdmin={true}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </React.Suspense>
            <MiniPlayer />
          </MiniPlayerProvider>
        </AuthPromptProvider>
      </BrowserRouter>
    </ThemeProvider>
  </AuthProvider>
);

export default App;
