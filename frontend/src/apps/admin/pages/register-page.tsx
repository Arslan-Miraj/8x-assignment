import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, ImagePlus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { BrandColorField } from '@/apps/admin/brand/color-field'
import { registerAccount, sendEmailCode, verifyEmailCode } from '@/shared/api/auth'
import { ApiError } from '@/shared/api/client'
import { getAccessToken, setAccessToken } from '@/shared/api/session'
import { createStore } from '@/shared/api/stores'
import { uploadImage } from '@/shared/api/uploads'
import '@/apps/storefront/landing.css'

const categories = ['Restaurants']

const colors = ['#0C0C10', '#3D4BE8', '#123D83', '#B45309', '#9F1239', '#047857']

const chapters = [
  {
    label: 'Account',
    headline: 'Create your account.',
    lead: 'Name and email first. We confirm the email, then the password.',
  },
  {
    label: 'Business',
    headline: 'Tell us about the business.',
    lead: 'Category and name are required. A description can wait.',
  },
  {
    label: 'Brand',
    headline: 'Give the store a look.',
    lead: 'The store name is required. Logo and color can come later.',
  },
  {
    label: 'Address',
    headline: 'Choose the store link.',
    lead: 'We suggest a link from the store name. You can change it.',
  },
]

const chapterOf = [0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3]
const chapterStart = [0, 5, 8, 11]
const chapterLength = [5, 3, 3, 1]
const reserved = new Set(['admin', 'api', 'assets'])
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

type Draft = {
  name: string
  email: string
  code: string
  password: string
  confirmPassword: string
  category: string
  businessName: string
  description: string
  storeName: string
  storeNameEdited: boolean
  logoUrl: string
  primaryColor: string
  slug: string
  slugEdited: boolean
}

const emptyDraft: Draft = {
  name: '',
  email: '',
  code: '',
  password: '',
  confirmPassword: '',
  category: '',
  businessName: '',
  description: '',
  storeName: '',
  storeNameEdited: false,
  logoUrl: '',
  primaryColor: '',
  slug: '',
  slugEdited: false,
}

function slugFromName(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

function normalizeSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '')
    .slice(0, 60)
}

function usableSlug(value: string) {
  return value.replace(/-+$/g, '')
}

function problemFor(step: number, draft: Draft, slug: string) {
  if (step === 0 && !draft.name.trim()) return 'Enter your name.'
  if (step === 1 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
    return 'Enter a valid email.'
  }
  if (step === 2 && !/^\d{6}$/.test(draft.code)) return 'Enter the 6-digit code.'
  if (step === 3 && !draft.password) return 'Enter a password.'
  if (step === 3 && draft.password.length < 8) return 'Use at least 8 characters.'
  if (step === 4 && !draft.confirmPassword) return 'Confirm your password.'
  if (step === 4 && draft.confirmPassword !== draft.password) return 'Passwords do not match.'
  if (step === 5 && !draft.category) return 'Choose a category.'
  if (step === 6 && !draft.businessName.trim()) return 'Enter the business name.'
  if (step === 8 && !draft.storeName.trim()) return 'Enter the store name.'
  if (step === 11 && !slug) return 'Enter a store link.'
  if (step === 11 && reserved.has(slug)) return 'That link is reserved.'
  return ''
}

export function RegisterPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [resendIn, setResendIn] = useState(0)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [accountEmail, setAccountEmail] = useState('')
  const [checkedSlug, setCheckedSlug] = useState('')
  const chapter = chapterOf[step] ?? 0
  const chapterMeta = chapters[chapter] ?? chapters[0]
  const localStep = step - (chapterStart[chapter] ?? 0) + 1
  const localTotal = chapterLength[chapter] ?? 1
  const suggested = slugFromName(draft.storeName)
  const slug = usableSlug(draft.slugEdited ? draft.slug : suggested)
  let slugStatus: 'idle' | 'checking' | 'available' | 'reserved' = 'checking'
  if (step !== 11 || !slug) slugStatus = 'idle'
  else if (checkedSlug === slug) slugStatus = reserved.has(slug) ? 'reserved' : 'available'

  useEffect(() => {
    document.querySelector<HTMLElement>('[data-step-focus]')?.focus()
  }, [step])

  useEffect(() => {
    if (step !== 2 || resendIn <= 0) return
    const timer = window.setTimeout(() => setResendIn((current) => current - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [step, resendIn])

  useEffect(() => {
    return () => {
      if (draft.logoUrl) URL.revokeObjectURL(draft.logoUrl)
    }
  }, [draft.logoUrl])

  useEffect(() => {
    if (step !== 11 || !slug) return
    const timer = window.setTimeout(() => setCheckedSlug(slug), 350)
    return () => window.clearTimeout(timer)
  }, [step, slug])

  function patch(next: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...next }))
    setError('')
  }

  function goNext() {
    if (step === 7 && !draft.storeNameEdited) {
      setDraft((current) => ({ ...current, storeName: current.businessName.trim() }))
    }
    setStep(step + 1)
  }

  async function deliverCode(advance: boolean) {
    setSending(true)
    setError('')
    try {
      await sendEmailCode(draft.email.trim())
      setDraft((current) => ({ ...current, code: '' }))
      setResendIn(30)
      if (advance) setStep(2)
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'The code could not be sent.')
    } finally {
      setSending(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = problemFor(step, draft, slug)
    setError(message)
    if (message || sending) return
    if (step === 1) {
      await deliverCode(true)
      return
    }
    if (step === 2) {
      setSending(true)
      try {
        await verifyEmailCode(draft.email.trim(), draft.code)
        setStep(3)
      } catch (reason) {
        setError(reason instanceof ApiError ? reason.message : 'That code could not be checked.')
      } finally {
        setSending(false)
      }
      return
    }
    if (step === 4) {
      setSending(true)
      try {
        const email = draft.email.trim()
        if (accountEmail !== email || !getAccessToken()) {
          const session = await registerAccount(draft.name.trim(), email, draft.password)
          setAccessToken(session.accessToken)
          setAccountEmail(email)
        }
        goNext()
      } catch (reason) {
        setError(reason instanceof ApiError ? reason.message : 'The account could not be created.')
      } finally {
        setSending(false)
      }
      return
    }
    if (step === 11) {
      await openStore()
      return
    }
    goNext()
  }

  async function openStore() {
    const token = getAccessToken()
    if (!token) {
      setError('Create your account before opening the store.')
      return
    }
    setSending(true)
    setError('')
    try {
      let logoUrl: string | undefined
      if (logoFile) {
        const uploaded = await uploadImage(logoFile)
        logoUrl = uploaded.imageUrl
      }
      await createStore(token, {
        name: draft.storeName.trim(),
        businessName: draft.businessName.trim(),
        category: draft.category,
        description: draft.description.trim() || undefined,
        logoUrl,
        primaryColor: draft.primaryColor || undefined,
        slug,
      })
      navigate('/admin')
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'The store could not be opened.')
    } finally {
      setSending(false)
    }
  }

  function skip() {
    setError('')
    goNext()
  }

  function back() {
    setError('')
    setStep((current) => Math.max(0, current - 1))
  }

  function onLogo(file: File | undefined) {
    if (!file) return
    if (!imageTypes.has(file.type) || file.size > 5 * 1024 * 1024) {
      setError('Use a JPEG, PNG, WEBP, or GIF up to 5 MB.')
      return
    }
    const url = URL.createObjectURL(file)
    setLogoFile(file)
    setDraft((current) => ({ ...current, logoUrl: url }))
    setError('')
  }

  function clearLogo() {
    setLogoFile(null)
    patch({ logoUrl: '' })
  }

  const initial = (draft.storeName.trim() || 'S').slice(0, 1).toUpperCase()
  const optional = step === 7 || step === 9 || step === 10

  return (
    <main className="marketing-site m-auth-page">
      <section className="m-auth-panel">
        <img src="/hbs.jpeg" alt="" />
        <div className="m-auth-copy">
          <p>Step {chapter + 1} of 4</p>
          <h2>{chapterMeta.headline}</h2>
          <p>{chapterMeta.lead}</p>
        </div>
      </section>
      <div className="m-auth">
        <Link className="m-logo" to="/">
          <img src="/storefront%20logo.png" alt="Shopfront" />
        </Link>
        <ol className="m-auth-steps">
          {chapters.map((item, index) => (
            <li key={item.label}>
              <button
                type="button"
                className={
                  index === chapter ? 'is-current' : index < chapter ? 'is-done' : undefined
                }
                aria-current={index === chapter ? 'step' : undefined}
                disabled={index > chapter}
                onClick={() => {
                  if (index < chapter) {
                    setError('')
                    setStep(chapterStart[index] ?? 0)
                  }
                }}
              >
                <span />
                {item.label}
              </button>
            </li>
          ))}
        </ol>
        <div className="m-auth-bar">
          {step > 0 ? (
            <button type="button" className="m-auth-back" aria-label="Back" onClick={back}>
              <ArrowLeft size={18} />
            </button>
          ) : null}
          {localTotal > 1 ? (
            <p className="m-auth-kicker">
              {chapterMeta.label} · {localStep} of {localTotal}
            </p>
          ) : (
            <span />
          )}
          {optional ? (
            <button type="button" className="m-auth-skip" onClick={skip}>
              Skip
            </button>
          ) : step === 2 ? (
            <button
              type="button"
              className="m-auth-skip"
              disabled={sending || resendIn > 0}
              onClick={() => void deliverCode(false)}
            >
              {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend'}
            </button>
          ) : null}
        </div>
        <form onSubmit={submit} noValidate>
          {step === 0 ? (
            <>
              <h1>What&apos;s your name?</h1>
              <p className="m-auth-lead">This is the name on your seller account.</p>
              <label>
                Name
                <input
                  name="name"
                  type="text"
                  autoComplete="name"
                  data-step-focus
                  value={draft.name}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => patch({ name: event.target.value })}
                />
              </label>
            </>
          ) : null}
          {step === 1 ? (
            <>
              <h1>What&apos;s your email?</h1>
              <p className="m-auth-lead">We&apos;ll send a verification code to this address.</p>
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  data-step-focus
                  value={draft.email}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => patch({ email: event.target.value })}
                />
              </label>
            </>
          ) : null}
          {step === 2 ? (
            <>
              <h1>Enter the code.</h1>
              <p className="m-auth-lead">
                We sent a 6-digit code to {draft.email.trim()}.
              </p>
              <label>
                Verification code
                <input
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  data-step-focus
                  value={draft.code}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) =>
                    patch({ code: event.target.value.replace(/\D/g, '').slice(0, 6) })
                  }
                />
              </label>
            </>
          ) : null}
          {step === 3 ? (
            <>
              <h1>Choose a password.</h1>
              <p className="m-auth-lead">Use at least 8 characters.</p>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  data-step-focus
                  value={draft.password}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => patch({ password: event.target.value })}
                />
              </label>
            </>
          ) : null}
          {step === 4 ? (
            <>
              <h1>Confirm your password.</h1>
              <p className="m-auth-lead">Enter the same password again.</p>
              <label>
                Confirm password
                <input
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  data-step-focus
                  value={draft.confirmPassword}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => patch({ confirmPassword: event.target.value })}
                />
              </label>
            </>
          ) : null}
          {step === 5 ? (
            <>
              <h1>What kind of business is this?</h1>
              <p className="m-auth-lead">Pick the closest fit.</p>
              <label>
                Category
                <select
                  name="category"
                  data-step-focus
                  value={draft.category}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => patch({ category: event.target.value })}
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : null}
          {step === 6 ? (
            <>
              <h1>What&apos;s the business name?</h1>
              <p className="m-auth-lead">The name you trade under.</p>
              <label>
                Business name
                <input
                  name="businessName"
                  type="text"
                  data-step-focus
                  value={draft.businessName}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => patch({ businessName: event.target.value })}
                />
              </label>
            </>
          ) : null}
          {step === 7 ? (
            <>
              <h1>Describe the business.</h1>
              <p className="m-auth-lead">Optional. A sentence is enough.</p>
              <label>
                Description
                <textarea
                  name="description"
                  rows={4}
                  data-step-focus
                  value={draft.description}
                  onChange={(event) => patch({ description: event.target.value })}
                />
              </label>
            </>
          ) : null}
          {step === 8 ? (
            <>
              <h1>What should the store be called?</h1>
              <p className="m-auth-lead">This is the name customers see.</p>
              <label>
                Store name
                <input
                  name="storeName"
                  type="text"
                  data-step-focus
                  value={draft.storeName}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) =>
                    patch({ storeName: event.target.value, storeNameEdited: true })
                  }
                />
              </label>
            </>
          ) : null}
          {step === 9 ? (
            <>
              <h1>Add a logo.</h1>
              <p className="m-auth-lead">Optional. JPEG, PNG, WEBP, or GIF.</p>
              <div className="m-logo-pick">
                <label className="m-logo-drop">
                  <input
                    className="m-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    data-step-focus
                    onChange={(event) => onLogo(event.target.files?.[0])}
                  />
                  <span className={draft.logoUrl ? 'm-logo-mark has-image' : 'm-logo-mark'}>
                    {draft.logoUrl ? (
                      <img src={draft.logoUrl} alt="" />
                    ) : (
                      <ImagePlus size={28} strokeWidth={1.5} />
                    )}
                  </span>
                  <span>{draft.logoUrl ? 'Change logo' : 'Upload a logo'}</span>
                </label>
                {draft.logoUrl ? (
                  <button
                    type="button"
                    className="m-text-button"
                    onClick={clearLogo}
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </>
          ) : null}
          {step === 10 ? (
            <>
              <h1>Pick a primary color.</h1>
              <p className="m-auth-lead">Optional. It sets the store&apos;s accent.</p>
              <BrandColorField
                variant="onboarding"
                focusFirst
                colors={colors}
                value={draft.primaryColor}
                onChange={(primaryColor) => patch({ primaryColor })}
              />
            </>
          ) : null}
          {step === 11 ? (
            <>
              <h1>Choose your store link.</h1>
              <p className="m-auth-lead">
                Suggested from the store name. Letters, numbers, and hyphens.
              </p>
              <label>
                Store link
                <span className="m-slug-prefix">shopfront.app/store/</span>
                <input
                  name="slug"
                  type="text"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="urban-fashion"
                  data-step-focus
                  value={draft.slugEdited ? draft.slug : suggested}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) =>
                    patch({ slug: normalizeSlug(event.target.value), slugEdited: true })
                  }
                />
              </label>
              <p className="m-slug-example">Example: shopfront.app/store/urban-fashion</p>
              {error ? null : (
                <p
                  className={
                    slugStatus === 'available'
                      ? 'm-slug-status is-ok'
                      : slugStatus === 'reserved'
                        ? 'm-slug-status is-bad'
                        : 'm-slug-status'
                  }
                  aria-live="polite"
                >
                  <span />
                  {slugStatus === 'checking' ? 'Checking…' : null}
                  {slugStatus === 'available' ? 'Available' : null}
                  {slugStatus === 'reserved' ? 'That link is reserved.' : null}
                </p>
              )}
              {draft.slugEdited ? (
                <button
                  type="button"
                  className="m-text-button"
                  onClick={() => patch({ slug: suggested, slugEdited: false })}
                >
                  Use {suggested || 'the store name'}
                </button>
              ) : null}
              <div className="m-link-preview">
                {draft.logoUrl ? (
                  <img src={draft.logoUrl} alt="" />
                ) : (
                  <span className="m-link-mark" style={{ background: draft.primaryColor || '#0c0c10' }}>
                    {initial}
                  </span>
                )}
                <div>
                  <strong>{draft.storeName.trim() || 'Your store'}</strong>
                  <p>{slug ? `shopfront.app/store/${slug}` : 'Your link appears here.'}</p>
                </div>
              </div>
            </>
          ) : null}
          {error ? <span className="m-field-error">{error}</span> : null}
          <div className="m-auth-actions">
            <button type="submit" className="m-button" disabled={sending}>
              {sending
                ? step === 11
                  ? 'Opening…'
                  : step === 4
                    ? 'Creating account…'
                    : 'Sending…'
                : step === 1
                  ? 'Send code'
                  : step === 11
                    ? 'Open your store'
                    : 'Continue'}
            </button>
          </div>
        </form>
        {step === 0 ? (
          <p className="m-auth-note">
            Already have an account? <Link to="/admin/login">Log in</Link>
          </p>
        ) : null}
      </div>
    </main>
  )
}
