import Seo from "@/components/Seo";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import NewsContent from "@/components/news/NewsContent";

const NewsPage = () => (
  <PageTransition>
    <Seo title="الأخبار والمسؤولية المجتمعية | معهد بناء المستقبل المشرق" description="أخبار المعهد ومبادرات المسؤولية المجتمعية: خدمة مجتمعية، دورات مجانية، شراكات، فعاليات توعوية ومسابقات." path="/news" />
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <Navbar />
      <NewsContent />
      <Footer />
    </div>
  </PageTransition>
);

export default NewsPage;
