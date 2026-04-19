import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Lock, Home } from "lucide-react";
import { motion } from "framer-motion";
import { checkAdminPassword } from "@/lib/adminAuth";
import { toast } from "sonner";
import PageTransition from "@/components/PageTransition";

const AdminLogin = () => {
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkAdminPassword(password)) {
      toast.success("تم تسجيل الدخول بنجاح");
      navigate("/admin");
    } else {
      toast.error("كلمة السر غير صحيحة");
      setPassword("");
    }
  };

  return (
    <PageTransition>
      <div className="min-h-screen gradient-hero flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card-modern p-8 w-full max-w-sm"
        >
          <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center mb-5 mx-auto">
            <Lock className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-xl font-black text-center text-card-foreground mb-1">
            تسجيل دخول الإدارة
          </h1>
          <p className="text-muted-foreground text-xs text-center mb-6">
            أدخل كلمة السر للوصول للوحة التحكم
          </p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="كلمة السر"
              autoFocus
              className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="submit"
              className="w-full gradient-primary text-white font-bold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity"
            >
              دخول
            </button>
          </form>
          <Link
            to="/"
            className="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            العودة للصفحة الرئيسية
          </Link>
        </motion.div>
      </div>
    </PageTransition>
  );
};

export default AdminLogin;
