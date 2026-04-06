"use client";

import { ChevronDown } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";


const FilterSection = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <motion.div
      layout
      transition={{
        type: "spring",
        stiffness: 260,
        damping: 30,
      }}
      className="rounded-lg bg-gray-50 overflow-hidden m-2"
    >
      {/* Заголовок */}
      <div
        className="flex justify-between items-center px-4 py-3 bg-b-second cursor-pointer select-none"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <span className="font-medium text-y-first">
          {title}
        </span>

        <motion.div
          animate={{ rotate: isExpanded ? 0 : 180 }}
          transition={{ duration: 0.25 }}
        >
          <ChevronDown size={16} className="text-y-first" />
        </motion.div>
      </div>

      {/* Контент */}
      <motion.div
        layout
        initial={false}
        animate={{
          height: isExpanded ? "auto" : 0,
        }}
        transition={{
          type: "spring",
          stiffness: 260,
          damping: 30,
        }}
        className="overflow-hidden"
      >
        <div className="p-4 space-y-3 text-sm">
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default FilterSection;