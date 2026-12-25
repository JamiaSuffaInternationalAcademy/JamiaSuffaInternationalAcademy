'use client';

import { motion } from "framer-motion";

export default function VisionMission() {
  return (
    <section className="py-24 bg-navy text-ivory">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-2 gap-16 items-center">
          <div>
            <h2 className="text-4xl font-serif text-antique-gold mb-6">
              Our Vision
            </h2>
            <p className="text-navy/60 leading-relaxed mb-6">
              To become a leading institution of Islamic learning that nurtures
              generations of faithful scholars, professionals, and community leaders
              grounded in knowledge and righteousness.
            </p>
            <ul className="list-disc list-inside text-navy/60 space-y-3">
              <li>Integrating Quranic education with modern sciences</li>
              <li>Cultivating moral character (akhlaq) in every student</li>
              <li>Producing graduates who contribute positively to society</li>
            </ul>
          </div>

          <div>
            <h2 className="text-4xl font-serif text-antique-gold mb-6">
              Our Mission
            </h2>
            <p className="text-navy/60 leading-relaxed mb-6">
              To provide a holistic educational environment where students excel
              academically while strengthening their connection to Islam. We commit
              to:
            </p>
            <ol className="list-decimal list-inside text-navy/60 space-y-3">
              <li>Delivering a balanced curriculum of Deen and Dunya</li>
              <li>Empowering students with critical thinking and creativity</li>
              <li>Instilling a lifelong love for learning and worship</li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
