'use client';

import Image from "next/image";
import { motion } from "framer-motion";

export default function CampusFacilities() {
  return (
    <section className="py-24 bg-ivory">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <h2 className="text-4xl font-serif text-navy mb-6">
              Campus Facilities
            </h2>
            <p className="text-navy/60 leading-relaxed mb-6">
              Our campus is designed to provide a safe, inspiring, and modern learning
              environment that reflects the values of Jamia Suffa.
            </p>
            <ul className="list-disc list-inside text-navy/70 space-y-3">
              <li>Spacious classrooms with smart boards</li>
              <li>Science and computer laboratories</li>
              <li>Memorisation hall with quiet study areas</li>
              <li>Large mosque for daily prayers</li>
              <li>Sports field and outdoor playground</li>
              <li>Art and science exhibition galleries</li>
            </ul>
            <button
              className="mt-6 px-6 py-3 bg-antique-gold text-navy font-semibold rounded-full hover:bg-navy hover:text-antique-gold transition-colors"
            >
              Tour Campus
            </button>
          </div>

          <div>
            <Image
              src="/campus-facilities.webp"
              alt="Campus facilities"
              width={600}
              height={400}
              className="rounded-2xl object-cover shadow-lg"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
