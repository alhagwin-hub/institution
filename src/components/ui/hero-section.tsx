import React from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface FinancialHeroProps {
  title: React.ReactNode;
  description: string;
  buttonText: string;
  buttonLink: string;
  imageUrl1: string;
  imageUrl2: string;
  className?: string;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.2 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const cardsVariants = {
  hidden: { opacity: 0, x: -50 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.8,
      ease: "easeOut" as const,
      staggerChildren: 0.3,
    },
  },
};

const cardItemVariants = {
  hidden: { opacity: 0, x: -30 },
  visible: { opacity: 1, x: 0 },
};

export const FinancialHero = ({
  title,
  description,
  buttonText,
  buttonLink,
  imageUrl1,
  imageUrl2,
  className,
}: FinancialHeroProps) => {
  const gridBackgroundStyle = {
    backgroundImage:
      "linear-gradient(hsl(var(--border)) 1px, transparent 1px), linear-gradient(to right, hsl(var(--border)) 1px, transparent 1px)",
    backgroundSize: "3rem 3rem",
  };

  return (
    <section
      className={cn(
        "relative w-full overflow-hidden bg-background",
        "py-16 md:py-24 lg:py-28",
        className
      )}
    >
      {/* Subtle grid background */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
        style={gridBackgroundStyle}
      />
      {/* Soft brand glow */}
      <div
        aria-hidden
        className="absolute -top-32 -right-32 w-[28rem] h-[28rem] rounded-full bg-primary/15 blur-3xl"
      />
      <div
        aria-hidden
        className="absolute -bottom-32 -left-32 w-[24rem] h-[24rem] rounded-full bg-primary-light/20 blur-3xl"
      />

      <div className="container relative z-10">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center"
        >
          {/* Right (RTL): Text content */}
          <div className="text-center lg:text-right order-2 lg:order-1">
            <motion.h1
              variants={itemVariants}
              className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-black text-foreground leading-[1.1] tracking-tight mb-6"
            >
              {title}
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="text-base md:text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0 leading-relaxed mb-8"
            >
              {description}
            </motion.p>

            <motion.div variants={itemVariants}>
              <Button
                asChild
                size="lg"
                className="gradient-primary text-white font-bold px-7 h-12 rounded-2xl shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:opacity-95 group"
              >
                <a href={buttonLink} className="inline-flex items-center gap-2">
                  {buttonText}
                  <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                </a>
              </Button>
            </motion.div>
          </div>

          {/* Left (RTL): Stacked card images */}
          <motion.div
            variants={cardsVariants}
            initial="hidden"
            animate="visible"
            className="relative order-1 lg:order-2 mx-auto lg:mx-0 w-full max-w-md lg:max-w-none h-[380px] sm:h-[440px] lg:h-[520px]"
          >
            {/* Back card */}
            <motion.div
              variants={cardItemVariants}
              whileHover={{ rotate: -8, y: -6 }}
              transition={{ type: "spring", stiffness: 200, damping: 18 }}
              className="absolute top-6 right-4 lg:right-12 w-[68%] h-[78%] rounded-3xl overflow-hidden shadow-2xl ring-1 ring-border rotate-[-6deg] origin-bottom-right"
            >
              <img
                src={imageUrl1}
                alt="قاعة تدريب في معهد بناء المستقبل المشرق العالي للتدريب"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/30 via-transparent to-transparent" />
            </motion.div>

            {/* Front card */}
            <motion.div
              variants={cardItemVariants}
              whileHover={{ rotate: 4, y: -10 }}
              transition={{ type: "spring", stiffness: 200, damping: 18 }}
              className="absolute bottom-0 left-0 lg:left-4 w-[72%] h-[82%] rounded-3xl overflow-hidden shadow-2xl ring-1 ring-border rotate-[3deg] origin-bottom-left bg-card"
            >
              <img
                src={imageUrl2}
                alt="متدربون خلال دورة معتمدة في معهد بناء المستقبل المشرق"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-bl from-primary/20 via-transparent to-transparent" />
            </motion.div>

            {/* Decorative dots */}
            <div className="absolute top-2 left-2 w-3 h-3 rounded-full bg-primary/60" />
            <div className="absolute bottom-4 right-2 w-2 h-2 rounded-full bg-primary-light" />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

export default FinancialHero;
