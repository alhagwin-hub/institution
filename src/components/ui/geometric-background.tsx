import { motion } from "framer-motion";

/**
 * خلفية متحركة بأشكال هندسية ناعمة - تظهر خلف كل عناصر الموقع
 * ثابتة (fixed) لتظل ظاهرة عند التمرير، z-index سالب لتبقى خلف المحتوى.
 */
const GeometricBackground = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
      style={{
        background:
          "linear-gradient(180deg, hsl(187, 60%, 98%) 0%, hsl(187, 50%, 95%) 100%)",
      }}
    >
      {/* شبكة نقاط خفيفة */}
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "radial-gradient(hsl(192 91% 36% / 0.15) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* دائرة كبيرة - أعلى يمين */}
      <motion.div
        className="absolute -top-32 -right-32 w-[28rem] h-[28rem] rounded-full"
        style={{
          background:
            "radial-gradient(circle, hsl(187 85% 53% / 0.25) 0%, transparent 70%)",
        }}
        animate={{ scale: [1, 1.15, 1], rotate: [0, 30, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* دائرة كبيرة - أسفل يسار */}
      <motion.div
        className="absolute -bottom-40 -left-40 w-[32rem] h-[32rem] rounded-full"
        style={{
          background:
            "radial-gradient(circle, hsl(192 91% 36% / 0.18) 0%, transparent 70%)",
        }}
        animate={{ scale: [1, 1.2, 1], rotate: [0, -25, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* مربع دوار - يسار وسط */}
      <motion.div
        className="absolute top-1/3 left-[8%] w-40 h-40 rounded-3xl border border-primary/20"
        style={{
          background:
            "linear-gradient(135deg, hsl(187 85% 53% / 0.08), hsl(192 91% 36% / 0.03))",
        }}
        animate={{ rotate: [0, 360] }}
        transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
      />

      {/* مربع صغير - يمين أسفل */}
      <motion.div
        className="absolute bottom-[20%] right-[12%] w-24 h-24 rounded-2xl border border-primary/25"
        style={{
          background:
            "linear-gradient(135deg, hsl(192 91% 36% / 0.10), transparent)",
        }}
        animate={{ rotate: [45, 405], y: [0, -20, 0] }}
        transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* مثلث - وسط أعلى */}
      <motion.svg
        className="absolute top-[15%] left-1/2 -translate-x-1/2 w-32 h-32"
        viewBox="0 0 100 100"
        animate={{ rotate: [0, 360] }}
        transition={{ duration: 50, repeat: Infinity, ease: "linear" }}
      >
        <polygon
          points="50,10 90,85 10,85"
          fill="none"
          stroke="hsl(187 85% 53% / 0.3)"
          strokeWidth="1.5"
        />
      </motion.svg>

      {/* مثلث صغير - يمين أعلى */}
      <motion.svg
        className="absolute top-[40%] right-[20%] w-20 h-20"
        viewBox="0 0 100 100"
        animate={{ rotate: [360, 0], scale: [1, 1.15, 1] }}
        transition={{ duration: 32, repeat: Infinity, ease: "easeInOut" }}
      >
        <polygon
          points="50,10 90,85 10,85"
          fill="hsl(192 91% 36% / 0.06)"
          stroke="hsl(192 91% 36% / 0.25)"
          strokeWidth="1.2"
        />
      </motion.svg>

      {/* سداسي - أسفل وسط */}
      <motion.svg
        className="absolute bottom-[15%] left-[42%] w-28 h-28"
        viewBox="0 0 100 100"
        animate={{ rotate: [0, -360] }}
        transition={{ duration: 45, repeat: Infinity, ease: "linear" }}
      >
        <polygon
          points="50,5 90,28 90,72 50,95 10,72 10,28"
          fill="none"
          stroke="hsl(187 85% 53% / 0.28)"
          strokeWidth="1.5"
        />
      </motion.svg>

      {/* دوائر صغيرة عائمة */}
      <motion.div
        className="absolute top-[60%] left-[25%] w-3 h-3 rounded-full bg-primary/30"
        animate={{ y: [0, -30, 0], opacity: [0.3, 0.7, 0.3] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-[25%] right-[30%] w-2 h-2 rounded-full bg-primary-glow/50"
        animate={{ y: [0, 25, 0], opacity: [0.4, 0.8, 0.4] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 1 }}
      />
      <motion.div
        className="absolute bottom-[35%] right-[8%] w-4 h-4 rounded-full bg-primary/20"
        animate={{ y: [0, -20, 0], x: [0, 10, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 2 }}
      />
    </div>
  );
};

export default GeometricBackground;
