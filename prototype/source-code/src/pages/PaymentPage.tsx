import React from 'react';
import { TestPaymentWidget } from '../components/BookingFlowWidgets.tsx';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { saveLastTicketToken } from '../lib/lastTicket.ts';
import { useRouter } from '../lib/router.tsx';
import { clearShopBasket } from '../lib/shopBasket.ts';

interface PaymentPageProps {
  holdId: string;
}

export function PaymentPage({ holdId }: PaymentPageProps) {
  const { lang, isRtl } = useLanguage();
  const { navigate } = useRouter();

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white flex flex-col pb-20 lg:pb-0"
    >
      <VisitorHeader />
      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-6">
        <TestPaymentWidget
          holdId={holdId}
          onApproved={(res) => {
            if (res.kind === 'shop' || res.orderUrl) {
              clearShopBasket();
              if (res.orderUrl) {
                navigate(res.orderUrl, true);
              }
              return;
            }
            if (res.secretToken) {
              saveLastTicketToken(res.secretToken);
            }
            if (res.ticketUrl) {
              navigate(res.ticketUrl, true);
            }
          }}
          onBackToBooking={() => navigate('/book')}
          onBackToShop={() => navigate('/shop')}
        />
      </main>
      <MobileBottomBar />
    </div>
  );
}
