import Image from "next/image";
import Link from "next/link";
import { twMerge } from "tailwind-merge";
import { FOOTER_CREDIT, FOOTER_GROUPS, FOOTER_MEDIA_NOTE, FOOTER_PARTNERS } from "@utils/const";
import { CcpaOptOutLink } from "@omega/ads/ccpa-link";
import { ConsentManagementLink } from "@omega/ads/consent-link";
import { VipPromo } from "@omega/ads/vip-promo";

export const Footer = ({ className }: { className?: string }) => (
  <footer id="site-footer" className={twMerge("border-t border-line bg-space-000 px-gutter pt-8 pb-30 sm:pb-8", className)}>
    {/* Our own ad: on every page with ads, gone for a VIP. */}
    <VipPromo className="mb-8" />
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-b border-line pb-5">
        <div className="flex min-w-0 flex-[1_1_34rem] items-start gap-3">
          <Image src="/omega-mark.png" alt="" width={30} height={30} className="shrink-0" />
          <div className="min-w-0">
            <span className="text-ink signal-strong">Duelists Unite</span>
            <p className="mt-1 text-ink-muted mono-note">{FOOTER_CREDIT}</p>
          </div>
        </div>
        <nav aria-label="Partners" className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <h2 className="w-full text-ink signal-strong sm:w-auto">Partners</h2>
          {FOOTER_PARTNERS.map(({ name, href, logo }) => (
            <a key={href} href={href} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink-dim hover:text-cyan focus-visible:text-cyan">
              <Image src={logo} alt="" width={30} height={30} unoptimized className="size-7.5 shrink-0 object-contain" />
              {name}
            </a>
          ))}
        </nav>
      </div>
      <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
        {FOOTER_GROUPS.map(({ title, links }) => (
          <div key={title} className="flex min-w-0 flex-col gap-3">
            <h2 className="text-ink signal-strong">{title}</h2>
            <ul className="flex flex-col gap-1">
              {links.map(({ item, to }) => (
                <li key={to}>
                  <Link href={to} className="inline-flex min-h-11 items-center text-ink-muted signal-strong hover:text-ink sm:min-h-8">
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </div>
    {/* NitroPay fills these for the visitors its privacy rules cover (CCPA, GDPR) and leaves them empty for everyone else. */}
    <div className="mt-4 flex flex-wrap items-center gap-4 text-ink-muted mono-note">
      <CcpaOptOutLink />
      <ConsentManagementLink />
    </div>
    <p className="mt-4 max-w-[72ch] text-ink-muted mono-note">{FOOTER_MEDIA_NOTE}</p>
  </footer>
)
