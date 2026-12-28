import type { FeaturedOffer } from '@/lib/content';
import { offerAmount, offerEndsAt, offerLine, offerTitle } from '@/lib/offer';
import { LotusMark } from '../Logo';
import { CopyCode, OfferGate, OfferTime } from './clock';
import OfferLink from './OfferLink';

/** The highlighted offer, large, on the Home page (the class pages have the slimmer OfferBar). */
export default function OfferBanner({ offer, className = 'container-page py-10 sm:py-14' }: { offer: FeaturedOffer; className?: string }) {
  const endsAt = offerEndsAt(offer.endsOn);
  const amount = offerAmount(offer);
  return (
    <OfferGate endsAt={endsAt}>
      <section aria-labelledby="offer-title" className={className}>
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#2a0608] px-6 py-9 text-cream shadow-[0_40px_90px_-45px_rgb(var(--bindu)/0.9)] sm:rounded-[2.5rem] sm:px-12 sm:py-14">
          {/* Warm glows, a fine dot texture and the lotus. */}
          <div aria-hidden="true" className="absolute -left-28 -top-36 -z-10 h-[26rem] w-[26rem] rounded-full bg-bindu blur-[110px]" />
          <div aria-hidden="true" className="absolute -bottom-48 -right-24 -z-10 h-[28rem] w-[28rem] rounded-full bg-amber-500/25 blur-[110px]" />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 opacity-[0.08] [background-image:radial-gradient(rgb(253_230_138)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
          />
          <LotusMark className="absolute -right-16 -top-16 -z-10 h-80 w-80 text-cream/[0.05]" />

          <div className="grid items-center gap-7 md:grid-cols-[auto_1fr] md:gap-14">
            {/* The seal: 15% OFF on gold, with a slowly turning ring. */}
            <div aria-hidden="true" className="relative mx-auto grid h-36 w-36 place-items-center sm:h-56 sm:w-56">
              <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full animate-spin-slow text-amber-200/60" fill="none" stroke="currentColor">
                <circle cx="100" cy="100" r="97" strokeWidth="1.5" strokeDasharray="1 7" strokeLinecap="round" />
              </svg>
              <div className="absolute inset-[7%] rounded-full border border-amber-200/25" />
              <div className="grid h-[78%] w-[78%] place-items-center rounded-full bg-gradient-to-br from-amber-100 via-amber-300 to-amber-500 text-[#3a0a0d] shadow-[0_24px_60px_-18px_rgba(0,0,0,0.7),inset_0_2px_0_rgba(255,255,255,0.65),inset_0_-6px_14px_rgba(146,64,14,0.35)]">
                <div className="text-center leading-none">
                  <span className={`block font-display font-semibold tracking-tight ${amount.length > 4 ? 'text-[2rem] sm:text-5xl' : 'text-5xl sm:text-7xl'}`}>{amount}</span>
                  <span className="mt-1.5 block text-xs font-bold tracking-[0.45em] sm:text-sm">OFF</span>
                </div>
              </div>
            </div>

            <div className="text-center md:text-left">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-amber-200 ring-1 ring-inset ring-white/15">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-300" />
                </span>
                Limited-time offer
              </p>
              <h2 id="offer-title" className="mt-5 text-4xl font-medium leading-[1.04] text-cream sm:text-5xl lg:text-6xl">
                {offerTitle(offer)}
              </h2>
              {(offer.title || offer.newStudentsOnly) && (
                <p className="mt-3 text-lg leading-relaxed text-cream/80">
                  {[offer.title && offerLine(offer), offer.newStudentsOnly && 'for new students'].filter(Boolean).join(' · ')}
                </p>
              )}

              {endsAt && offer.endsOn && (
                <div className="mt-7">
                  <OfferTime endsAt={endsAt} endsOn={offer.endsOn} />
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3 md:justify-start">
                <OfferLink
                  offer={offer}
                  className="btn bg-gradient-to-r from-amber-200 to-amber-300 px-7 text-[#3a0a0d] shadow-lg shadow-black/25 hover:from-amber-100 hover:to-amber-200"
                >
                  Book now <span aria-hidden="true">→</span>
                </OfferLink>
                <CopyCode code={offer.code} />
              </div>
              <p className="mt-4 text-xs text-cream/55">The code is added for you when you book online.</p>
            </div>
          </div>
        </div>
      </section>
    </OfferGate>
  );
}
