import type { FeaturedOffer } from '@/lib/content';
import { offerEndsAt, offerLine, offerShort, offerTitle } from '@/lib/offer';
import { CountdownChip, OfferGate, OfferWhen } from './clock';
import OfferLink from './OfferLink';

/** A slim strip at the top of every page while an offer is highlighted. One line on phones. */
export default function OfferStrip({ offer }: { offer: FeaturedOffer }) {
  const endsAt = offerEndsAt(offer.endsOn);
  const endsOn = offer.endsOn;
  return (
    <OfferGate endsAt={endsAt}>
      <div role="region" aria-label="Offer" className="relative overflow-hidden bg-gradient-to-r from-[#3a0a0d] via-bindu to-[#3a0a0d] text-cream">
        <div aria-hidden="true" className="absolute inset-y-0 -left-1/3 w-1/3 animate-shine bg-gradient-to-r from-transparent via-white/15 to-transparent" />
        <OfferLink
          offer={offer}
          className="group container-page relative flex items-center justify-center gap-x-3 gap-y-1 py-2.5 text-center text-sm sm:flex-wrap"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 text-amber-200" fill="currentColor" aria-hidden="true">
            <path d="M12 2c.5 4.5 2.5 7 7 8-4.5 1-6.5 3.5-7 8-.5-4.5-2.5-7-7-8 4.5-1 6.5-3.5 7-8Z" />
          </svg>
          {/* Phones: "₹1,000 off every class · ends tonight" on one line. */}
          <span className="min-w-0 truncate sm:hidden">
            <strong className="font-semibold">{offerShort(offer)}</strong>
            {endsAt && endsOn && (
              <span className="text-amber-100">
                {' · '}
                <OfferWhen endsAt={endsAt} endsOn={endsOn} />
              </span>
            )}
          </span>
          {/* Wider screens: the name, what it is and when it ends. */}
          <span className="hidden sm:inline">
            <strong className="font-semibold">{offerTitle(offer)}</strong>
            {offer.title && <span className="text-cream/80"> — {offerLine(offer)}</span>}
          </span>
          {endsAt && endsOn && <CountdownChip endsAt={endsAt} endsOn={endsOn} className="hidden sm:inline-flex" />}
          <span className="shrink-0 font-semibold text-amber-200 underline decoration-amber-200/40 underline-offset-4 transition group-hover:decoration-amber-200">
            <span className="hidden sm:inline">Book now </span>
            <span aria-hidden="true">→</span>
            <span className="sr-only sm:hidden">Book now</span>
          </span>
        </OfferLink>
      </div>
    </OfferGate>
  );
}
