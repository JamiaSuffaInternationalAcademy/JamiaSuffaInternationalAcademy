'use client';

import Image from "next/image";
import { motion } from "framer-motion";

export default function AdmissionsBanner() {
  return (
    <section
      className="py-24 relative bg-antique-gold overflow-hidden"
      style={{ backgroundImage: "url('/admissions-banner.webp')" }}
    >
      <motion.div
        className="absolute inset-0 bg-navy/70"
      />
      <div className="max-w-7xl mx-auto px-6 text-center position-relative">
        <div className="relative px-8 py-20">
          <h2 className="text-5xl font-serif text-navy mb-4">
            Admissions Open for 2025‑2026
          </h2>
          <p className="text-navy/80 text-lg mb-8">
            Join our vibrant learning community. Applications are now open for
            students from Pre‑K to Grade 12.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              className="px-6 py-3 bg-navy text-ivory font-semibold rounded-full hover:bg-antique-gold hover:text-navy transition-colors"
            >
              Apply Now
            </button>
            <button
              className="px-6 py-3 border-2 border-navy text-navy font-semibold rounded-full hover:bg-navy hover:text-ivory transition-colors"
            >
              Schedule Visit
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
