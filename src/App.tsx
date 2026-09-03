import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import PaymentResultPage from "./pages/PaymentResultPage";
import { HelmetProvider } from "react-helmet-async";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { StudentAuthProvider } from "@/contexts/StudentAuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import Index from "./pages/Index.tsx";
import CoursesPage from "./pages/CoursesPage.tsx";
import ServicesPage from "./pages/ServicesPage.tsx";
import AboutPage from "./pages/AboutPage.tsx";
import ContactPage from "./pages/ContactPage.tsx";
import CourseDetailPage from "./pages/CourseDetailPage.tsx";
import EnrollmentFormPage from "./pages/EnrollmentFormPage.tsx";
import AssistantPage from "./pages/AssistantPage.tsx";
import NotFound from "./pages/NotFound.tsx";
import AdminLogin from "./pages/AdminLogin.tsx";
import AdminDashboard from "./pages/AdminDashboard.tsx";
import StudentLogin from "./pages/StudentLogin.tsx";
import StudentRegister from "./pages/StudentRegister.tsx";
import StudentDashboard from "./pages/StudentDashboard.tsx";
import StudentThanks from "./pages/StudentThanks.tsx";
import AddTestimonial from "./pages/AddTestimonial.tsx";
import StudentForgotPassword from "./pages/StudentForgotPassword.tsx";
import StudentResetPassword from "./pages/StudentResetPassword.tsx";
import PrivacyPolicy from "./pages/PrivacyPolicy.tsx";
import Terms from "./pages/Terms.tsx";
import WhatsAppButton from "./components/WhatsAppButton.tsx";
import InstallAppBanner from "./components/InstallAppBanner.tsx";
import GeometricBackground from "./components/ui/geometric-background.tsx";

const queryClient = new QueryClient();

const AnimatedRoutes = () => {
  const location = useLocation();
  return (
    <Routes location={location}>
        <Route path="/" element={<Index />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/courses/:id" element={<CourseDetailPage />} />
        <Route path="/courses/:id/enroll" element={<EnrollmentFormPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/assistant" element={<AssistantPage />} />
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/student/login" element={<StudentLogin />} />
        <Route path="/student/register" element={<StudentRegister />} />
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/thanks" element={<StudentThanks />} />
        <Route path="/student/testimonial" element={<AddTestimonial />} />
        <Route path="/student/forgot-password" element={<StudentForgotPassword />} />
        <Route path="/student/reset-password" element={<StudentResetPassword />} />
        <Route path="/payment/result" element={<PaymentResultPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <StudentAuthProvider>
            <GeometricBackground />
            <AnimatedRoutes />
            <WhatsAppButton />
            <InstallAppBanner />
          </StudentAuthProvider>
        </BrowserRouter>
      </TooltipProvider>
      </LanguageProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
