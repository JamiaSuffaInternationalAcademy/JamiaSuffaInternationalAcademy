'use client';

import Image from "next/image";
import { motion } from "framer-motion";
import { siteConfig } from "@/lib/site-config";

export default function About() {
  return (
    <section className="py-24 bg-ivory">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <h2 className="text-4xl font-serif text-navy mb-6">
              About {siteConfig.academyName}
            </h2>
            <p className="text-navy/70 leading-relaxed mb-6">
              {siteConfig.academyName}, {siteConfig.trustName}, is a beacon of
              Islamic education, combining academic excellence with spiritual growth.
              Our mission is to nurture well-rounded individuals who excel in both
              worldly knowledge and faith.
            </p>
            <ul className="list-disc list-inside text-navy/70 space-y-3">
              <li>Over 25 years of educational excellence</li>
              <li>Comprehensive Quranic and secular curriculum</li>
              <li>Focus on character development and moral values</li>
              <li>Modern facilities with traditional values</li>
            </ul>
            <button
              className="mt-6 px-6 py-3 bg-antique-gold text-navy font-semibold rounded-full hover:bg-navy hover:text-antique-gold transition-colors"
            >
              Learn More
            </button>
          </div>

          <div>
            <Image
              src="/about-academy-library-quran.webp"
              alt="Academy library and Quran"
              width={500}
              height={400}
              className="rounded-2xl object-cover shadow-lg"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
