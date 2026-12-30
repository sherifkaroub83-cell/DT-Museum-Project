import React from 'react';
import { CalendarDays, Compass, Home, Sparkles, Ticket, type LucideIcon } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { getLastTicketToken } from '../lib/lastTicket.ts';
import { Link, useRouter } from '../lib/router.tsx';

export function MobileBottomBar() {
  const { t } = useLanguage();
  const { pathname, navigate } = useRouter();
  const path = pathname.replace(/\/+$/, '') || '/';
  const under = (base: string) => path === base || path.startsWith(`${base}/`);

  const handleTicketClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    const savedToken = getLastTicketToken();
    navigate(savedToken ? `/ticket/${encodeURIComponent(savedToken)}` : '/my-ticket');
  };

  const items: Array<{
    to: string;
    label: string;
    Icon: LucideIcon;
    active: boolean;
    main?: boolean;
    onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  }> = [
    { to: '/', label: t.home, Icon: Home, active: path === '/' || under('/gallery') || under('/art') },
    { to: '/events', label: t.events, Icon: Sparkles, active: under('/events') },
    { to: '/book', label: t.book, Icon: CalendarDays, active: under('/book') || under('/pay') || under('/join'), main: true },
    { to: '/play', label: t.play, Icon: Compass, active: under('/play') },
    { to: '/my-ticket', label: t.myTicket, Icon: Ticket, active: under('/my-ticket') || under('/ticket'), onClick: handleTicketClick },
  ];

  return (
    <nav
      aria-label="Primary visitor navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-neutral-200 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 max-w-lg mx-auto">
        {items.map(({ to, label, Icon, active, main, onClick }) => (
          <Link
            key={to}
            to={to}
            onClick={onClick}
            aria-current={active ? 'page' : undefined}
            className={`min-w-0 min-h-[64px] pt-1.5 pb-2 px-0.5 flex flex-col items-center justify-end gap-1 text-[13px] ${
              active ? 'text-[#0d6b76] font-bold' : 'text-neutral-700 font-medium'
            }`}
          >
            <span
              className={`inline-flex items-center justify-center rounded-full transition-colors ${
                main
                  ? 'w-14 h-9 bg-[#0d6b76] text-white'
                  : active
                    ? 'w-14 h-8 bg-[#dcedee]'
                    : 'w-14 h-8'
              }`}
            >
              <Icon className="w-[22px] h-[22px]" aria-hidden="true" />
            </span>
            <span className="leading-tight whitespace-nowrap">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
