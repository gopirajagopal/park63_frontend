import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { SiteLayout } from "@/components/SiteLayout"
import HomePage from "@/pages/HomePage"
import AboutPage from "@/pages/AboutPage"
import AnnouncementsPage from "@/pages/AnnouncementsPage"
import AnnouncementDetailPage from "@/pages/AnnouncementDetailPage"
import EventsPage from "@/pages/EventsPage"
import DocumentsPage from "@/pages/DocumentsPage"
import ContactPage from "@/pages/ContactPage"
import LoginPage from "@/pages/LoginPage"
import AdminDashboard from "@/pages/AdminDashboard"
import { getToken } from "@/lib/api"

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  if (!getToken()) return <Navigate to="/admin/login" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/announcements" element={<AnnouncementsPage />} />
          <Route path="/announcements/:id" element={<AnnouncementDetailPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>
        <Route path="/admin/login" element={<LoginPage />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
