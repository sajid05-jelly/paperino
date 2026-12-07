import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants.js";
import path from "path";

const nextConfig: NextConfig = {
  serverExternalPackages: ['firebase-admin', '@napi-rs/canvas', 'pdfjs-dist'],
  outputFileTracingIncludes: {
    '/api/download': [
      './public/paperino-logo.png',
      './public/standard_fonts/**/*',
      './node_modules/pdfjs-dist/legacy/build/**/*',
      './node_modules/pdfjs-dist/cmaps/**/*',
      './node_modules/pdfjs-dist/wasm/**/*',
      './node_modules/pdfjs-dist/iccs/**/*',
      './node_modules/pdfjs-dist/standard_fonts/**/*',
    ],
  },
  outputFileTracingExcludes: {
    '**/*': [
      './tests/**',
      './scripts/**',
      './scratch/**',
      './.git/**',
      './*.js',
      './*.mjs',
      './*.html',
      './*.md',
    ],
  },
  turbopack: {
    root: process.cwd(),
  },
  devIndicators: false,
  async redirects() {
    return [
      {
        source: '/srm',
        destination: '/courses',
        permanent: true,
      },
      {
        source: '/calculator',
        destination: '/gpa',
        permanent: true,
      },
      {
        source: '/btech',
        destination: '/courses',
        permanent: true,
      },
      {
        source: '/btech/semesters/:semId',
        destination: '/courses',
        permanent: true,
      },
      {
        source: '/btech/semesters/:semId/subjects/:subjectId',
        destination: '/courses',
        permanent: true,
      },
      {
        source: '/courses/btech',
        destination: '/courses',
        permanent: true,
      },
      {
        source: '/courses/btech/semesters/:semId',
        destination: '/courses',
        permanent: true,
      },
      {
        source: '/challenges',
        destination: '/weekly-challenges',
        permanent: true,
      },
      {
        source: '/challenges/:path*',
        destination: '/weekly-challenges/:path*',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/internship-dna',
        destination: '/career-dna',
      },
      {
        source: '/internship-dna/:path*',
        destination: '/career-dna/:path*',
      },
      {
        source: '/api/internship-dna',
        destination: '/api/career-dna',
      },
      {
        source: '/api/internship-dna/:path*',
        destination: '/api/career-dna/:path*',
      },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "firebasestorage.googleapis.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.gstatic.com https://*.firebaseapp.com https://*.googleapis.com https://checkout.razorpay.com https://*.razorpay.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://www.googleadservices.com https://*.googleadservices.com https://adservice.google.com https://*.adtrafficquality.google https://www.google.com https://www.googletagmanager.com; worker-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https://res.cloudinary.com https://*.cloudinary.com https://lh3.googleusercontent.com https://firebasestorage.googleapis.com https://*.googleapis.com https://*.razorpay.com https://i.ytimg.com https://*.ytimg.com https://*.r2.cloudflarestorage.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.gstatic.com https://*.google-analytics.com https://*.googletagmanager.com https://*.adtrafficquality.google; media-src 'self' blob: data: https://res.cloudinary.com https://*.cloudinary.com https://*.r2.cloudflarestorage.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://res.cloudinary.com https://api.cloudinary.com https://*.r2.cloudflarestorage.com https://*.googleapis.com https://*.firebaseapp.com https://*.firebase.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://challenges.cloudflare.com https://*.razorpay.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.adtrafficquality.google; frame-src 'self' https://challenges.cloudflare.com https://*.firebaseapp.com https://*.firebaseauth.com https://*.razorpay.com https://www.youtube.com https://drive.google.com https://docs.google.com https://googleads.g.doubleclick.net https://*.doubleclick.net https://tpc.googlesyndication.com https://*.googlesyndication.com https://*.google.com https://*.adtrafficquality.google blob:; frame-ancestors 'self';"
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload"
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN"
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff"
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin"
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), interest-cohort=()"
          }
        ]
      },
      {
        source: "/:path*.(png|jpg|jpeg|svg|webp|ico|woff2|mp3)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable"
          }
        ]
      }
    ];
  }
};

const createNextConfig = (phase: string): NextConfig => {
  if (phase === PHASE_PRODUCTION_BUILD) {
    process.env.IS_NEXT_BUILD = "true";
  }
  return nextConfig;
};

export default createNextConfig;
