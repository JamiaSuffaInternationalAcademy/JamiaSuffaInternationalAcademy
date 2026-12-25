'use client';

import Image from "next/image";
import { motion } from "framer-motion";

const testimonials = [
  {
    name: "Dr. Aisha Khan",
    role: "Parent",
    text: "Jamia Suffa has transformed my child's relationship with learning. The balance of faith and academia is perfect.",
    image: "/student-placeholder.webp",
  },
  {
    name: "Ustadh Muhammad Ali",
    role: "Teacher",
    text: "Teaching here is a blessing. The supportive environment and modern resources empower both students and staff.",
    image: "/parent-01-placeholder.webp",
  },
  {
    name: "Fatima Sheikh",
    role: "Alumna",
    text: "Graduating from Jamia Suffa gave me the knowledge and character to serve my community with confidence.",
    image: "/parent-02-placeholder.webp",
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
              <Image
                src={t.image}
                alt={t.name}
                width={80}
                height={80}
                className="rounded-full w-16 h-16 object-cover mb-4"
              />
              <p className="text-navy/70 text-relaxed mb-4">
                "{t.text}"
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
