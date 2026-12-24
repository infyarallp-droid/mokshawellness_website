import { getSite, whatsappHref } from '@/lib/content';

/** "Questions? Message us" under the booking form; stands in for the floating buttons hidden on phones there. */
export default async function BookingHelp({ about }: { about?: string }) {
  const settings = (await getSite()).block('site.settings');
  const href = whatsappHref(settings.whatsapp, `Hello Moksha Wellness, I have a question about booking${about ? ` ${about}` : ''}.`);
  const phone = settings.phone?.trim();
  if (!href && !phone) return null;
  return (
    <p className="mt-8 text-center text-sm text-ink/65">
      Questions about booking?{' '}
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-forest underline underline-offset-4">
          Message us on WhatsApp
        </a>
      ) : (
        <a href={`tel:${phone!.replace(/[^\d+]/g, '')}`} className="font-semibold text-forest underline underline-offset-4">
          Call {phone}
        </a>
      )}
    </p>
  );
}
