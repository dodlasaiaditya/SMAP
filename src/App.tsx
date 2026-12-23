import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext.tsx';
import { PageTranslator } from './components/PageTranslator.tsx';
import { WelcomePage } from './pages/WelcomePage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { LanguagePage } from './pages/LanguagePage.tsx';
import { ConsentPage } from './pages/ConsentPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { HouseholdProfilePage } from './pages/HouseholdProfilePage.tsx';
import { AssistantPage } from './pages/AssistantPage.tsx';
import { SchemesPage } from './pages/SchemesPage.tsx';
import { SchemeDetailPage } from './pages/SchemeDetailPage.tsx';
import { DigitalServicesPage } from './pages/DigitalServicesPage.tsx';
import { FeedbackPage } from './pages/FeedbackPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { ArchitecturePage } from './pages/ArchitecturePage.tsx';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/languages" element={<LanguagePage />} />
          <Route path="/consent" element={<ConsentPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/profile" element={<HouseholdProfilePage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/schemes" element={<SchemesPage />} />
          <Route path="/schemes/:slug" element={<SchemeDetailPage />} />
          <Route path="/services" element={<DigitalServicesPage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/architecture" element={<ArchitecturePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <PageTranslator />
    </AppProvider>
  );
}
