import { HashRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AppProvider, useApp } from "./context/AppContext";
import Header from "./components/layout/Header";
import BottomNav from "./components/layout/BottomNav";
import Toasts from "./components/ui/Toasts";
import TimerWidget from "./components/ui/TimerWidget";
import EmptyState from "./components/ui/EmptyState";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import AuthScreen from "./components/AuthScreen";
import LibraryPage from "./pages/LibraryPage";
import BookPage from "./pages/BookPage";
import FavoritesPage from "./pages/FavoritesPage";
import PlanningPage from "./pages/PlanningPage";
import RecipePage from "./pages/RecipePage";
import ProfilePage from "./pages/ProfilePage";
import SettingsPage from "./pages/SettingsPage";
import AddRecipePage from "./pages/AddRecipePage";
import SportifPage from "./pages/SportifPage";

function AppShell() {
  const { user, isBanned, logoutUser } = useApp();
  const location = useLocation();

  if (user === undefined) {
    return <div className="boot">⟳ Initialisation du carnet…</div>;
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (isBanned) {
    return (
      <div className="app-main" style={{ maxWidth: 460, minHeight: '80dvh', display: 'flex', alignItems: 'center' }}>
        <EmptyState emoji="🚫" title="Compte suspendu"
          text="Ce compte a été suspendu. Contactez l'équipe du carnet pour toute réclamation.">
          <button className="btn btn--secondary" onClick={() => logoutUser()}>Se déconnecter</button>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Header />
      <div>
        <ErrorBoundary key={location.pathname}>
          <Routes>
            <Route path="/" element={<LibraryPage />} />
            <Route path="/livre/:bookId" element={<BookPage />} />
            <Route path="/recette/:id" element={<RecipePage />} />
            <Route path="/ajouter" element={<AddRecipePage />} />
            <Route path="/favoris" element={<FavoritesPage />} />
            <Route path="/planning" element={<PlanningPage />} />
            <Route path="/sportif" element={<SportifPage />} />
            <Route path="/profil" element={<ProfilePage />} />
            <Route path="/reglages" element={<SettingsPage />} />
            <Route path="/atelier" element={<Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ErrorBoundary>
      </div>
      <TimerWidget />
      <Toasts />
      <BottomNav />
    </div>
  );
}

function AppInner() {
  return (
    <AppProvider>
      <HashRouter>
        <AppShell />
      </HashRouter>
    </AppProvider>
  );
}

export default AppInner;
