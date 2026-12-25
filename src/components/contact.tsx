'use client';

import Image from "next/image";
import { motion } from "framer-motion";
import { siteConfig } from "@/lib/site-config";

export default function Contact() {
  return (
    <section className="py-24 bg-navy text-ivory">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-3 gap-12">
          <div>
            <h2 className="text-4xl font-serif text-antique-gold mb-6">
              Contact Information
            </h2>
            <address className="space-y-4">
              <p className="text-navy/80">
                <span className="font-medium">Address:</span>
                <a href={siteConfig.maps} target="_blank" rel="noreferrer">{siteConfig.address}</a>
              </p>
              <p className="text-navy/80">
                <span className="font-medium">Phone:</span>
                <a href={siteConfig.phoneHref}>{siteConfig.phone}</a>
              </p>
              <p className="text-navy/80">
                <span className="font-medium">Email:</span>
                <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>
              </p>
            </address>
          </div>

          <div>
            <h3 className="text-2xl font-serif text-antique-gold mb-4">Follow Us</h3>
            <div className="flex gap-6">
              <a
                href={siteConfig.instagram}
                target="_blank"
                rel="noreferrer"
                className="text-navy/80 hover:text-antique-gold transition-colors"
              >
                <span className="sr-only">Instagram</span>
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-6 h-6"
                >
                  <path d="M17 2.01C14.01 2.01 11 4.99 11 8.00C11 11.01 14.01 14.01 17 14.01C19.99 14.01 23 11.01 23 8.00C23 4.99 19.99 2.01 17 2.01ZM12 5.10L10.59 7.63L7.95 5.00L9.42 2.65L12 5.10ZM12 17.63L15.59 15.10L18.05 17.53L16.58 20.13L12 17.63Z"/>
                </svg>
              </a>
              <a
                href={siteConfig.website}
                target="_blank"
                rel="noreferrer"
                className="text-navy/80 hover:text-antique-gold transition-colors"
              >
                <span className="sr-only">Website</span>
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-6 h-6"
                >
                  <path d="M23.953 4.597c-.805 1.444-1.882 2.646-3.141 3.579 1.292.634 2.29.07 3.141-.957-.839 1.794-2.318 2.067-3.504 1.296-.061.107-.123.127-.206.084.944 1.527 2.219 2.29 3.58 1.166.025.232-.017.327-.18.026-.232 1.64-2.716 2.696-4.368 1.378-1.64 2.097-3.617 1.666-5.574-.054-.399-.185-.777-.38-1.127 1.128.678 2.53 1.517 3.684 2.26 1.062-.805 1.784-1.957 2.357-3.342-.567 1.361-1.357 2.557-2.29 3.536-1.589.276-3.272.093-4.688-.158m-12.326 10.157c-.695-.089-1.297-.376-1.795-.956 1.418 1.177 2.729 2.107 3.736 3.366-.132.37-.32.689-.57.923-.407.327-1.06.398-1.503.112-.778-.566 1.532-1.733 2.496-1.415.193-2.956-.368-4.178-1.323-.194-.11-.266-.21-.22-.432.06-.302.31-1.301.757-2.096 1.055-.17.59-.716.83-1.34.293-.977.023-1.834-.225-2.418-.605-.395-.258-.57-.495-.677-.78-.127-.339.06-1.028.378-1.893.581-.18.812-.48 1.206-.98.612-.706 1.083-1.603 1.384-2.607.431-1.338.553-2.93.387-4.597m0 0"/>
                </svg>
              </a>
              <a
                href={siteConfig.maps}
                target="_blank"
                rel="noreferrer"
                className="text-navy/80 hover:text-antique-gold transition-colors"
              >
                <span className="sr-only">Location</span>
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-6 h-6"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                  <path d="M16 11.37A4.37 4.37 0 0 1 18.39 12.73c.71.16 1.029.7 1.029 1.367 0 .656-.319 1.194-.82 1.466-.311.146-.533.019-.627-.064-.051-.03-.16-.15-.18-.23a.75.75 0 0 0-.18-.12c-.114.492-.3 1.062-.57 1.47a4.68 4.68 0 0 1-.41 1.297C10.19 18.8 8.67 19.5 6.9 19.5c-2.19 0-3.866-1.23-4.56-2.39a4.96 4.96 0 0 1-.608-1.435C2.43 17.05 1.5 15. 1 12.69a4.61 4.61 0 0 1-.187-1.047C1.25 9.85 1.83 7.5 3.38 5.27a4.37 4.37 0 0 1 1.323-.146c.979.35 1.787.677 2.407 1.064 1.886-.246 3.456-.98 4.297-2.357 1.175 1.248 2.186 2.866 2.695 4.842-.076 2.697-2.357 4.92-5.007 4.763-.594 1.466-1.357 2.634-2.3 3.597-.366.3-.81.45-1.31.45-.5 0-.946-.125-1.293-.336-.174-.097-.317-.23-.42-.384-.382-.41-1.008-.668-1.815-.838-.334-.067-.503-.056-.503-.056l-.005-.003m0 0"/>
                </svg>
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-2xl font-serif text-antique-gold mb-4">Location</h3>
            <div className="ratio ratio-16/9 mt-4">
              <Image
                src="/mosque-silhouette-watermark.png"
                alt="Location map"
                width={600}
                height={400}
                className="object-cover rounded-xl"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
