import { useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, RotateCcw, ExternalLink, Timer, Target, AlertTriangle } from "lucide-react";
import PageTransition from "@/components/PageTransition";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";

const TEXTS_AR = [
  "التدريب المستمر على الطباعة يرفع سرعتك ويقلل أخطاءك مع مرور الوقت.",
  "معهد بناء المستقبل المشرق العالي للتدريب يقدم برامج تدريبية معتمدة في الحاسب الآلي.",
  "اجلس باعتدال وضع يديك على الصف الأوسط من لوحة المفاتيح قبل بدء التمرين.",
];
const TEXTS_EN = [
  "Practice typing every day to improve your speed and accuracy over time.",
  "The quick brown fox jumps over the lazy dog while the keyboard keys click.",
  "Consistent training builds muscle memory and reduces typing mistakes.",
];

const EXTERNAL_TEST =
  "https://maher-typing.com/exercises?id=eyJpdiI6IjkzUGZTdDg1Mm9ZOFA1MDBkV3hobblE9PSIsInZhbHVlIjoidUg0ejY2NjVDbFpaVVV0VlZpWC80UT09IiwibWFjIjoiYTZlMTQ0MjBhZmRiZTBhZjI0NWUzNTBjNGFmYmQyMDkxZjY4NmY1NjY2Y2I2ZjA0MjljNGQwNGI2YmE3YjhjMiIsInRhZyI6IiJ9";

const Stat = ({ icon: Icon, label, value }: { icon: any; label: string; value: string }) => (
  <div className="card-modern p-4 text-center">
    <Icon className="w-5 h-5 text-primary mx-auto mb-1.5" />
    <p className="text-xl font-black text-card-foreground">{value}</p>
    <p className="text-[11px] text-muted-foreground">{label}</p>
  </div>
);

const TypingPracticePage = () => {
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const target = (lang === "ar" ? TEXTS_AR : TEXTS_EN)[index];

  useEffect(() => {
    if (!startedAt || done) return;
    const id = setInterval(() => setElapsed((Date.now() - startedAt) / 1000), 200);
    return () => clearInterval(id);
  }, [startedAt, done]);

  const errors = useMemo(
    () => typed.split("").filter((ch, i) => ch !== target[i]).length,
    [typed, target],
  );
  const words = typed.trim() ? typed.trim().split(/\s+/).length : 0;
  const minutes = elapsed / 60;
  const wpm = minutes > 0 ? Math.round(words / minutes) : 0;
  const accuracy = typed.length ? Math.max(0, Math.round(((typed.length - errors) / typed.length) * 100)) : 100;

  const reset = (nextIndex = index) => {
    setIndex(nextIndex);
    setTyped("");
    setStartedAt(null);
    setElapsed(0);
    setDone(false);
    inputRef.current?.focus();
  };

  const onChange = (v: string) => {
    if (done) return;
    if (!startedAt) setStartedAt(Date.now());
    setTyped(v);
    if (v.length >= target.length) setDone(true);
  };

  return (
    <PageTransition>
      <Seo
        title="التدريب على الطباعة"
        description="تدرب على الطباعة بلوحة المفاتيح مع قياس السرعة وعدد الكلمات والأخطاء في معهد بناء المستقبل المشرق."
        canonicalPath="/typing"
      />
      <div className="min-h-screen flex flex-col bg-muted/30">
        <TopBar />
        <Navbar />

        <div className="container py-10 flex-1 space-y-6">
          <div className="card-modern p-6 flex flex-col md:flex-row md:items-center gap-4 justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center shrink-0">
                <Keyboard className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-black text-card-foreground">التدريب على الطباعة</h1>
                <p className="text-xs text-muted-foreground">اكتب النص كما هو، وسنقيس سرعتك ودقتك وعدد أخطائك.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={lang}
                onChange={(e) => { setLang(e.target.value as "ar" | "en"); reset(0); }}
                className="input-base text-xs w-auto"
              >
                <option value="ar">عربي</option>
                <option value="en">English</option>
              </select>
              <a
                href={EXTERNAL_TEST}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-xs font-bold px-4 py-2.5 rounded-xl border border-border hover:bg-muted"
              >
                <ExternalLink className="w-4 h-4" /> اختبار الطباعة المعتمد
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Stat icon={Timer} label="الزمن (ثانية)" value={elapsed.toFixed(0)} />
            <Stat icon={Keyboard} label="الكلمات في الدقيقة" value={String(wpm)} />
            <Stat icon={Target} label="الدقة" value={`${accuracy}%`} />
            <Stat icon={AlertTriangle} label="عدد الأخطاء" value={String(errors)} />
          </div>

          <div className="card-modern p-6 space-y-4">
            <p
              className="text-lg leading-relaxed font-semibold"
              dir={lang === "ar" ? "rtl" : "ltr"}
            >
              {target.split("").map((ch, i) => {
                const state = i >= typed.length ? "pending" : typed[i] === ch ? "ok" : "bad";
                return (
                  <span
                    key={i}
                    className={
                      state === "ok" ? "text-primary" : state === "bad" ? "text-destructive underline" : "text-muted-foreground"
                    }
                  >
                    {ch}
                  </span>
                );
              })}
            </p>

            <textarea
              ref={inputRef}
              value={typed}
              onChange={(e) => onChange(e.target.value)}
              rows={4}
              dir={lang === "ar" ? "rtl" : "ltr"}
              placeholder="ابدأ الكتابة هنا…"
              className="input-base text-base"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => reset()} className="inline-flex items-center gap-2 border border-border text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-muted">
                <RotateCcw className="w-4 h-4" /> إعادة المحاولة
              </button>
              <button
                onClick={() => reset((index + 1) % (lang === "ar" ? TEXTS_AR.length : TEXTS_EN.length))}
                className="inline-flex items-center gap-2 gradient-primary text-white text-xs font-bold px-4 py-2.5 rounded-xl"
              >
                نص آخر
              </button>
              {done && (
                <span className="text-xs font-bold text-primary">
                  أحسنت! أنهيت التمرين بسرعة {wpm} كلمة/دقيقة ودقة {accuracy}%.
                </span>
              )}
            </div>
          </div>
        </div>

        <Footer />
      </div>
    </PageTransition>
  );
};

export default TypingPracticePage;
