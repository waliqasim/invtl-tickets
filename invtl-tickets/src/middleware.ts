// Pitlane moved to pitlane.theinvtl.com. Old tickets Pitlane links forward to its Tickets tab.
import { NextResponse, type NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const target = path.startsWith('/pitlane/login') ? '/pitlane/login' : '/pitlane/tickets';
  return NextResponse.redirect(`https://pitlane.theinvtl.com${target}`, 307);
}

export const config = { matcher: ['/pitlane', '/pitlane/:path*'] };
