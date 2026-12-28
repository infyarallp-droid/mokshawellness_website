import type { FeaturedOffer } from '@/lib/content';
import { offerAmount, offerEndsAt, offerLine, offerTitle } from '@/lib/offer';
import { CopyCode, EndsChip, OfferGate } from './clock';

/**
 * The highlighted offer, compact, at the top of the class list on the Classes and Teacher Training pages:
 * the cards right below already show the new prices, so this only says what the offer is, until when, and the code.
 */
export default function OfferBar({ offer }: { offer: FeaturedOffer }) {
  const endsAt = offerEndsAt(offer.endsOn);
  const amount = offerAmount(offer);
  const details = [offer.title && offerLine(offer), offer.newStudentsOnly && 'For new students', 'The prices below include it']
    .filter(Boolean)
    .join(' · ');
  return (
    <OfferGate endsAt={endsAt}>
      <aside
        aria-label="Offer"
        className="relative isolate overflow-hidden rounded-3xl bg-[#2a0608] p-4 text-cream shadow-[0_24px_60px_-34px_rgb(var(--bindu)/0.9)] sm:px-6 sm:py-5"
      >
        <div aria-hidden="true" className="absolute -left-20 -top-24 -z-10 h-56 w-56 rounded-full bg-bindu blur-[80px]" />
        <div aria-hidden="true" className="absolute -bottom-28 right-0 -z-10 h-56 w-72 rounded-full bg-amber-500/20 blur-[80px]" />
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
          <div className="flex items-center gap-4">
            {/* A small gold seal: "15% OFF". */}
            <div
              aria-hidden="true"
              className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-100 via-amber-300 to-amber-500 text-center leading-none text-[#3a0a0d] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6),inset_0_2px_0_rgba(255,255,255,0.6)]"
            >
              <span>
                <span className={`block font-display font-semibold tracking-tight ${amount.length <= 4 ? 'text-xl' : amount.length <= 6 ? 'text-base' : 'text-sm'}`}>
                  {amount}
                </span>
                <span className="mt-0.5 block text-[0.55rem] font-bold tracking-[0.3em]">OFF</span>
              </span>
            </div>
            <div className="min-w-0">
              <p className="font-display text-xl leading-snug sm:text-2xl">{offerTitle(offer)}</p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-relaxed text-cream/75">
                {endsAt && offer.endsOn && <EndsChip endsAt={endsAt} endsOn={offer.endsOn} />}
                <span>{details}</span>
              </p>
            </div>
          </div>
          <CopyCode code={offer.code} className="shrink-0 self-start md:self-auto" />
        </div>
      </aside>
    </OfferGate>
  );
}
