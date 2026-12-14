import { NavLink } from 'react-router'
import { usePublicStore } from '@/apps/guest/public-store'
import { storeHref } from '@/apps/guest/store-paths'
import { storeSocials, whatsappHref } from '@/apps/guest/store-socials'

const footerLinks = [
  { label: 'Home', section: undefined },
  { label: 'Shop', section: 'shop' as const },
  { label: 'Collections', section: 'collections' as const },
]

export function StoreFooter({ slug }: { slug: string }) {
  const store = usePublicStore()
  const storeName = store?.name || slug
  const description = store?.description.trim() ?? ''
  const address = store?.address.trim() ?? ''
  const hours = store?.operatingHours.trim() ?? ''
  const phone = store?.whatsappNumber.trim() ?? ''
  const services = [
    store?.pickupAvailable ? 'Pickup' : '',
    store?.deliveryAvailable ? 'Delivery' : '',
  ].filter(Boolean)
  const socials = storeSocials(store)
  const visit = Boolean(address || hours || phone || services.length > 0)

  return (
    <footer className="gs-on-accent mt-auto py-12">
      <div className="mx-auto grid w-full max-w-[var(--gs-max-width)] gap-10 px-[var(--gs-gutter)] min-[810px]:grid-cols-2 lg:grid-cols-4">
        <div className="grid content-start gap-3">
          {store?.logoUrl ? (
            <img src={store.logoUrl} alt="" className="size-12 rounded-full object-cover" />
          ) : null}
          <p className="gs-logo">{storeName}</p>
          {description ? <p className="gs-body max-w-sm text-white/80">{description}</p> : null}
        </div>
        {visit ? (
          <div className="grid content-start gap-3">
            <p className="text-sm font-bold">Visit</p>
            {address ? <p className="gs-body text-white/80">{address}</p> : null}
            {hours ? <p className="gs-body text-white/80">{hours}</p> : null}
            {services.length > 0 ? <p className="gs-body text-white/80">{services.join(' · ')}</p> : null}
            {phone ? (
              <a className="gs-nav-link w-fit" href={whatsappHref(phone)}>
                {phone}
              </a>
            ) : null}
          </div>
        ) : null}
        {socials.length > 0 ? (
          <nav aria-label="Social" className="grid content-start gap-3">
            <p className="text-sm font-bold">Social</p>
            {socials.map((item) => (
              <a
                key={item.label}
                className="gs-nav-link w-fit"
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {item.label}
              </a>
            ))}
          </nav>
        ) : null}
        <nav aria-label="Footer" className="flex flex-col gap-3">
          {footerLinks.map((item) => (
            <NavLink
              key={item.label}
              to={storeHref(slug, item.section)}
              end={item.section === undefined}
              className="gs-nav-link w-fit"
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </footer>
  )
}
