"use client";

// Adapted from ibelick/motion-primitives, discovered on 21st.dev.
// Source and MIT license: THIRD_PARTY_NOTICES.md.
import type { CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const elements = {
  span: motion.span,
  p: motion.p,
  h2: motion.h2,
  h3: motion.h3,
};
export type TextShimmerProps = {
  children: string;
  as?: keyof typeof elements;
  className?: string;
  duration?: number;
  spread?: number;
};

export function TextShimmer({
  children,
  as = "p",
  className,
  duration = 2,
  spread = 2,
}: TextShimmerProps) {
  const reducedMotion = useReducedMotion();
  const Component = elements[as];
  return (
    <Component
      className={cn("text-shimmer", className)}
      initial={false}
      animate={
        reducedMotion
          ? { backgroundPosition: "0% center" }
          : { backgroundPosition: ["100% center", "0% center"] }
      }
      transition={{
        repeat: reducedMotion ? 0 : Infinity,
        duration,
        ease: "linear",
      }}
      style={{ "--spread": `${children.length * spread}px` } as CSSProperties}
    >
      {children}
    </Component>
  );
}
