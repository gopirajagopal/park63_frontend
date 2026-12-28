import { lazy, Suspense } from "react"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { SiteLayout } from "@/components/SiteLayout"
import HomePage from "@/pages/HomePage"
import AboutPage from "@/pages/AboutPage"
import AnnouncementsPage from "@/pages/AnnouncementsPage"
import AnnouncementDetailPage from "@/pages/AnnouncementDetailPage"
import EventsPage from "@/pages/EventsPage"
import DocumentsPage from "@/pages/DocumentsPage"
import ContactPage from "@/pages/ContactPage"

// Loaded only when needed, so residents don't download the admin area.
const LoginPage = lazy(() => import("@/pages/LoginPage"))
const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"))

function AdminArea({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Loading…</p>}>{children}</Suspense>
  )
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
        <Route
          path="/admin/login"
          element={
            <AdminArea>
              <LoginPage />
            </AdminArea>
          }
        />
        <Route
          path="/admin"
          element={
            <AdminArea>
              <AdminDashboard />
            </AdminArea>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
