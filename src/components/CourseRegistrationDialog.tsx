import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useStudentAuth } from "@/contexts/StudentAuthContext";
import { supabase } from "@/integrations/supabase/client";
import { LogIn, Loader2, CheckCircle2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

interface CourseRegistrationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId?: string;
  courseTitle: string;
}

const CourseRegistrationDialog = ({ open, onOpenChange, courseId, courseTitle }: CourseRegistrationDialogProps) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { user, loading: authLoading } = useStudentAuth();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<{ full_name: string; phone: string } | null>(null);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);

  useEffect(() => {
    if (!open || !user) {
      setProfile(null);
      setAlreadyRegistered(false);
      return;
    }
    (async () => {
      const { data: p } = await supabase
        .from("profiles")
        .select("full_name, phone")
        .eq("user_id", user.id)
        .maybeSingle();
      setProfile(p);
      if (courseId) {
        const { data: existing } = await supabase
          .from("course_interests")
          .select("id")
          .eq("user_id", user.id)
          .eq("course_id", courseId)
          .maybeSingle();
        setAlreadyRegistered(!!existing);
      }
    })();
  }, [open, user, courseId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !courseId) return;
    setLoading(true);
    const { error } = await supabase.from("course_interests").insert({
      user_id: user.id,
      course_id: courseId,
      full_name: profile.full_name,
      phone: profile.phone,
      status: "new",
    });
    setLoading(false);
    if (error) {
      toast({ title: t("courses.reg.errorTitle"), description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: t("courses.reg.successTitle"), description: t("courses.reg.successMessage") });
    setAlreadyRegistered(true);
    setTimeout(() => onOpenChange(false), 1500);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right text-xl">{t("courses.reg.title")}</DialogTitle>
          <p className="text-sm text-muted-foreground text-right mt-1">{courseTitle}</p>
        </DialogHeader>

        {authLoading ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : !user ? (
          <div className="py-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary-light flex items-center justify-center mx-auto mb-4">
              <LogIn className="w-7 h-7 text-primary" />
            </div>
            <h3 className="font-bold text-card-foreground mb-2">{t("courses.reg.loginRequired.title")}</h3>
            <p className="text-sm text-muted-foreground mb-5">
              {t("courses.reg.loginRequired.message")}
            </p>
            <div className="flex gap-2">
              <Link
                to="/student/login"
                onClick={() => onOpenChange(false)}
                className="flex-1 gradient-primary text-white font-bold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity"
              >
                {t("courses.reg.login")}
              </Link>
              <Link
                to="/student/register"
                onClick={() => onOpenChange(false)}
                className="flex-1 border border-border text-foreground font-bold py-3 rounded-xl text-sm hover:bg-muted transition-colors"
              >
                {t("courses.reg.createAccount")}
              </Link>
            </div>
          </div>
        ) : alreadyRegistered ? (
          <div className="py-8 text-center">
            <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-7 h-7 text-green-600" />
            </div>
            <h3 className="font-bold text-card-foreground mb-2">{t("courses.reg.alreadyRegistered.title")}</h3>
            <p className="text-sm text-muted-foreground mb-5">{t("courses.reg.alreadyRegistered.message")}</p>
            <Link
              to="/student/dashboard"
              onClick={() => onOpenChange(false)}
              className="inline-block gradient-primary text-white font-bold px-6 py-2.5 rounded-xl text-sm hover:opacity-90 transition-opacity"
            >
              {t("courses.reg.studentDashboard")}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>{t("courses.reg.fullName")}</Label>
              <Input value={profile?.full_name || ""} disabled />
            </div>
            <div className="space-y-2">
              <Label>{t("courses.reg.phone")}</Label>
              <Input value={profile?.phone || ""} disabled dir="ltr" className="text-right" />
            </div>
            <p className="text-xs text-muted-foreground">
              {t("courses.reg.editDataPrefix")}{" "}
              <Link to="/student/dashboard" onClick={() => onOpenChange(false)} className="text-primary font-semibold hover:underline">
                {t("courses.reg.studentDashboard")}
              </Link>
            </p>
            <Button type="submit" className="w-full" disabled={loading || !profile}>
              {loading ? t("courses.reg.submitting") : t("courses.reg.confirmRegister")}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default CourseRegistrationDialog;
