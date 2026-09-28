import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { LogOut, BookOpen, Tag, Settings as SettingsIcon, Home, Sparkles, Image as ImageIcon, MessageSquare, ClipboardList, Loader2, Layout, Users, CalendarDays, Layers, Video, Bell } from "lucide-react";
import { CreditCard } from "lucide-react";
import { isCurrentUserAdmin, adminLogout } from "@/lib/adminAuth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AdminCourses from "@/components/admin/AdminCourses";
import AdminSchedule from "@/components/admin/AdminSchedule";
import AdminSections from "@/components/admin/AdminSections";
import AdminCategories from "@/components/admin/AdminCategories";
import AdminSettings from "@/components/admin/AdminSettings";
import AdminHomeSelector from "@/components/admin/AdminHomeSelector";
import AdminAboutImages from "@/components/admin/AdminAboutImages";
import AdminTestimonials from "@/components/admin/AdminTestimonials";
import AdminCourseInterests from "@/components/admin/AdminCourseInterests";
import AdminHeroImages from "@/components/admin/AdminHeroImages";
import AdminUsers from "@/components/admin/AdminUsers";
import AdminPayments from "@/components/admin/AdminPayments";
import AdminRecordings from "@/components/admin/AdminRecordings";
import AdminGrades from "@/components/admin/AdminGrades";
import AdminLoginEvents from "@/components/admin/AdminLoginEvents";
import { LogIn } from "lucide-react";
import NotificationCenter from "@/components/notifications/NotificationCenter";
import { Award } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const verify = async () => {
      const ok = await isCurrentUserAdmin();
      if (!mounted) return;
      if (!ok) {
        navigate("/admin-login", { replace: true });
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          navigate("/admin-login", { replace: true });
          return;
        }
        setUserId(user.id);
        setReady(true);
      }
    };

    verify();

    // Re-verify on auth state changes (logout, token refresh, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        navigate("/admin-login", { replace: true });
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [navigate]);

  const handleLogout = async () => {
    await adminLogout();
    toast.success("تم تسجيل الخروج");
    navigate("/", { replace: true });
  };

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="bg-card border-b border-border sticky top-0 z-30">
        <div className="container py-4 flex items-center justify-between gap-3">
          <div>
            <h1 className="font-black text-lg text-card-foreground">لوحة التحكم</h1>
            <p className="text-xs text-muted-foreground">إدارة محتوى الموقع</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl border border-border hover:bg-muted transition-colors"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">الصفحة الرئيسية</span>
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl border border-border hover:bg-muted transition-colors"
            >
              <LogOut className="w-4 h-4" />
              خروج
            </button>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <Tabs defaultValue="courses" className="w-full">
          <TabsList className="mb-6 flex flex-wrap w-full h-auto gap-1 max-w-4xl">
            <TabsTrigger value="courses" className="gap-2 flex-1 min-w-[110px]">
              <BookOpen className="w-4 h-4" />
              <span>الدورات</span>
            </TabsTrigger>
            <TabsTrigger value="schedule" className="gap-2 flex-1 min-w-[120px]">
              <CalendarDays className="w-4 h-4" />
              <span>الجدولة والحضور</span>
            </TabsTrigger>
            <TabsTrigger value="sections" className="gap-2 flex-1 min-w-[120px]">
              <Layers className="w-4 h-4" />
              <span>الشُعب</span>
            </TabsTrigger>
            <TabsTrigger value="categories" className="gap-2 flex-1 min-w-[110px]">
              <Tag className="w-4 h-4" />
              <span>التصنيفات</span>
            </TabsTrigger>
            <TabsTrigger value="hero" className="gap-2 flex-1 min-w-[130px]">
              <Layout className="w-4 h-4" />
              <span>صور الهيرو</span>
            </TabsTrigger>
            <TabsTrigger value="home_selector" className="gap-2 flex-1 min-w-[140px]">
              <Sparkles className="w-4 h-4" />
              <span>المحدد التفاعلي</span>
            </TabsTrigger>
            <TabsTrigger value="about_images" className="gap-2 flex-1 min-w-[130px]">
              <ImageIcon className="w-4 h-4" />
              <span>صور من نحن</span>
            </TabsTrigger>
            <TabsTrigger value="testimonials" className="gap-2 flex-1 min-w-[120px]">
              <MessageSquare className="w-4 h-4" />
              <span>الآراء</span>
            </TabsTrigger>
            <TabsTrigger value="interests" className="gap-2 flex-1 min-w-[140px]">
              <ClipboardList className="w-4 h-4" />
              <span>طلبات الدورات</span>
            </TabsTrigger>
            <TabsTrigger value="payments" className="gap-2 flex-1 min-w-[120px]">
              <CreditCard className="w-4 h-4" />
              <span>المدفوعات</span>
            </TabsTrigger>
            <TabsTrigger value="grades" className="gap-2 flex-1 min-w-[120px]">
              <Award className="w-4 h-4" />
              <span>الدرجات</span>
            </TabsTrigger>
            <TabsTrigger value="recordings" className="gap-2 flex-1 min-w-[120px]">
              <Video className="w-4 h-4" />
              <span>التسجيلات</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="gap-2 flex-1 min-w-[120px]">
              <Users className="w-4 h-4" />
              <span>المستخدمون</span>
            </TabsTrigger>
            <TabsTrigger value="logins" className="gap-2 flex-1 min-w-[140px]">
              <LogIn className="w-4 h-4" />
              <span>تسجيلات الدخول</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="gap-2 flex-1 min-w-[120px]">
              <Bell className="w-4 h-4" />
              <span>الإشعارات</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="gap-2 flex-1 min-w-[110px]">
              <SettingsIcon className="w-4 h-4" />
              <span>الإعدادات</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="courses">
            <AdminCourses />
          </TabsContent>
          <TabsContent value="schedule">
            <AdminSchedule />
          </TabsContent>
          <TabsContent value="sections">
            <AdminSections />
          </TabsContent>
          <TabsContent value="categories">
            <AdminCategories />
          </TabsContent>
          <TabsContent value="hero">
            <AdminHeroImages />
          </TabsContent>
          <TabsContent value="home_selector">
            <AdminHomeSelector />
          </TabsContent>
          <TabsContent value="about_images">
            <AdminAboutImages />
          </TabsContent>
          <TabsContent value="testimonials">
            <AdminTestimonials />
          </TabsContent>
          <TabsContent value="interests">
            <AdminCourseInterests />
          </TabsContent>
          <TabsContent value="payments">
            <AdminPayments />
          </TabsContent>
          <TabsContent value="grades">
            <AdminGrades />
          </TabsContent>
          <TabsContent value="recordings">
            <AdminRecordings />
          </TabsContent>
          <TabsContent value="users">
            <AdminUsers />
          </TabsContent>
          <TabsContent value="logins">
            <AdminLoginEvents />
          </TabsContent>
          <TabsContent value="notifications">
            {userId && <NotificationCenter role="admin" userId={userId} />}
          </TabsContent>
          <TabsContent value="settings">
            <AdminSettings />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default AdminDashboard;
