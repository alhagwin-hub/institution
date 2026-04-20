import React from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Globe, Phone, MapPin } from "lucide-react";

const InfoIcon = ({ type }: { type: "website" | "phone" | "address" }) => {
  const icons = {
    website: <Globe className="w-4 h-4" />,
    phone: <Phone className="w-4 h-4" />,
    address: <MapPin className="w-4 h-4" />,
  };
  return (
    <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary/10 text-primary shrink-0">
      {icons[type]}
    </span>
  );
};

interface HeroSectionProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  logo?: {
    url: string;
    alt: string;
    text?: string;
  };
  slogan?: string;
  title: React.ReactNode;
  subtitle: string;
  callToAction: {
    text: string;
    href: string;
  };
  backgroundImage: string;
  contactInfo: {
    website: string;
    phone: string;
    address: string;
  };
}

const HeroSection = React.forwardRef<HTMLDivElement, HeroSectionProps>(
  (
    {
      className,
      logo,
      slogan,
      title,
      subtitle,
      callToAction,
      backgroundImage,
      contactInfo,
      ...props
    },
    ref
  ) => {
    const containerVariants = {
      hidden: { opacity: 0 },
      visible: {
        opacity: 1,
        transition: { staggerChildren: 0.15, delayChildren: 0.2 },
      },
    };

    const itemVariants = {
      hidden: { y: 20, opacity: 0 },
      visible: {
        y: 0,
        opacity: 1,
        transition: { duration: 0.5, ease: "easeOut" as const },
      },
    };

    return (
      <section
        ref={ref}
        className={cn(
          "relative w-full min-h-[640px] lg:min-h-[720px] overflow-hidden bg-background",
          className
        )}
        {...props}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[640px] lg:min-h-[720px]">
          {/* Left: Content */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="relative z-10 flex flex-col justify-between p-6 sm:p-10 lg:p-14"
          >
            {/* Top: Logo + Main */}
            <div className="space-y-10 lg:space-y-14">
              {logo && (
                <motion.div variants={itemVariants} className="flex items-center gap-3">
                  <img
                    src={logo.url}
                    alt={logo.alt}
                    className="w-12 h-12 rounded-xl object-cover ring-1 ring-border"
                  />
                  <div className="flex flex-col">
                    {logo.text && (
                      <span className="font-black text-foreground text-lg leading-tight">
                        {logo.text}
                      </span>
                    )}
                    {slogan && (
                      <span className="text-xs text-muted-foreground">{slogan}</span>
                    )}
                  </div>
                </motion.div>
              )}

              <div className="space-y-6">
                <motion.h1
                  variants={itemVariants}
                  className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-black text-foreground leading-[1.05] tracking-tight"
                >
                  {title}
                </motion.h1>

                <motion.p
                  variants={itemVariants}
                  className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed"
                >
                  {subtitle}
                </motion.p>

                <motion.div variants={itemVariants}>
                  <a
                    href={callToAction.href}
                    className="group inline-flex items-center gap-2 gradient-primary text-white font-bold px-7 py-3.5 rounded-2xl text-sm shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:-translate-y-0.5 transition-all"
                  >
                    {callToAction.text}
                    <span className="inline-block transition-transform group-hover:translate-x-1">
                      ←
                    </span>
                  </a>
                </motion.div>
              </div>
            </div>

            {/* Bottom: Contact info */}
            <motion.div
              variants={itemVariants}
              className="mt-12 lg:mt-0 pt-8 border-t border-border"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="flex items-center gap-3">
                  <InfoIcon type="website" />
                  <span className="text-sm text-foreground/80 truncate">
                    {contactInfo.website}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <InfoIcon type="phone" />
                  <span className="text-sm text-foreground/80 truncate" dir="ltr">
                    {contactInfo.phone}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <InfoIcon type="address" />
                  <span className="text-sm text-foreground/80 truncate">
                    {contactInfo.address}
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* Right: Image with clip-path animation */}
          <motion.div
            initial={{ clipPath: "inset(0 0 0 100%)" }}
            animate={{ clipPath: "inset(0 0 0 0%)" }}
            transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1] }}
            className="relative min-h-[320px] lg:min-h-full overflow-hidden"
          >
            <img
              src={backgroundImage}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
            />
            {/* Brand-tinted gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-tr from-primary/30 via-primary/10 to-transparent" />
            {/* Soft edge fade into the page on desktop */}
            <div className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-background to-transparent" />
          </motion.div>
        </div>
      </section>
    );
  }
);

HeroSection.displayName = "HeroSection";

export { HeroSection };
