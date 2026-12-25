'use client';

import { motion } from "framer-motion";
import Image from "next/image";

const fadeIn = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

export default function Hero() {
  return (
    <section
      className="relative min-h-screen bg-cover bg-center"
      style={{ backgroundImage: "url('/hero-campus-students.webp')" }}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 1 }}
        className="absolute inset-0 bg-navy/60"
      />

      <div className="relative flex flex-col min-h-screen pt-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-5xl md:text-7xl font-serif text-navy leading-tight mb-6">
                Excellence in Islamic Education
              </h1>
              <p className="text-lg text-navy/60 mb-8 max-w-xl">
                Nurturing young minds with knowledge, character, and faith since 1995.
              </p>
              <div className="flex flex-wrap gap-4">
                <button
                  className="px-6 py-3 bg-antique-gold text-navy font-semibold rounded-full hover:bg-navy hover:text-antique-gold transition-colors"
                >
                  View Programs
                </button>
                <button
                  className="px-6 py-3 border-2 border-navy text-navy font-semibold rounded-full hover:bg-antique-gold hover:text-navy transition-colors"
                >
                  Enquire Now
                </button>
              </div>
            </div>

            <div className="relative">
              <Image
                src="/hero-campus-students.webp"
                alt="Campus"
                width={500}
                height={400}
                className="rounded-2xl object-cover shadow-2xl"
              />
              {/* Islamic arch shape overlay */}
              <div className="absolute -bottom-6 -left-6 w-24 h-24 bg-navy rounded-full border-4 border-antique-gold opacity-80"></div>
            </div>
          </div>

          {/* Statistics bar overlapping */}
          <div className="mt-16 grid grid-cols-3 gap-6">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={fadeIn}
              className="text-center"
            >
              <div className="text-4xl font-serif text-antique-gold">500+</div>
              <div className="text-navy small">Students</div>
            </motion.div>
            <motion.div initial="hidden" animate="visible" variants={fadeIn} className="text-center">
              <div className="text-4xl font-serif text-antique-gold">25</div>
              <div className="text-navy small">Years</div>
            </motion.div>
            <motion.div initial="hidden" animate="visible" variants={fadeIn} className="text-center">
              <div className="text-4xl font-serif text-antique-gold">100%</div>
              <div className="text-navy small">Hifz Completion</div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
