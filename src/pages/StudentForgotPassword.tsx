import { Link } from "react-router-dom";
import PageTransition from "@/components/PageTransition";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import { ContactAdminPasswordContent } from "@/components/ContactAdminPasswordDialog";

const StudentForgotPassword = () => (
  <PageTransition>
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <Navbar />
      <div className="flex-1 flex items-center justify-center p-4 bg-muted/30" dir="rtl">
        <div className="card-modern p-8 w-full max-w-md space-y-4">
          <h1 className="text-xl font-black text-center text-card-foreground">نسيت كلمة السر؟</h1>
          <ContactAdminPasswordContent />
          <div className="text-center">
            <Link to="/student/login" className="text-xs text-muted-foreground hover:text-primary">العودة لتسجيل الدخول</Link>
          </div>
        </div>
      </div>
    </div>
  </PageTransition>
);

export default StudentForgotPassword;
