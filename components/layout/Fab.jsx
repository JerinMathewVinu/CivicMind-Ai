"use client";

import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

export function Fab() {
  const router = useRouter();

  return (
    <div className="fixed bottom-24 right-5 z-50">
      {/* Main FAB */}
      <motion.button
        id="fab-main"
        onClick={() => router.push("/helper/submit")}
        className="w-14 h-14 rounded-full text-white flex items-center justify-center"
        style={{
          background: "linear-gradient(135deg, hsl(200,65%,48%) 0%, hsl(220,75%,38%) 100%)",
          boxShadow: "0 8px 24px hsla(200,65%,48%,0.45)",
        }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
      >
        <Plus className="w-6 h-6" />
      </motion.button>
    </div>
  );
}
