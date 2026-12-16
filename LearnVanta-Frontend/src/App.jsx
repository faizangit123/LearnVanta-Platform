import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { AuthPromptProvider } from "./context/AuthPromptContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { MiniPlayerProvider } from "./context/MiniPlayerContext.jsx";
import ScrollToTop from "./components/ScrollToTop.jsx";
import MiniPlayer from "./components/MiniPlayer.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
const Curriculum = React.lazy(() => import("./pages/Curriculum.jsx"));
const VideosPage = React.lazy(() => import("./pages/VideosPage.jsx"));
const StudyPage = React.lazy(() => import("./pages/StudyPage.jsx"));
const PracticePage = React.lazy(() => import("./pages/PracticePage.jsx"));
const VideoPage = React.lazy(() => import("./pages/VideoPage.jsx"));
const NotesPage = React.lazy(() => import("./pages/NotesPage.jsx"));
const UserPlaylistsPage = React.lazy(() => import("./pages/UserPlaylistsPage.jsx"));
const AuthPage = React.lazy(() => import("./pages/AuthPage.jsx"));
const AdminDashboard = React.lazy(() => import("./pages/AdminDashboard.jsx"));
const ProfilePage = React.lazy(() => import("./pages/ProfilePage.jsx"));
const AboutPage = React.lazy(() => import("./pages/AboutPage.jsx"));
const ContactPage = React.lazy(() => import("./pages/ContactPage.jsx"));
const PrivacyPage = React.lazy(() => import("./pages/PrivacyPage.jsx"));
const TermsPage = React.lazy(() => import("./pages/TermsPage.jsx"));
const NotFound = React.lazy(() => import("./pages/NotFound.jsx"));

function ConnectionStatus() {
  const [storage,storageWarning]=React.useState(false);
  const [starter, setStarter] = React.useState(false);
  const [offline,setOffline]=React.useState(false);
  React.useEffect(()=>{
    const warn=()=>setOffline(true);
    window.addEventListener("learnvanta:offlineLogout",warn);
    return ()=>window.removeEventListener("learnvanta:offlineLogout",warn);
  },[]);
  React.useEffect(() => {
    const warn=()=>storageWarning(true);
    window.addEventListener('learnvanta:storage',warn);
    const show = () => setStarter(true);
    window.addEventListener('learnvanta:starter', show);
    return () => {window.removeEventListener('learnvanta:starter', show);window.removeEventListener('learnvanta:storage',warn);};
  }, []);
  if(storage)return <aside className="catalog-status" role="status">This browser could not save your changes. <button onClick={()=>storageWarning(false)}>Dismiss</button></aside>;
  if (offline) return <aside role="status" className="catalog-status">Signed out on this device. Server sign-out could not be confirmed.<button onClick={()=>setOffline(false)}>Dismiss</button></aside>;
  if (!starter) return null;
  return <aside role="status" className="catalog-status">
    Demo library · Account sync unavailable.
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
              <Route path="/classes" element={<Curriculum />} />
              <Route path="/videos" element={<VideosPage />} />
              <Route path="/practice" element={<PracticePage />} />
              <Route path="/history" element={<StudyPage />} />
              <Route path="/favorites" element={<StudyPage />} />
              <Route path="/continue-watching" element={<StudyPage />} />
              <Route path="/progress" element={<ProtectedRoute><StudyPage /></ProtectedRoute>} />
              <Route path="/class/:classId" element={<Curriculum />} />
              <Route path="/college" element={<Navigate to="/class/class-college" replace />} />
              <Route path="/subject/:subjectId" element={<Curriculum />} />
              <Route path="/chapter/:chapterId" element={<Curriculum />} />
              <Route path="/video/:videoId" element={<VideoPage />} />
              <Route path="/search" element={<VideosPage />} />
              <Route
                path="/notes"
                element={
                  <ProtectedRoute requireAuth={true}>
                    <NotesPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/playlists" element={<UserPlaylistsPage />} />
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/login" element={<AuthPage />} />
              <Route path="/register" element={<AuthPage />} />
              <Route path="/forgot-password" element={<AuthPage />} />
              <Route path="/reset-password" element={<AuthPage />} />
              <Route path="/verify-email" element={<AuthPage />} />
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
