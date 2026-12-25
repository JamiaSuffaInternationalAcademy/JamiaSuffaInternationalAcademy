import "./globals.css";
import { Inter } from "next/font/google";
import { siteConfig } from "@/lib/site-config";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  metadataBase: new URL("https://www.jamiasuffa.com"),
  title: `${siteConfig.academyName} | Knowledge, Character, Faith`,
  description: `${siteConfig.academyName} in New Delhi — a balanced Islamic education rooted in knowledge, character and faith. ${siteConfig.trustName}.`,
  keywords: ["Jamia Suffa", "Islamic academy", "Islamic education", "New Delhi school"],
  icons: {
    icon: [{ url: "/logo-Photoroom.png", type: "image/png" }],
    shortcut: [{ url: "/logo-Photoroom.png", type: "image/png" }],
    apple: [{ url: "/logo-Photoroom.png", type: "image/png" }],
  },
  openGraph: {
    title: siteConfig.academyName,
    description: "Nurturing knowledge. Building character. Inspiring futures.",
    type: "website",
    images: [{ url: "/hero-campus-students.webp", width: 1200, height: 800, alt: "Jamia Suffa International Academy campus" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className} suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'EducationalOrganization',
              name: siteConfig.academyName,
              alternateName: siteConfig.shortName,
              brand: { '@type': 'Brand', name: siteConfig.academyName },
              parentOrganization: { '@type': 'Organization', name: siteConfig.trustName },
              email: siteConfig.email,
              telephone: siteConfig.phone,
              description: 'An Islamic educational academy rooted in knowledge, character and faith.',
              url: siteConfig.website,
              logo: `${siteConfig.website}/logo-Photoroom.png`,
              address: {
                '@type': 'PostalAddress',
                streetAddress: 'CND 115, Raju Park, Near Deoli Road, Khanpur & Sainik Farm Gate No. 01',
                addressLocality: 'New Delhi, South Delhi',
                postalCode: '110062',
                addressCountry: 'IN',
              },
              sameAs: [siteConfig.instagram],
            }),
          }}
        />
        {children}
      </body>
    </html>
  );
}
