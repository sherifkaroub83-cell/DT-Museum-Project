import React from 'react';
import { LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { Link, useRouter } from '../lib/router.tsx';

interface StaffShellProps {
  title: string;
  requireManager?: boolean;
  wide?: boolean;
  children: React.ReactNode;
}

export function StaffShell({
  title,
  requireManager = false,
  wide = false,
  children,
}: StaffShellProps) {
  const {
    firebaseUser,
    authReady,
    staffLoading,
    staffRole,
    staffEmail,
    accessDenied,
    authError,
    signIn,
    signOut,
  } = useAuth();
  const { pathname } = useRouter();

  const navItems =
    staffRole === 'manager'
      ? [
          { to: '/gate', label: 'Gate' },
          { to: '/desk', label: 'Desk' },
          { to: '/results', label: 'Results' },
          { to: '/shop-admin', label: 'Shop admin' },
          { to: '/stories-admin', label: 'Stories & posts' },
          { to: '/photos-admin', label: 'Artist photos' },
          { to: '/print-codes', label: 'Print codes' },
          { to: '/demo', label: 'Demo' },
        ]
      : [
          { to: '/gate', label: 'Gate' },
          { to: '/desk', label: 'Desk' },
        ];

  const hasPermission =
    Boolean(staffRole) && (!requireManager || staffRole === 'manager');

  return (
    <div dir="ltr" lang="en" className="min-h-screen bg-white text-[#10282c] flex flex-col">
      <header className="bg-[#0d6b76] text-white border-b border-[#09525b]">
        <div
          className={`mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4 ${
            wide ? 'max-w-[1440px]' : 'max-w-5xl'
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 min-w-0">
            <Link
              to="/"
              className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 min-h-[44px] inline-flex items-center"
            >
              Art Museum
            </Link>

            {hasPermission && (
              <nav
                aria-label="Staff navigation"
                className="flex flex-wrap items-center gap-1"
              >
                {navItems.map((item) => {
                  const active = pathname === item.to;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      aria-current={active ? 'page' : undefined}
                      className={`min-h-[44px] px-3.5 rounded-lg text-base font-medium inline-flex items-center whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-white text-[#0d6b76] font-semibold'
                          : 'text-white/90 hover:bg-white/15'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/book"
              className="min-h-[44px] px-3 rounded-lg text-sm font-medium text-white/90 hover:bg-white/15 inline-flex items-center whitespace-nowrap"
            >
              Visitor booking
            </Link>
            {firebaseUser && (
              <button
                type="button"
                onClick={() => void signOut()}
                className="min-h-[44px] px-3.5 rounded-lg border border-white/40 bg-white/10 text-sm font-medium text-white hover:bg-white/20 inline-flex items-center gap-2 whitespace-nowrap transition-colors"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main
        className={`flex-1 w-full mx-auto px-4 py-6 ${
          wide ? 'max-w-[1440px]' : 'max-w-5xl'
        }`}
      >
        {!authReady || staffLoading ? (
          <div className="py-16 text-center text-base text-neutral-600">
            Checking staff access…
          </div>
        ) : !firebaseUser ? (
          <section className="max-w-md mx-auto my-10 rounded-2xl border border-neutral-200 bg-white p-6 text-center space-y-5">
            <h1 className="text-2xl font-bold text-[#10282c]">{title}</h1>
            <p className="text-base text-neutral-700">
              Staff sign-in with Google is required to open this page.
            </p>
            {authError && (
              <div
                role="alert"
                className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-sm text-[#8f2616]"
              >
                {authError}
              </div>
            )}
            <button
              type="button"
              onClick={() => void signIn()}
              className="w-full min-h-[50px] rounded-xl bg-[#0d6b76] px-5 py-3 text-base font-semibold text-white hover:bg-[#09525b] transition-colors"
            >
              Sign in with Google
            </button>
          </section>
        ) : accessDenied || !hasPermission ? (
          <section
            role="alert"
            className="max-w-md mx-auto my-10 rounded-2xl border border-[#e8604a] bg-[#fef2f0] p-6 text-center space-y-4"
          >
            <ShieldAlert className="w-12 h-12 text-[#e8604a] mx-auto" aria-hidden="true" />
            <h1 className="text-2xl font-bold text-[#8f2616]">You do not have access</h1>
            {staffEmail && (
              <p className="text-sm text-neutral-700 ltr-isolate">
                Signed in as {staffEmail}
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
              <button
                type="button"
                onClick={() => void signOut()}
                className="min-h-[44px] px-5 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b]"
              >
                Switch account
              </button>
              <Link
                to="/book"
                className="min-h-[44px] px-5 rounded-xl border border-neutral-300 bg-white text-base font-medium text-[#10282c] inline-flex items-center justify-center hover:bg-neutral-50"
              >
                Back to booking
              </Link>
            </div>
          </section>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
