import { useState, useEffect, useRef, type RefObject } from "react";

interface PupilProps {
  size?: number;
  maxDistance?: number;
  pupilColor?: string;
  forceLookX?: number;
  forceLookY?: number;
}

const Pupil = ({
  size = 12,
  maxDistance = 5,
  pupilColor = "black",
  forceLookX,
  forceLookY,
}: PupilProps) => {
  const [mouseX, setMouseX] = useState(0);
  const [mouseY, setMouseY] = useState(0);
  const pupilRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMouseX(e.clientX);
      setMouseY(e.clientY);
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const calculatePupilPosition = () => {
    if (!pupilRef.current) return { x: 0, y: 0 };
    if (forceLookX !== undefined && forceLookY !== undefined) {
      return { x: forceLookX, y: forceLookY };
    }
    const pupil = pupilRef.current.getBoundingClientRect();
    const pupilCenterX = pupil.left + pupil.width / 2;
    const pupilCenterY = pupil.top + pupil.height / 2;
    const deltaX = mouseX - pupilCenterX;
    const deltaY = mouseY - pupilCenterY;
    const distance = Math.min(Math.sqrt(deltaX ** 2 + deltaY ** 2), maxDistance);
    const angle = Math.atan2(deltaY, deltaX);
    return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
  };

  const pos = calculatePupilPosition();

  return (
    <div
      ref={pupilRef}
      style={{
        width: size,
        height: size,
        backgroundColor: pupilColor,
        borderRadius: "50%",
        transform: `translate(${pos.x}px, ${pos.y}px)`,
        transition: "transform 0.1s ease-out",
      }}
    />
  );
};

interface EyeBallProps {
  size?: number;
  pupilSize?: number;
  maxDistance?: number;
  eyeColor?: string;
  pupilColor?: string;
  isBlinking?: boolean;
  forceLookX?: number;
  forceLookY?: number;
}

const EyeBall = ({
  size = 48,
  pupilSize = 16,
  maxDistance = 10,
  eyeColor = "white",
  pupilColor = "black",
  isBlinking = false,
  forceLookX,
  forceLookY,
}: EyeBallProps) => {
  const [mouseX, setMouseX] = useState(0);
  const [mouseY, setMouseY] = useState(0);
  const eyeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMouseX(e.clientX);
      setMouseY(e.clientY);
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const calculatePupilPosition = () => {
    if (!eyeRef.current) return { x: 0, y: 0 };
    if (forceLookX !== undefined && forceLookY !== undefined) {
      return { x: forceLookX, y: forceLookY };
    }
    const eye = eyeRef.current.getBoundingClientRect();
    const eyeCenterX = eye.left + eye.width / 2;
    const eyeCenterY = eye.top + eye.height / 2;
    const deltaX = mouseX - eyeCenterX;
    const deltaY = mouseY - eyeCenterY;
    const distance = Math.min(Math.sqrt(deltaX ** 2 + deltaY ** 2), maxDistance);
    const angle = Math.atan2(deltaY, deltaX);
    return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
  };

  const pos = calculatePupilPosition();

  return (
    <div
      ref={eyeRef}
      style={{
        width: size,
        height: isBlinking ? 2 : size,
        backgroundColor: eyeColor,
        borderRadius: "50%",
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transition: "height 0.1s ease-out",
        overflow: "hidden",
      }}
    >
      {!isBlinking && (
        <div
          style={{
            width: pupilSize,
            height: pupilSize,
            backgroundColor: pupilColor,
            borderRadius: "50%",
            transform: `translate(${pos.x}px, ${pos.y}px)`,
            transition: "transform 0.1s ease-out",
          }}
        />
      )}
    </div>
  );
};

export interface AnimatedCharactersProps {
  isTyping: boolean;
  isPasswordVisible: boolean;
  passwordLength: number;
}

export const AnimatedCharacters = ({
  isTyping,
  isPasswordVisible,
  passwordLength,
}: AnimatedCharactersProps) => {
  const [mouseX, setMouseX] = useState(0);
  const [mouseY, setMouseY] = useState(0);
  const [isPurpleBlinking, setIsPurpleBlinking] = useState(false);
  const [isBlackBlinking, setIsBlackBlinking] = useState(false);
  const [isLookingAtEachOther, setIsLookingAtEachOther] = useState(false);
  const [isPurplePeeking, setIsPurplePeeking] = useState(false);
  const purpleRef = useRef<HTMLDivElement>(null);
  const blackRef = useRef<HTMLDivElement>(null);
  const yellowRef = useRef<HTMLDivElement>(null);
  const orangeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMouseX(e.clientX);
      setMouseY(e.clientY);
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useEffect(() => {
    const schedule = () => {
      const t = setTimeout(() => {
        setIsPurpleBlinking(true);
        setTimeout(() => {
          setIsPurpleBlinking(false);
          schedule();
        }, 150);
      }, Math.random() * 4000 + 3000);
      return t;
    };
    const t = schedule();
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const schedule = () => {
      const t = setTimeout(() => {
        setIsBlackBlinking(true);
        setTimeout(() => {
          setIsBlackBlinking(false);
          schedule();
        }, 150);
      }, Math.random() * 4000 + 3000);
      return t;
    };
    const t = schedule();
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (isTyping) {
      setIsLookingAtEachOther(true);
      const timer = setTimeout(() => setIsLookingAtEachOther(false), 800);
      return () => clearTimeout(timer);
    } else {
      setIsLookingAtEachOther(false);
    }
  }, [isTyping]);

  useEffect(() => {
    if (passwordLength > 0 && isPasswordVisible) {
      const t = setTimeout(() => {
        setIsPurplePeeking(true);
        setTimeout(() => setIsPurplePeeking(false), 800);
      }, Math.random() * 3000 + 2000);
      return () => clearTimeout(t);
    } else {
      setIsPurplePeeking(false);
    }
  }, [passwordLength, isPasswordVisible, isPurplePeeking]);

  const calculatePosition = (ref: RefObject<HTMLDivElement>) => {
    if (!ref.current) return { faceX: 0, faceY: 0, bodySkew: 0 };
    const rect = ref.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 3;
    const deltaX = mouseX - centerX;
    const deltaY = mouseY - centerY;
    const faceX = Math.max(-15, Math.min(15, deltaX / 20));
    const faceY = Math.max(-10, Math.min(10, deltaY / 30));
    const bodySkew = Math.max(-6, Math.min(6, -deltaX / 120));
    return { faceX, faceY, bodySkew };
  };

  const purplePos = calculatePosition(purpleRef);
  const blackPos = calculatePosition(blackRef);
  const yellowPos = calculatePosition(yellowRef);
  const orangePos = calculatePosition(orangeRef);

  const hidePassword = passwordLength > 0 && !isPasswordVisible;
  const showPassword = passwordLength > 0 && isPasswordVisible;

  return (
    <div className="relative w-full h-[400px] flex items-end justify-center">
      {/* Purple - back */}
      <div
        ref={purpleRef}
        className="absolute"
        style={{
          left: "calc(50% - 100px)",
          bottom: 0,
          width: "120px",
          height: isTyping || hidePassword ? "440px" : "400px",
          backgroundColor: "#6C3FF5",
          borderRadius: "10px 10px 0 0",
          zIndex: 1,
          transform: showPassword
            ? "skewX(0deg)"
            : isTyping || hidePassword
              ? `skewX(${(purplePos.bodySkew || 0) - 12}deg) translateX(40px)`
              : `skewX(${purplePos.bodySkew || 0}deg)`,
          transformOrigin: "bottom center",
          transition: "transform 0.4s ease-out, height 0.4s ease-out",
        }}
      >
        <div
          className="absolute flex gap-2"
          style={{
            left: showPassword ? "20px" : isLookingAtEachOther ? "55px" : `${45 + purplePos.faceX}px`,
            top: showPassword ? "35px" : isLookingAtEachOther ? "65px" : `${40 + purplePos.faceY}px`,
            transition: "all 0.3s ease-out",
          }}
        >
          <EyeBall
            size={20}
            pupilSize={10}
            isBlinking={isPurpleBlinking}
            forceLookX={showPassword ? (isPurplePeeking ? 4 : -4) : isLookingAtEachOther ? 3 : undefined}
            forceLookY={showPassword ? (isPurplePeeking ? 5 : -4) : isLookingAtEachOther ? 4 : undefined}
          />
          <EyeBall
            size={20}
            pupilSize={10}
            isBlinking={isPurpleBlinking}
            forceLookX={showPassword ? (isPurplePeeking ? 4 : -4) : isLookingAtEachOther ? 3 : undefined}
            forceLookY={showPassword ? (isPurplePeeking ? 5 : -4) : isLookingAtEachOther ? 4 : undefined}
          />
        </div>
      </div>

      {/* Black - middle */}
      <div
        ref={blackRef}
        className="absolute"
        style={{
          left: "calc(50% - 35px)",
          bottom: 0,
          width: "80px",
          height: "320px",
          backgroundColor: "#1a1a1a",
          borderRadius: "10px 10px 0 0",
          zIndex: 2,
          transform: showPassword
            ? "skewX(0deg)"
            : isLookingAtEachOther
              ? `skewX(${(blackPos.bodySkew || 0) * 1.5 + 10}deg) translateX(20px)`
              : isTyping || hidePassword
                ? `skewX(${(blackPos.bodySkew || 0) * 1.5}deg)`
                : `skewX(${blackPos.bodySkew || 0}deg)`,
          transformOrigin: "bottom center",
          transition: "transform 0.4s ease-out",
        }}
      >
        <div
          className="absolute flex gap-1.5"
          style={{
            left: showPassword ? "10px" : isLookingAtEachOther ? "32px" : `${26 + blackPos.faceX}px`,
            top: showPassword ? "28px" : isLookingAtEachOther ? "12px" : `${32 + blackPos.faceY}px`,
            transition: "all 0.3s ease-out",
          }}
        >
          <EyeBall
            size={14}
            pupilSize={7}
            isBlinking={isBlackBlinking}
            forceLookX={showPassword ? -4 : isLookingAtEachOther ? 0 : undefined}
            forceLookY={showPassword ? -4 : isLookingAtEachOther ? -4 : undefined}
          />
          <EyeBall
            size={14}
            pupilSize={7}
            isBlinking={isBlackBlinking}
            forceLookX={showPassword ? -4 : isLookingAtEachOther ? 0 : undefined}
            forceLookY={showPassword ? -4 : isLookingAtEachOther ? -4 : undefined}
          />
        </div>
      </div>

      {/* Orange - front left */}
      <div
        ref={orangeRef}
        className="absolute"
        style={{
          left: "calc(50% - 180px)",
          bottom: 0,
          width: "180px",
          height: "180px",
          backgroundColor: "#FF8A3D",
          borderRadius: "180px 180px 0 0",
          zIndex: 3,
          transform: showPassword ? "skewX(0deg)" : `skewX(${orangePos.bodySkew || 0}deg)`,
          transformOrigin: "bottom center",
          transition: "transform 0.4s ease-out",
        }}
      >
        <div
          className="absolute flex gap-3"
          style={{
            left: showPassword ? "50px" : `${82 + (orangePos.faceX || 0)}px`,
            top: showPassword ? "85px" : `${90 + (orangePos.faceY || 0)}px`,
            transition: "all 0.3s ease-out",
          }}
        >
          <Pupil size={10} forceLookX={showPassword ? -5 : undefined} forceLookY={showPassword ? -4 : undefined} />
          <Pupil size={10} forceLookX={showPassword ? -5 : undefined} forceLookY={showPassword ? -4 : undefined} />
        </div>
      </div>

      {/* Yellow - front right */}
      <div
        ref={yellowRef}
        className="absolute"
        style={{
          left: "calc(50% + 10px)",
          bottom: 0,
          width: "120px",
          height: "200px",
          backgroundColor: "#FFD93D",
          borderRadius: "10px 10px 0 0",
          zIndex: 3,
          transform: showPassword ? "skewX(0deg)" : `skewX(${yellowPos.bodySkew || 0}deg)`,
          transformOrigin: "bottom center",
          transition: "transform 0.4s ease-out",
        }}
      >
        <div
          className="absolute flex gap-3"
          style={{
            left: showPassword ? "20px" : `${52 + (yellowPos.faceX || 0)}px`,
            top: showPassword ? "35px" : `${40 + (yellowPos.faceY || 0)}px`,
            transition: "all 0.3s ease-out",
          }}
        >
          <Pupil size={10} forceLookX={showPassword ? -5 : undefined} forceLookY={showPassword ? -4 : undefined} />
          <Pupil size={10} forceLookX={showPassword ? -5 : undefined} forceLookY={showPassword ? -4 : undefined} />
        </div>
        <div
          className="absolute bg-black rounded-full"
          style={{
            width: "30px",
            height: "3px",
            left: showPassword ? "10px" : `${40 + (yellowPos.faceX || 0)}px`,
            top: showPassword ? "88px" : `${88 + (yellowPos.faceY || 0)}px`,
            transition: "all 0.3s ease-out",
          }}
        />
      </div>
    </div>
  );
};

export default AnimatedCharacters;
