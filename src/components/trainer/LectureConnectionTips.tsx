import { WifiOff } from "lucide-react";

// Practical guidance for the public Jitsi server's occasional "Disconnected" dialog.
export default function LectureConnectionTips() {
  return (
    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm leading-7">
      <p className="font-bold inline-flex items-center gap-2 text-foreground">
        <WifiOff className="w-4 h-4 text-primary" /> إذا ظهرت رسالة «فُصِل الاتصال لديك»
      </p>
      <ul className="mt-2 list-disc pr-5 space-y-1 text-muted-foreground">
        <li>اضغطي <b className="text-foreground">«انضم مجددًا الآن»</b> ولا تنتظري العدّاد، وسترجعين لنفس الغرفة مع الطالبات.</li>
        <li><b className="text-foreground">لا تضغطي «إنهاء»</b> في الموقع؛ وإذا قفلتِ صفحة الاجتماع ارجعي من زر «ادخل المحاضرة».</li>
        <li>الأفضل تقديم المحاضرة من <b className="text-foreground">كمبيوتر</b> بمتصفح Chrome.</li>
        <li>أول مرة تفتحين المحاضرة من <b className="text-foreground">الجوال</b> تظهر رسالة «The conference has not yet started»: اضغطي <b className="text-foreground">Log-in</b> وسجّلي بحساب Google، وبعدها تبدأ المحاضرة وتدخل الطالبات.</li>
        <li>مشاركة الشاشة لا تعمل من متصفح الجوال؛ إذا تحتاجينها قدّمي من الكمبيوتر.</li>
        <li>إذا كنتِ على الجوال: لا تقفلي الشاشة ولا تنتقلي لتطبيق آخر أثناء المحاضرة، لأن الجوال يقطع الاتصال في الخلفية.</li>
        <li>أغلقي أي برنامج اجتماعات آخر مفتوح (Teams أو Zoom)، ويُفضّل الواي فاي بدل بيانات الجوال.</li>
      </ul>
    </div>
  );
}
