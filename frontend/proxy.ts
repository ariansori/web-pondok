import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isComingSoonEnabled } from '@/lib/comingSoon';

const PUBLIC_ASSET_PATTERN = /\.(?:png|jpe?g|gif|webp|svg|ico|css|js|map|txt|xml|webmanifest|woff2?|ttf|eot)$/i;

export function proxy(request: NextRequest) {
  if (!isComingSoonEnabled()) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  // Biarkan panel admin, halaman coming-soon sendiri, asset Next.js, dan file statis tetap bisa diakses
  if (
    pathname === '/coming-soon' ||
    pathname.startsWith('/coming-soon/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/images/') ||
    PUBLIC_ASSET_PATTERN.test(pathname)
  ) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = '/coming-soon';
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
