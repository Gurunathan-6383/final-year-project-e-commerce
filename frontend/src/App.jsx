import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { DomainProvider } from './context/DomainContext';
import { WishlistProvider } from './context/WishlistContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import { ProtectedStudentRoute, ProtectedAdminRoute } from './components/ProtectedRoute';
import Logo from './components/ui/Logo';
import Home from './pages/Home';
import About from './pages/About';
import Services from './pages/Services';
import Publications from './pages/Publications';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import ServiceDetail from './pages/ServiceDetail';
import S3Academy from './pages/S3Academy';
import Contact from './pages/Contact';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Checkout from './pages/Checkout';
import OrderConfirmation from './pages/OrderConfirmation';
import StudentDashboard from './pages/StudentDashboard';
import Wishlist from './pages/Wishlist';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
const NotFound = () => (
  <div className="relative flex min-h-[70vh] flex-col items-center justify-center overflow-hidden px-4 py-16 text-center">
    <div className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-100/70 blur-3xl" />
    <div className="relative mx-auto mb-7 w-fit rounded-2xl bg-white px-6 py-4 shadow-lg ring-1 ring-slate-200">
      <Logo height={52} />
    </div>
    <p className="relative text-7xl font-black tracking-tighter text-brand-950 sm:text-8xl">404</p>
    <h1 className="relative mt-2 text-2xl font-black tracking-tight text-brand-900 sm:text-3xl">
      This page is off the publication map
    </h1>
    <p className="relative mt-3 max-w-md text-sm leading-7 text-slate-500">
      The link may have moved or the address may be incorrect. Explore the catalogue or return home to continue.
    </p>
    <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
      <Link to="/" className="btn-primary">
        Back to homepage
      </Link>
      <Link to="/projects" className="btn-outline">
        Browse projects
      </Link>
    </div>
  </div>
);

function App() {
  return (
    <AuthProvider>
      <DomainProvider>
        <Router>
          <WishlistProvider>
            <ScrollToTop />
            <Routes>
              {/* Admin routes — dark layout, no main Navbar */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedAdminRoute>
                    <AdminDashboard />
                  </ProtectedAdminRoute>
                }
              />

              {/* All public + student routes use the main Navbar + Footer layout */}
              <Route
                path="/*"
                element={
                  <div className="flex flex-col min-h-screen bg-slate-50 font-sans">
                    <Navbar />
                    <main className="flex-1">
                      <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/about" element={<About />} />
                        <Route path="/services" element={<Services />} />
                        <Route path="/publications" element={<Publications />} />
                        <Route path="/projects" element={<Projects />} />
                        <Route path="/projects/:identifier" element={<ProjectDetail />} />
                        <Route path="/services/:slug" element={<ServiceDetail />} />
                        <Route path="/academy" element={<S3Academy />} />
                        <Route path="/contact" element={<Contact />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/forgot-password" element={<ForgotPassword />} />
                        <Route
                          path="/student/dashboard"
                          element={
                            <ProtectedStudentRoute>
                              <StudentDashboard />
                            </ProtectedStudentRoute>
                          }
                        />
                        <Route
                          path="/student/wishlist"
                          element={
                            <ProtectedStudentRoute>
                              <Wishlist />
                            </ProtectedStudentRoute>
                          }
                        />
                        <Route
                          path="/checkout/:identifier"
                          element={
                            <ProtectedStudentRoute>
                              <Checkout />
                            </ProtectedStudentRoute>
                          }
                        />
                        <Route
                          path="/order-confirmation/:orderRef"
                          element={
                            <ProtectedStudentRoute>
                              <OrderConfirmation />
                            </ProtectedStudentRoute>
                          }
                        />
                        {/* 404 fallback */}
                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </main>
                    <Footer />
                  </div>
                }
              />
            </Routes>
          </WishlistProvider>
        </Router>
      </DomainProvider>
    </AuthProvider>
  );
}

export default App;
