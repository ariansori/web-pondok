/** @type {import('next').NextConfig} */

function resolveApiOrigin() {
  const raw = process.env.NEXT_PUBLIC_API_URL;
  if (!raw) return '';
  try {
    return new URL(raw).origin;
  } catch {
    return '';
  }
}

function buildRemotePatterns() {
  const patterns = [
    { protocol: 'https', hostname: '**.ppalfatich.com' },
    { protocol: 'https', hostname: 'ppalfatich.com' },
    { protocol: 'https', hostname: '**.alfatich.ponpes.id' },
    { protocol: 'https', hostname: 'alfatich.ponpes.id' },
    { protocol: 'https', hostname: 'img.youtube.com' },
    { protocol: 'https', hostname: 'i.ytimg.com' },
    { protocol: 'http', hostname: 'localhost' },
    { protocol: 'http', hostname: '127.0.0.1' },
  ];

  const apiOrigin = resolveApiOrigin();
  if (apiOrigin) {
    try {
      const u = new URL(apiOrigin);
      const proto = u.protocol.replace(':', '');
      if (proto === 'http' || proto === 'https') {
        patterns.push({ protocol: proto, hostname: u.hostname });
      }
    } catch {
      // ignore invalid URL
    }
  }
  return patterns;
}

const isDev = process.env.NODE_ENV !== 'production';
const apiOrigin = resolveApiOrigin();
const connectSources = ["'self'", apiOrigin, isDev ? 'http://localhost:* http://127.0.0.1:* ws://localhost:*' : '']
  .filter(Boolean)
  .join(' ');
const imgSources = [
  "'self'",
  'data:',
  'blob:',
  apiOrigin,
  'https://img.youtube.com',
  'https://i.ytimg.com',
  'https://ppalfatich.com',
  'https://*.ppalfatich.com',
  'https://*.alfatich.ponpes.id',
  isDev ? 'http://localhost:* http://127.0.0.1:*' : '',
]
  .filter(Boolean)
  .join(' ');

const cspHeader = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src ${imgSources}`,
  "font-src 'self' data:",
  `connect-src ${connectSources}`,
  "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://maps.google.com https://www.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const nextConfig = {
  poweredByHeader: false,
  experimental: {
    turbopackPluginRuntimeStrategy: 'workerThreads',
  },
  images: {
    remotePatterns: buildRemotePatterns(),
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: cspHeader },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
