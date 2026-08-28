import React, { useState, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";

interface NeuomorphicCardProps {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "pressed" | "floating" | "glass";
  interactive?: boolean;
  glowColor?: string;
}

const NeuomorphicCard: React.FC<NeuomorphicCardProps> = ({
  children,
  className,
  variant = "default",
  interactive = false,
  glowColor = "blue"
}) => {
  const [isPressed, setIsPressed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Mouse tracking for 3D tilt effect
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  
  const mouseXSpring = useSpring(x);
  const mouseYSpring = useSpring(y);
  
  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["15deg", "-15deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-15deg", "15deg"]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current || !interactive) return;
    
    const rect = ref.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    const xPct = mouseX / width - 0.5;
    const yPct = mouseY / height - 0.5;
    
    x.set(xPct);
    y.set(yPct);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
    setIsHovered(false);
  };

  const getVariantClasses = () => {
    const baseClasses = "relative overflow-hidden transition-all duration-300";
    
    switch (variant) {
      case "pressed":
        return cn(
          baseClasses,
          "bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900",
          "shadow-inner border border-gray-300 dark:border-gray-700"
        );
      case "floating":
        return cn(
          baseClasses,
          "bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800",
          "shadow-2xl border border-gray-200 dark:border-gray-700"
        );
      case "glass":
        return cn(
          baseClasses,
          "backdrop-blur-xl bg-white/10 dark:bg-black/10",
          "shadow-xl border border-white/20 dark:border-white/10"
        );
      default:
        return cn(
          baseClasses,
          "bg-gradient-to-br from-gray-50 to-white dark:from-gray-900 dark:to-gray-800",
          isPressed 
            ? "shadow-inner" 
            : "shadow-lg",
          "border border-gray-200 dark:border-gray-700"
        );
    }
  };

  const glowColors = {
    blue: "rgba(59, 130, 246, 0.3)",
    purple: "rgba(147, 51, 234, 0.3)",
    pink: "rgba(236, 72, 153, 0.3)",
    green: "rgba(34, 197, 94, 0.3)",
    orange: "rgba(249, 115, 22, 0.3)",
  };

  return (
    <div
      ref={ref}
      className={cn(getVariantClasses(), className, "rounded-2xl p-6")}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => interactive && setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      onMouseDown={() => interactive && setIsPressed(true)}
      onMouseUp={() => interactive && setIsPressed(false)}
    >
      {/* Glow Effect */}
      {isHovered && interactive && (
        <motion.div
          className="absolute -inset-1 rounded-2xl opacity-75 blur-lg"
          style={{
            background: `radial-gradient(circle, ${glowColors[glowColor as keyof typeof glowColors]} 0%, transparent 70%)`,
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.75 }}
          exit={{ opacity: 0 }}
        />
      )}

      {/* Content */}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
};

export default NeuomorphicCard;