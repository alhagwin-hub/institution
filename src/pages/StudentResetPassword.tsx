import { useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import PageTransition from "@/components/PageTransition";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import { ContactAdminPasswordContent } from "@/components/ContactAdminPasswordDialog";

const StudentResetPassword = () => {
  useEffect(() => {
    // Password reset via link is disabled: end any recovery session opened by the link.
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") supabase.auth.signOut();
    });
    if (isRecovery) supabase.auth.signOut();
    return () => subscription.unsubscribe();
  }, []);

  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col" dir="rtl">
        <TopBar />
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-4 bg-muted/30">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card-modern p-8 w-full max-w-md">
            <h1 className="text-xl font-black text-center text-card-foreground mb-5">نسيت كلمة السر؟</h1>
            <ContactAdminPasswordContent />
          </motion.div>
        </div>
      </div>
    </PageTransition>
  );
};

export default StudentResetPassword;
