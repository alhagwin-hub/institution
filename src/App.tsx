import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import PaymentResultPage from "./pages/PaymentResultPage";
import { HelmetProvider } from "react-helmet-async";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { StudentAuthProvider } from "@/contexts/StudentAuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import Index from "./pages/Index.tsx";
import CoursesPage from "./pages/CoursesPage.tsx";
import NewsPage from "./pages/NewsPage.tsx";
import MarketingDashboard from "./pages/MarketingDashboard.tsx";
import AboutPage from "./pages/AboutPage.tsx";
import ContactPage from "./pages/ContactPage.tsx";
import CourseDetailPage from "./pages/CourseDetailPage.tsx";
import EnrollmentFormPage from "./pages/EnrollmentFormPage.tsx";
import SupportPage from "./pages/SupportPage.tsx";
import RegistrationFormsPage from "./pages/RegistrationFormsPage.tsx";
import TypingPracticePage from "./pages/TypingPracticePage.tsx";
import NotFound from "./pages/NotFound.tsx";
import AdminLogin from "./pages/AdminLogin.tsx";
import AdminDashboard from "./pages/AdminDashboard.tsx";
import TrainerDashboard from "./pages/TrainerDashboard.tsx";
import LiveRoomPage from "./pages/LiveRoomPage.tsx";
import ZoomRoomPage from "./pages/ZoomRoomPage.tsx";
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
import SupportFloatingButton from "./components/SupportFloatingButton";
import InstallAppBanner from "./components/InstallAppBanner.tsx";
import GeometricBackground from "./components/ui/geometric-background.tsx";
import Seo from "./components/Seo.tsx";
import ThemeSync from "./components/ThemeSync.tsx";

const queryClient = new QueryClient();

const BRAND = "معهد بناء المستقبل المشرق";

// Wraps routes that don't define their own <Seo> so every route has a unique title/description/og:*.
const withSeo = (element: ReactNode, title: string, description: string, path: string) => (
  <>
    <Seo title={`${title} | ${BRAND}`} description={description} path={path} />
    {element}
  </>
);

const AnimatedRoutes = () => {
  const location = useLocation();
  return (
    <Routes location={location}>
        <Route path="/" element={<Index />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/courses/:id" element={<CourseDetailPage />} />
        <Route path="/courses/:id/enroll" element={<EnrollmentFormPage />} />
        <Route path="/news" element={<NewsPage />} />
        <Route path="/services" element={<Navigate to="/news" replace />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/assistant" element={<Navigate to="/student/dashboard" replace />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/registration-forms" element={<RegistrationFormsPage />} />
        <Route path="/typing" element={<TypingPracticePage />} />
        <Route path="/admin-login" element={withSeo(<AdminLogin />, "دخول لوحة الإدارة", "تسجيل دخول إدارة معهد بناء المستقبل المشرق العالي للتدريب.", "/admin-login")} />
        <Route path="/admin" element={withSeo(<AdminDashboard />, "لوحة تحكم الإدارة", "لوحة إدارة الدورات والطلبات والمدفوعات في معهد بناء المستقبل المشرق.", "/admin")} />
        <Route path="/marketing" element={withSeo(<MarketingDashboard />, "لوحة التسويق والمبيعات", "إدارة أخبار المعهد والمسؤولية المجتمعية.", "/marketing")} />
        <Route path="/trainer" element={<TrainerDashboard />} />
        <Route path="/live/:sectionId" element={<LiveRoomPage />} />
        <Route path="/zoom/:sectionId" element={withSeo(<ZoomRoomPage />, "المحاضرة المباشرة", "حضور المحاضرة المباشرة داخل موقع المعهد.", "/zoom")} />
        <Route path="/student/login" element={withSeo(<StudentLogin />, "تسجيل دخول الطالب", "سجّل دخولك لحسابك في معهد بناء المستقبل المشرق لمتابعة دوراتك المدفوعة.", "/student/login")} />
        <Route path="/student/register" element={withSeo(<StudentRegister />, "إنشاء حساب طالب", "أنشئ حسابك في معهد بناء المستقبل المشرق للتسجيل في الدورات التدريبية المعتمدة.", "/student/register")} />
        <Route path="/student/dashboard" element={withSeo(<StudentDashboard />, "لوحة الطالب", "تابع دوراتك المدفوعة وبياناتك في معهد بناء المستقبل المشرق.", "/student/dashboard")} />
        <Route path="/student/thanks" element={withSeo(<StudentThanks />, "شكرًا لتسجيلك", "تم استلام طلبك بنجاح في معهد بناء المستقبل المشرق.", "/student/thanks")} />
        <Route path="/student/testimonial" element={withSeo(<AddTestimonial />, "شاركنا رأيك", "شارك تجربتك ورأيك في دورات معهد بناء المستقبل المشرق.", "/student/testimonial")} />
        <Route path="/student/forgot-password" element={withSeo(<StudentForgotPassword />, "استعادة كلمة المرور", "استعد كلمة مرور حسابك في معهد بناء المستقبل المشرق.", "/student/forgot-password")} />
        <Route path="/student/reset-password" element={withSeo(<StudentResetPassword />, "إعادة تعيين كلمة المرور", "عيّن كلمة مرور جديدة لحسابك في معهد بناء المستقبل المشرق.", "/student/reset-password")} />
        <Route path="/payment/result" element={withSeo(<PaymentResultPage />, "نتيجة عملية الدفع", "تحقق من نتيجة عملية الدفع لدورتك في معهد بناء المستقبل المشرق.", "/payment/result")} />
        <Route path="/privacy-policy" element={withSeo(<PrivacyPolicy />, "سياسة الخصوصية", "سياسة الخصوصية وحماية بيانات المتدربين في معهد بناء المستقبل المشرق العالي للتدريب.", "/privacy-policy")} />
        <Route path="/terms" element={withSeo(<Terms />, "الشروط والأحكام", "الشروط والأحكام المنظمة للتسجيل والدفع في دورات معهد بناء المستقبل المشرق.", "/terms")} />
        <Route path="*" element={withSeo(<NotFound />, "الصفحة غير موجودة", "الصفحة المطلوبة غير متوفرة في موقع معهد بناء المستقبل المشرق.", "/404")} />
    </Routes>
  );
};

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
      <TooltipProvider>
        <ThemeSync />
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <StudentAuthProvider>
            <GeometricBackground />
            <AnimatedRoutes />
            <SupportFloatingButton />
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
