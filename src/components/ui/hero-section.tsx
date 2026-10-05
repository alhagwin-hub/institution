import React from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import SpinVideoModel from "@/components/ui/spin-video-model";
import heroModel from "@/assets/hero-model.mp4.asset.json";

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

          {/* Left (RTL): rotatable institute model */}
          <motion.div
            variants={cardsVariants}
            initial="hidden"
            animate="visible"
            className="relative order-1 lg:order-2 mx-auto lg:mx-0 w-full"
          >
            <div className="relative rounded-3xl overflow-hidden shadow-2xl ring-1 ring-border bg-[hsl(220_10%_9%)]">
              <SpinVideoModel src={heroModel.url} className="aspect-[27/20] w-full" />
              <p className="pointer-events-none absolute bottom-3 inset-x-0 text-center text-xs text-muted-foreground/80">
                اسحب لتدوير المجسم
              </p>
            </div>
            {/* keep props referenced */}
            <span className="hidden">{imageUrl1}{imageUrl2}</span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

export default FinancialHero;
