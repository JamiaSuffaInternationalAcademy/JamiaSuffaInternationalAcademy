'use client';

import Image from "next/image";
import { motion } from "framer-motion";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const programs = [
  {
    title: "Quran Memorization (Hifz)",
    description: "Full‑time and part‑time programs for memorising the Quran with qualified teachers.",
    image: "/quranic-education.webp",
  },
  {
    title: "Islamic Studies",
    description: "Comprehensive curriculum covering theology, fiqh, hadith, and Arabic language.",
    image: "/academic-learning.webp",
  },
  {
    title: "Primary & Secondary Education",
    description: "Accredited academic program combined with daily Islamic teachings.",
    image: "/academic-learning.webp",
  },
  {
    title: "Co‑Curricular Activities",
    description: "Sports, arts, debating, and leadership camps to develop well‑rounded personalities.",
    image: "/co-curricular-activities.webp",
  },
];

export default function Programs() {
  return (
    <section className="py-24 bg-navy text-ivory">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-serif text-antique-gold mb-4">
            Our Programs
          </h2>
          <p className="text-navy/60 max-w-2xl mx-auto">
            We offer a diverse range of programs designed to nurture the mind, body,
            and spirit of every student.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {programs.map((prog) => (
            <motion.div
              key={prog.title}
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="p-6 bg-ivory rounded-2xl border border-navy/20 hover:border-antique-gold transition-colors duration-300"
            >
              <Image
                src={prog.image}
                alt={prog.title}
                width={400}
                height={250}
                className="rounded-2xl object-cover mb-4 w-full h-48"
              />
              <h3 className="text-xl font-serif text-navy mb-2">{prog.title}</h3>
              <p className="text-navy/60 text-sm line-clamp-3">{prog.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
