import { useEffect, useLayoutEffect, useMemo, useState, type CSSProperties } from 'react'
import {
  Check,
  ClipboardPen,
  LayoutDashboard,
  Mail,
  MapPin,
  Menu,
  Minus,
  Phone,
  Plus,
  Share2,
  Store,
  X,
} from 'lucide-react'
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaWhatsapp } from 'react-icons/fa6'
import { Link } from 'react-router'
import content from '../content.json'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import '@/apps/storefront/landing.css'

const problemIcons = [Share2, ClipboardPen, Store, LayoutDashboard]

function BrandLogo({ name, color, mark }: { name: string; color: string; mark: number }) {
  return (
    <span className="m-brand">
      <svg viewBox="0 0 28 28" aria-hidden="true">
        {mark === 0 ? <circle cx="14" cy="14" r="11" fill={color} /> : null}
        {mark === 1 ? (
          <>
            <circle cx="14" cy="14" r="11" fill="none" stroke={color} strokeWidth="3" />
            <circle cx="14" cy="14" r="5" fill={color} />
          </>
        ) : null}
        {mark === 2 ? <rect x="4" y="4" width="20" height="20" rx="6" fill={color} /> : null}
        {mark === 3 ? <path d="M14 3 25 14 14 25 3 14Z" fill={color} /> : null}
        {mark === 4 ? (
          <path d="M4 18a10 10 0 0 1 20 0v3H4Z" fill={color} />
        ) : null}
      </svg>
      <span>{name}</span>
    </span>
  )
}

const socialIcons = {
  Instagram: FaInstagram,
  Facebook: FaFacebookF,
  LinkedIn: FaLinkedinIn,
  WhatsApp: FaWhatsapp,
} as const

function RisingLabel({ label }: { label: string }) {
  const chars = Array.from(label)

  return (
    <span className="m-nav-cta-text" aria-hidden="true">
      {chars.map((char, index) => (
        <span
          className="m-nav-char"
          key={`${label}-${index}`}
          style={
            {
              '--enter': index,
              '--leave': chars.length - 1 - index,
            } as CSSProperties
          }
        >
          <span className="m-nav-char-stack">
            <span>{char === ' ' ? '\u00A0' : char}</span>
            <span>{char === ' ' ? '\u00A0' : char}</span>
          </span>
        </span>
      ))}
    </span>
  )
}

function NavCta({ to, label }: { to: string; label: string }) {
  return (
    <Link className="m-nav-cta" to={to} aria-label={label}>
      <RisingLabel label={label} />
    </Link>
  )
}

function StartLink({
  children,
  onHero = false,
  rise = false,
  to = '/admin',
}: {
  children: string
  onHero?: boolean
  rise?: boolean
  to?: string
}) {
  const className = onHero ? 'm-button-on-hero' : 'm-button'
  const label = rise ? <RisingLabel label={children} /> : children

  if (to.startsWith('http')) {
    return (
      <a className={className} href={to} target="_blank" rel="noreferrer" aria-label={rise ? children : undefined}>
        {label}
      </a>
    )
  }

  return (
    <Link to={to} className={className} aria-label={rise ? children : undefined}>
      {label}
    </Link>
  )
}

function FeatureList() {
  const [open, setOpen] = useState(0)

  return (
    <div className="m-feature-list">
      {content.features.items.map((item, index) => {
        const isOpen = open === index

        return (
          <article className="m-feature-card" key={item.title}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? -1 : index)}
              >
                <span>
                  <span className="m-feature-kicker">
                    Feature {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="m-feature-name">
                    {item.title}
                    {item.pro ? <em>Pro</em> : null}
                  </span>
                </span>
                <span className="m-feature-toggle" aria-hidden="true">
                  {isOpen ? <Minus strokeWidth={2} /> : <Plus strokeWidth={2} />}
                </span>
              </button>
            </h3>
            {isOpen ? (
              <div className="m-feature-body">
                <ul className="m-feature-points">
                  {item.points.map((point, pointIndex) => (
                    <li key={point.label}>
                      <span>
                        {point.label}: {point.text}
                      </span>
                      <span className="m-feature-num">{String(pointIndex + 1).padStart(2, '0')}</span>
                    </li>
                  ))}
                </ul>
                <p>{item.body}</p>
                <Link className="m-feature-link" to={content.features.link.href}>
                  {content.features.link.label}
                </Link>
              </div>
            ) : null}
          </article>
        )
      })}
    </div>
  )
}

let navExpanded = false
let navScrollPaused = false

const revealSelector = [
  '.m-problem-head',
  '.m-problem-grid > li',
  '.m-trusted-label',
  '.m-feature-copy',
  '.m-feature-card',
  '.m-fit .m-eyebrow',
  '.m-fit-title',
  '.m-fit-grid > article',
  '#pricing .m-eyebrow',
  '#pricing .m-h2',
  '.m-plan',
  '#faq .m-eyebrow',
  '#faq .m-h2',
  '.m-faq',
  '.m-close h2',
  '.m-close p',
].join(', ')

export function LandingPage() {
  const heroImage = content.hero.images[0]
  const heroStrips = useMemo(() => {
    const count = 5
    const cycle = 40
    return Array.from({ length: count }, (_, index) => ({
      delay: `${index * (cycle / count)}s`,
      duration: `${cycle}s`,
    }))
  }, [])

  useEffect(() => {
    const header = document.querySelector('.marketing-site .m-header')
    if (!header) return
    let last = window.scrollY

    const onScroll = () => {
      const y = window.scrollY
      const delta = y - last
      if (navScrollPaused) {
        last = y
        return
      }
      if (y < 24) header.classList.remove('m-header-away')
      else if (delta > 8) header.classList.add('m-header-away')
      else if (delta < -8) header.classList.remove('m-header-away')
      last = y
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    let frame = 0

    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }
      const link = (event.target as Element | null)?.closest('a[href^="#"]')
      if (!(link instanceof HTMLAnchorElement) || !link.closest('.marketing-site')) return
      const hash = link.getAttribute('href')
      if (!hash || hash === '#') return
      const id = decodeURIComponent(hash.slice(1))
      const target = id === 'top' ? document.querySelector('.marketing-site') : document.getElementById(id)
      if (!target) return
      event.preventDefault()

      const header = document.querySelector('.marketing-site .m-header')
      header?.classList.remove('m-header-away')
      const offset = header instanceof HTMLElement ? header.offsetHeight + 12 : 0
      const destination =
        id === 'top' ? 0 : Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset)
      const start = window.scrollY
      const distance = destination - start
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      cancelAnimationFrame(frame)

      const finish = () => {
        navScrollPaused = false
        const next = id === 'top' ? `${location.pathname}${location.search}` : hash
        history.pushState(null, '', next)
      }

      if (reduce || Math.abs(distance) < 2) {
        window.scrollTo(0, destination)
        finish()
        return
      }

      navScrollPaused = true
      const duration = Math.min(1100, Math.max(700, Math.abs(distance) * 0.5))
      const started = performance.now()
      const step = (now: number) => {
        const progress = Math.min(1, (now - started) / duration)
        const eased = 1 - (1 - progress) ** 3
        window.scrollTo(0, start + distance * eased)
        if (progress < 1) {
          frame = requestAnimationFrame(step)
          return
        }
        finish()
      }
      frame = requestAnimationFrame(step)
    }

    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('click', onClick)
      cancelAnimationFrame(frame)
      navScrollPaused = false
    }
  }, [])

  useLayoutEffect(() => {
    if (navExpanded || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const header = document.querySelector('.marketing-site .m-header')
    if (!header) return
    navExpanded = true
    header.classList.add('m-header-enter')
  }, [])

  useLayoutEffect(() => {
    const root = document.querySelector('.marketing-site main')
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const nodes = [...root.querySelectorAll(revealSelector)]
    const pending: Element[] = []
    const viewBottom = window.innerHeight * 0.9

    nodes.forEach((node) => {
      node.classList.add('m-reveal')
      if (node.getBoundingClientRect().top < viewBottom) node.classList.add('is-in')
      else pending.push(node)
    })

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-in')
          observer.unobserve(entry.target)
        })
      },
      { threshold: 0.2, rootMargin: '0px 0px -8% 0px' },
    )

    pending.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [])

  return (
    <div className="marketing-site" id="top">
      <header className="m-header">
        <div className="m-header-bar">
          <a className="m-logo" href="#top">
            <img src={content.brand.logo} alt={content.brand.name} />
          </a>
          <nav className="m-nav" aria-label="Landing">
            {content.nav.links.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>
          <div className="m-header-actions">
            <Link className="m-login" to={content.nav.login.href}>
              {content.nav.login.label}
            </Link>
            <NavCta to={content.nav.cta.href} label={content.nav.cta.label} />
            <Sheet>
              <SheetTrigger className="m-menu-button" aria-label="Open menu">
                <Menu aria-hidden="true" />
              </SheetTrigger>
              <SheetContent side="left" className="marketing-site m-drawer">
                <SheetHeader>
                  <SheetTitle className="m-logo">
                    <img src={content.brand.logo} alt={content.brand.name} />
                  </SheetTitle>
                </SheetHeader>
                <nav aria-label="Landing">
                  {content.nav.links.map((link) => (
                    <SheetClose key={link.href} asChild>
                      <a href={link.href}>{link.label}</a>
                    </SheetClose>
                  ))}
                  <SheetClose asChild>
                    <Link to={content.nav.login.href}>{content.nav.login.label}</Link>
                  </SheetClose>
                  <SheetClose asChild>
                    <Link to={content.nav.cta.href}>{content.nav.cta.label}</Link>
                  </SheetClose>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main>
        <section className="m-hero">
          <div className="m-hero-strips" aria-hidden="true">
            {heroStrips.map((strip, index) => (
              <span
                key={index}
                style={
                  {
                    '--delay': strip.delay,
                    '--duration': strip.duration,
                  } as CSSProperties
                }
              />
            ))}
          </div>
          <div className="m-frame m-hero-copy">
            <h1 className="m-display">
              <span className="m-display-lead">{content.hero.headlineLead}</span>
              <span className="m-display-mark">
                {content.hero.headlineHighlight}
                {content.hero.headlineEnd}
              </span>
            </h1>
            <ul className="m-checks">
              {content.hero.checks.map((item) => (
                <li key={item}>
                  <Check aria-hidden="true" strokeWidth={2.25} />
                  {item}
                </li>
              ))}
            </ul>
            <div className="m-hero-actions">
              <StartLink rise onHero to={content.hero.primaryCta.href}>
                {content.hero.primaryCta.label}
              </StartLink>
            </div>
          </div>
          <div className="m-frame m-hero-media">
            <div className="m-media">
              <img src={heroImage.src} alt={heroImage.alt} />
            </div>
          </div>
        </section>

        <section className="m-section m-problems" id={content.problems.id}>
          <div className="m-frame">
            <div className="m-problem-head">
              <p className="m-eyebrow">{content.problems.eyebrow}</p>
              <h2 className="m-h2">{content.problems.headline}</h2>
            </div>
            <ul className="m-problem-grid">
              {content.problems.items.map((item, index) => {
                const Icon = problemIcons[index]
                return (
                  <li key={item.title}>
                    {Icon ? <Icon aria-hidden="true" strokeWidth={1.5} /> : null}
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.body}</p>
                    </div>
                </li>
                )
              })}
            </ul>
          </div>
        </section>

        <section className="m-section m-trusted" aria-label={content.trusted.label}>
          <div className="m-trusted-grid" aria-hidden="true">
            <div className="m-trusted-plane" />
                </div>
          <div className="m-trusted-fade" aria-hidden="true" />
          <div className="m-trusted-copy">
            <p className="m-trusted-label">{content.trusted.label}</p>
            <div className="m-trusted-marquee">
              <div className="m-trusted-track">
                {[0, 1].map((copy) => (
                  <ul className="m-trusted-logos" key={copy} aria-hidden={copy === 1}>
                    {content.trusted.brands.map((brand, index) => (
                      <li key={`${brand.name}-${copy}`}>
                        <BrandLogo name={brand.name} color={brand.color} mark={index} />
                  </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="m-section" id={content.features.id}>
          <div className="m-frame">
            <div className="m-feature-copy">
              <p className="m-eyebrow">{content.features.eyebrow}</p>
              <h2 className="m-h2">{content.features.headline}</h2>
            </div>
            <div className="m-feature-stage">
              <div className="m-feature-photo">
                <img src="/left image.jpeg" alt="Seller dashboard on a laptop" />
              </div>
              <FeatureList />
            </div>
          </div>
        </section>

        <section className="m-section m-fit" id={content.fit.id}>
          <div className="m-frame">
            <p className="m-eyebrow">{content.fit.eyebrow}</p>
            <h2 className="m-fit-title">{content.fit.headline}</h2>
            <div className="m-fit-grid">
              <article>
                <h3>{content.fit.notForYou.title}</h3>
                <ul>
                  {content.fit.notForYou.items.map((item) => (
                    <li key={item}>
                      <X aria-hidden="true" strokeWidth={2.25} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
              <article className="m-fit-yes">
                <h3>{content.fit.forYou.title}</h3>
                <ul>
                  {content.fit.forYou.items.map((item) => (
                    <li key={item}>
                      <Check aria-hidden="true" strokeWidth={2.25} />
                      <span>{item}</span>
                    </li>
              ))}
            </ul>
              </article>
            </div>
          </div>
        </section>

        <section className="m-section" id={content.pricing.id}>
          <div className="m-frame">
            <p className="m-eyebrow">{content.pricing.eyebrow}</p>
            <h2 className="m-h2">{content.pricing.headline}</h2>
            <div className="m-plan-grid">
              {content.pricing.plans.map((plan) => (
                <article key={plan.name} className={plan.lead ? 'm-plan m-plan-lead' : 'm-plan'}>
                    <h3>{plan.name}</h3>
                    <p className="m-plan-desc">{plan.description}</p>
                    <p className="m-plan-price">{plan.price}</p>
                    <p className="m-plan-period">{plan.period}</p>
                  <StartLink rise onHero={Boolean(plan.lead)} to={plan.href}>
                        {plan.cta}
                      </StartLink>
                  <ul>
                    {plan.features.map((item) => (
                      <li key={item}>
                        <Check aria-hidden="true" strokeWidth={2.25} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="m-section" id={content.faq.id}>
          <div className="m-frame m-faq-wrap">
            <p className="m-eyebrow">{content.faq.eyebrow}</p>
            <h2 className="m-h2">{content.faq.headline}</h2>
            <div className="m-faq-list">
              {content.faq.items.map((item) => (
                <details className="m-faq" key={item.question}>
                    <summary>{item.question}</summary>
                    <p>{item.answer}</p>
                  </details>
              ))}
            </div>
          </div>
        </section>

        <section className="m-close">
          <div className="m-frame">
            <h2>{content.finalCta.headline}</h2>
            <p>{content.finalCta.description}</p>
            <StartLink rise to={content.finalCta.cta.href}>
              {content.finalCta.cta.label}
            </StartLink>
          </div>
        </section>
      </main>

      <footer className="m-footer">
        <div className="m-frame m-footer-grid">
          <div className="m-footer-brand">
            <a className="m-logo" href="#top">
              <img src={content.brand.logo} alt={content.brand.name} />
            </a>
            <p>{content.brand.tagline}</p>
            <div className="m-socials">
              {content.footer.socials.map((item) => {
                const Icon = socialIcons[item.label as keyof typeof socialIcons]
                return (
                  <a key={item.label} href={item.href} target="_blank" rel="noreferrer" aria-label={item.label}>
                    {Icon ? <Icon aria-hidden="true" /> : item.label}
                  </a>
                )
              })}
            </div>
          </div>
          <div className="m-footer-contact">
            <h2>{content.footer.contact.title}</h2>
            <a href={`mailto:${content.footer.contact.email}`}>
              <Mail aria-hidden="true" />
              {content.footer.contact.email}
            </a>
            <a href={content.footer.contact.phoneHref}>
              <Phone aria-hidden="true" />
              {content.footer.contact.phone}
            </a>
            <a href={content.footer.contact.addressHref} target="_blank" rel="noreferrer">
              <MapPin aria-hidden="true" />
              {content.footer.contact.address}
            </a>
          </div>
          {content.footer.columns.map((column) => (
            <div className="m-footer-links" key={column.title}>
              <h2>{column.title}</h2>
              {column.links.map((link) =>
                link.href.startsWith('/') ? (
                  <Link key={link.label} to={link.href}>
                    {link.label}
                  </Link>
                ) : (
                  <a key={link.label} href={link.href}>
                    {link.label}
                  </a>
                ),
              )}
          </div>
          ))}
        </div>
        <p className="m-footer-word">{content.footer.wordmark}</p>
      </footer>
    </div>
  )
}
