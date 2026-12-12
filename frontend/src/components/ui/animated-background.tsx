"use client";

// Adapted from ibelick/motion-primitives, discovered on 21st.dev.
// Source and MIT license: THIRD_PARTY_NOTICES.md.
import {
  Children,
  cloneElement,
  useId,
  type ReactElement,
  type HTMLAttributes,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

type ItemProps = HTMLAttributes<HTMLElement> & {
  "data-id": string;
  "data-checked"?: string;
};
type AnimatedBackgroundProps = {
  children: ReactElement<ItemProps>[] | ReactElement<ItemProps>;
  value: string;
  className?: string;
};

export function AnimatedBackground({
  children,
  value,
  className,
}: AnimatedBackgroundProps) {
  const uniqueId = useId();
  const reducedMotion = useReducedMotion();
  return Children.map(children, (child) =>
    cloneElement(child, {
      className: cn("animated-background-item", child.props.className),
      "data-checked": value === child.props["data-id"] ? "true" : "false",
      children: (
        <>
          {value === child.props["data-id"] && (
            <motion.span
              aria-hidden="true"
              layoutId={reducedMotion ? undefined : `background-${uniqueId}`}
              className={cn("animated-background-surface", className)}
              transition={{
                type: "spring",
                bounce: 0,
                duration: reducedMotion ? 0 : 0.16,
              }}
            />
          )}
          <span className="animated-background-content">
            {child.props.children}
          </span>
        </>
      ),
    }),
  );
}
