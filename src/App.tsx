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

// Loaded only when needed, so most residents don't download the sign-in or admin parts.
const LoginPage = lazy(() => import("@/pages/LoginPage"))
const PrivateDocumentsPage = lazy(() => import("@/pages/PrivateDocumentsPage"))
const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"))

function LoadedLater({ children }: { children: React.ReactNode }) {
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
          <Route
            path="/documents/private"
            element={
              <LoadedLater>
                <PrivateDocumentsPage />
              </LoadedLater>
            }
          />
          <Route path="/contact" element={<ContactPage />} />
        </Route>
        <Route
          path="/admin/login"
          element={
            <LoadedLater>
              <LoginPage />
            </LoadedLater>
          }
        />
        <Route
          path="/admin"
          element={
            <LoadedLater>
              <AdminDashboard />
            </LoadedLater>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
