'use client';

import { motion } from "framer-motion";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function WhatMakesUsDifferent() {
  return (
    <section className="py-24 bg-ivory">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-serif text-navy mb-4">
            What Makes Us Different
          </h2>
          <p className="text-navy/60 max-w-2xl mx-auto">
            A unique blend of traditional Islamic education and modern pedagogy,
            tailored for the 21st‑century learner.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            className="p-6 bg-navy rounded-2xl hover:bg-antique-gold transition-colors duration-300"
          >
            <div className="text-3xl text-antique-gold mb-3">📚</div>
            <h3 className="text-xl font-semibold text-navy">Integrated Curriculum</h3>
            <p className="text-navy/70 text-sm">
              Quranic studies alongside mathematics, science, and arts.
            </p>
          </motion.div>

          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            className="p-6 bg-navy rounded-2xl hover:bg-antique-gold transition-colors duration-300"
          >
            <div className="text-3xl text-antique-gold mb-3">🏫</div>
            <h3 className="text-xl font-semibold text-navy">Campus Facilities</h3>
            <p className="text-navy/70 text-sm">
              Modern classrooms, science labs, mosque, and sports areas.
            </p>
          </motion.div>

          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            className="p-6 bg-navy rounded-2xl hover:bg-antique-gold transition-colors duration-300"
          >
            <div className="text-3xl text-antique-gold mb-3">🤝</div>
            <h3 className="text-xl font-semibold text-navy">Community & Character</h3>
            <p className="text-navy/70 text-sm">
              Daily dhikr, character workshops, and parental involvement.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
