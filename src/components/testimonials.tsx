'use client';

import { motion } from "framer-motion";

const testimonials = [
  {
    name: "Deeni learning",
    role: "Islamic Studies",
    text: "Islamic Studies grounded in Hifz, Tajweed, Fiqh, Hadith and Seerah.",
  },
  {
    name: "Dunyawi learning",
    role: "Modern academics",
    text: "Modern academic learning that builds understanding, curiosity and confidence.",
  },
  {
    name: "Holistic growth",
    role: "Character development",
    text: "A purposeful environment for moral development, character and service.",
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function Testimonials() {
  return (
    <section className="py-24 bg-ivory">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-serif text-navy mb-4">Testimonials</h2>
          <p className="text-navy/60 max-w-2xl mx-auto">
            What our community says about Jamia Suffa.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <motion.div
              key={t.name}
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="p-6 bg-navy rounded-2xl border border-antique-gold/20 hover:border-antique-gold/30 transition-colors duration-300"
            >
              <p className="text-navy/70 text-relaxed mb-4">
                &quot;{t.text}&quot;
              </p>
              <div className="flex items-center justify-between">
                <span className="font-serif text-navy">{t.name}</span>
                <span className="text-navy/60 text-sm">{t.role}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
