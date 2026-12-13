import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ArchitectureDrawer } from './components/ArchitectureDrawer';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ToastContainer } from './components/ToastContainer';
import { AuthProvider } from './context/AuthContext';
import { BookingDraftProvider } from './context/BookingDraftContext';
import { SystemEvalProvider } from './context/SystemEvalContext';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { AuthPage } from './pages/AuthPage';
import { BookingPage } from './pages/BookingPage';
import { HotelDetailsPage } from './pages/HotelDetailsPage';
import { ManagerDashboard } from './pages/ManagerDashboard';
import { PaymentStatusPage } from './pages/PaymentStatusPage';
import { SearchPage } from './pages/SearchPage';

function AppShell() {
  return (
    <div className="min-h-screen flex flex-col bg-alabaster text-ink">
      <Navbar />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Navigate to="/search" replace />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/hotels/:id" element={<HotelDetailsPage />} />
          <Route
            path="/book/:bookingId"
            element={
              <ProtectedRoute>
                <BookingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payments/:bookingId/status"
            element={
              <ProtectedRoute>
                <PaymentStatusPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <AccountPage />
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route
            path="/manager/*"
            element={
              <ProtectedRoute allowedRoles={['HOTEL_MANAGER', 'ADMIN']}>
                <ManagerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/search" replace />} />
        </Routes>
      </div>

      <footer className="border-t border-hairline bg-surface mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-muted">
          <p>
            <span className="font-serif font-semibold text-forest">Atithya</span> — Hotel Booking &amp; Room Management System (Layered Frontend + Deterministic Mock Service Layer)
          </p>
          <p className="font-mono">
            WCAG 2.1 AA · Shneiderman&apos;s 8 Rules · Assignment 2 Spec
          </p>
        </div>
      </footer>

      <ArchitectureDrawer />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SystemEvalProvider>
        <AuthProvider>
          <BookingDraftProvider>
            <AppShell />
          </BookingDraftProvider>
        </AuthProvider>
      </SystemEvalProvider>
    </BrowserRouter>
  );
}
