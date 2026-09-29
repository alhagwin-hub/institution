import Seo from "@/components/Seo";
import { useEffect, useRef, useState } from "react";
import { Bot, Send, User, Loader2 } from "lucide-react";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type Msg = { role: "user" | "assistant"; content: string };

const FN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/institute-chat`;

const AssistantPage = () => {
  const { t, lang, dir } = useLanguage();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || loading) return;
    const next: Msg[] = [...messages, { role: "user", content: question }];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("login");
      const res = await fetch(FN_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ messages: next, lang }),
      });

      if (res.status === 401) throw new Error("login");
      if (res.status === 429) throw new Error("rate");
      if (!res.ok || !res.body) throw new Error("err");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantText = "";
      setMessages([...next, { role: "assistant", content: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 1);
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (data === "[DONE]") continue;
          try {
            const delta = JSON.parse(data)?.choices?.[0]?.delta?.content;
            if (delta) {
              assistantText += delta;
              setMessages([...next, { role: "assistant", content: assistantText }]);
            }
          } catch {
            /* ignore partial chunk */
          }
        }
      }
    } catch (e) {
      const rate = e instanceof Error && e.message === "rate";
      if (e instanceof Error && e.message === "login") {
        toast.error(lang === "en" ? "Please log in to use the digital assistant." : "الرجاء تسجيل الدخول لاستخدام المساعد الرقمي.");
        setMessages(messages);
        return;
      }
      toast.error(rate ? t("assistant.rateLimit") : t("assistant.error"));
      setMessages(next);
    } finally {
      setLoading(false);
    }
  };

  const suggestions = [t("assistant.q1"), t("assistant.q2"), t("assistant.q3")];

  return (
    <PageTransition>
      <Seo
        title={"المساعد الرقمي | معهد بناء المستقبل المشرق"}
        description={"اسأل المساعد الرقمي عن الدورات والمناهج وطريقة التسجيل والدفع في معهد بناء المستقبل المشرق العالي للتدريب."}
        path="/assistant"
      />
      <div className="min-h-screen flex flex-col" dir={dir}>
        <TopBar />
        <Navbar />

        <main className="container flex-1 py-10">
          <header className="text-center mb-6">
            <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-4 shadow-sm">
              <Bot className="w-7 h-7 text-primary-foreground" />
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-foreground">{t("assistant.hero.title")}</h1>
            <p className="text-muted-foreground text-sm mt-2">{t("assistant.hero.subtitle")}</p>
          </header>

          <section className="card-modern max-w-3xl mx-auto flex flex-col h-[60vh] min-h-[420px] overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && (
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 text-primary-foreground" />
                    </div>
                    <p className="bg-muted rounded-2xl px-4 py-2.5 text-sm text-foreground">{t("assistant.welcome")}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {suggestions.map((s) => (
                      <Button key={s} variant="outline" size="sm" onClick={() => send(s)}>
                        {s}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, i) => (
                <div key={i} className={cn("flex gap-3", m.role === "user" && "flex-row-reverse")}>
                  <div
                    className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                      m.role === "user" ? "bg-muted" : "gradient-primary",
                    )}
                  >
                    {m.role === "user" ? (
                      <User className="w-4 h-4 text-foreground" />
                    ) : (
                      <Bot className="w-4 h-4 text-primary-foreground" />
                    )}
                  </div>
                  <p
                    className={cn(
                      "rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap max-w-[80%]",
                      m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
                    )}
                  >
                    {m.content}
                  </p>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <Loader2 className="w-4 h-4 animate-spin" />
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="border-t border-border p-3 flex items-center gap-2"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("assistant.placeholder")}
                disabled={loading}
              />
              <Button type="submit" size="icon" disabled={loading || !input.trim()} aria-label={t("assistant.send")}>
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </section>

          <p className="text-center text-xs text-muted-foreground mt-3">{t("assistant.scope")}</p>
        </main>

        <Footer />
      </div>
    </PageTransition>
  );
};

export default AssistantPage;
