'use client';

import { motion } from "framer-motion";

const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

export default function Statistics() {
  return (
    <section
      className="py-24 relative overflow-hidden bg-[url('/gold-geometric-pattern-Photoroom.png')] bg-cover bg-center"
    >
      <motion.div
        className="absolute inset-0 bg-navy/80"
      />
      <div className="max-w-7xl mx-auto px-6 position-relative">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-12">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeIn}
            className="text-center"
          >
            <div className="text-5xl font-serif text-antique-gold">Deeni</div>
            <div className="text-navy small mt-2">Islamic foundation</div>
          </motion.div>
          <motion.div initial="hidden" animate="visible" variants={fadeIn} className="text-center">
            <div className="text-5xl font-serif text-antique-gold">Dunyawi</div>
            <div className="text-navy small mt-2">Modern academics</div>
          </motion.div>
          <motion.div initial="hidden" animate="visible" variants={fadeIn} className="text-center">
            <div className="text-5xl font-serif text-antique-gold">Character</div>
            <div className="text-navy small mt-2">Moral development</div>
          </motion.div>
          <motion.div initial="hidden" animate="visible" variants={fadeIn} className="text-center">
            <div className="text-5xl font-serif text-antique-gold">Holistic</div>
            <div className="text-navy small mt-2">Whole-child growth</div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
