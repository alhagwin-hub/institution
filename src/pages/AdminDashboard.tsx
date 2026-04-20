import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { LogOut, BookOpen, Tag, Settings as SettingsIcon, Home, Sparkles, Image as ImageIcon } from "lucide-react";
import { isAdminAuthed, adminLogout } from "@/lib/adminAuth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AdminCourses from "@/components/admin/AdminCourses";
import AdminCategories from "@/components/admin/AdminCategories";
import AdminSettings from "@/components/admin/AdminSettings";
import AdminHomeSelector from "@/components/admin/AdminHomeSelector";
import AdminAboutImages from "@/components/admin/AdminAboutImages";
import { toast } from "sonner";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isAdminAuthed()) {
      navigate("/admin-login", { replace: true });
    } else {
      setReady(true);
    }
  }, [navigate]);

  const handleLogout = () => {
    adminLogout();
    toast.success("تم تسجيل الخروج");
    navigate("/", { replace: true });
  };

  if (!ready) return null;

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
          <TabsList className="mb-6 grid w-full grid-cols-5 max-w-3xl">
            <TabsTrigger value="courses" className="gap-2">
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">الدورات</span>
            </TabsTrigger>
            <TabsTrigger value="categories" className="gap-2">
              <Tag className="w-4 h-4" />
              <span className="hidden sm:inline">التصنيفات</span>
            </TabsTrigger>
            <TabsTrigger value="home_selector" className="gap-2">
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">المحدد التفاعلي</span>
            </TabsTrigger>
            <TabsTrigger value="about_images" className="gap-2">
              <ImageIcon className="w-4 h-4" />
              <span className="hidden sm:inline">صور من نحن</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="gap-2">
              <SettingsIcon className="w-4 h-4" />
              <span className="hidden sm:inline">الإعدادات</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="courses">
            <AdminCourses />
          </TabsContent>
          <TabsContent value="categories">
            <AdminCategories />
          </TabsContent>
          <TabsContent value="home_selector">
            <AdminHomeSelector />
          </TabsContent>
          <TabsContent value="about_images">
            <AdminAboutImages />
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
