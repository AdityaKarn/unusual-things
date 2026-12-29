"use client";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";

/** Loads only the animation features used here, and honours reduced-motion settings everywhere. */
export function Motion({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.2, ease: "easeOut" }}>{children}</MotionConfig>
    </LazyMotion>
  );
}
