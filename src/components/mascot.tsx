"use client";

import { useState } from "react";
import { motion } from "motion/react";

export function Mascot({ reduced }: { reduced: boolean }) {
  const [jumps, setJumps] = useState(0);
  return (
    <button
      className="mascot-button"
      aria-label="Fazer Zuno pular"
      onClick={() => setJumps((v) => v + 1)}
    >
      <motion.img
        key={jumps}
        src="/zuno-mascot.png"
        alt="Zuno, uma pedrinha lilás sorridente com um broto elétrico"
        width={160}
        height={160}
        animate={
          reduced
            ? {}
            : jumps > 0
              ? { y: [0, -24, 0, -10, 0], rotate: [0, -7, 7, 0], scaleY: [1, 1.08, 0.9, 1] }
              : { y: [0, -5, 0] }
        }
        transition={
          jumps > 0 ? { duration: 0.65 } : { duration: 3.5, repeat: Infinity, ease: "easeInOut" }
        }
      />
      <span className="mascot-shadow" />
      <span className="mascot-spark spark-one">✦</span>
      <span className="mascot-spark spark-two">✧</span>
    </button>
  );
}
