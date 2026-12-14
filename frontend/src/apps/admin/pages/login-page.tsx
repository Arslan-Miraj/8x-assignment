import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { login, resetPassword, sendPasswordCode, verifyEmailCode } from '@/shared/api/auth'
import { ApiError } from '@/shared/api/client'
import { setAccessToken } from '@/shared/api/session'
import '@/apps/storefront/landing.css'

type Mode = 'login' | 'reset'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginPage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>('login')
  const [step, setStep] = useState(0)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [nextPassword, setNextPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [resendIn, setResendIn] = useState(0)

  const resetSteps = 4
  const loginSteps = 2
  const total = mode === 'login' ? loginSteps : resetSteps

  useEffect(() => {
    document.querySelector<HTMLElement>('[data-step-focus]')?.focus()
  }, [mode, step])

  useEffect(() => {
    if (mode !== 'reset' || step !== 1 || resendIn <= 0) return
    const timer = window.setTimeout(() => setResendIn((current) => current - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [mode, step, resendIn])

  function problem() {
    const address = email.trim()
    if ((mode === 'login' && step === 0) || (mode === 'reset' && step === 0)) {
      if (!emailPattern.test(address)) return 'Enter a valid email.'
    }
    if (mode === 'login' && step === 1 && !password) return 'Enter your password.'
    if (mode === 'reset' && step === 1 && !/^\d{6}$/.test(code)) return 'Enter the 6-digit code.'
    if (mode === 'reset' && step === 2 && nextPassword.length < 8) return 'Use at least 8 characters.'
    if (mode === 'reset' && step === 3 && !confirmPassword) return 'Confirm your password.'
    if (mode === 'reset' && step === 3 && confirmPassword !== nextPassword) {
      return 'Passwords do not match.'
    }
    return ''
  }

  function beginReset() {
    setMode('reset')
    setStep(0)
    setCode('')
    setNextPassword('')
    setConfirmPassword('')
    setError('')
    setResendIn(0)
  }

  function back() {
    setError('')
    if (step === 0 && mode === 'reset') {
      setMode('login')
      setStep(1)
      return
    }
    setStep((current) => Math.max(0, current - 1))
  }

  async function deliverCode(advance: boolean) {
    setSending(true)
    setError('')
    try {
      await sendPasswordCode(email.trim())
      setCode('')
      setResendIn(30)
      if (advance) setStep(1)
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'The code could not be sent.')
    } finally {
      setSending(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = problem()
    setError(message)
    if (message || sending) return

    if (mode === 'login' && step === 0) {
      setStep(1)
      return
    }
    if (mode === 'login' && step === 1) {
      setSending(true)
      try {
        const session = await login(email.trim(), password)
        setAccessToken(session.accessToken)
        navigate('/admin')
      } catch (reason) {
        setError(reason instanceof ApiError ? reason.message : 'That sign-in could not be completed.')
      } finally {
        setSending(false)
      }
      return
    }
    if (mode === 'reset' && step === 0) {
      await deliverCode(true)
      return
    }
    if (mode === 'reset' && step === 1) {
      setSending(true)
      try {
        await verifyEmailCode(email.trim(), code)
        setStep(2)
      } catch (reason) {
        setError(reason instanceof ApiError ? reason.message : 'That code could not be checked.')
      } finally {
        setSending(false)
      }
      return
    }
    if (mode === 'reset' && step < 3) {
      setStep(step + 1)
      return
    }

    setSending(true)
    try {
      const session = await resetPassword(email.trim(), nextPassword)
      setAccessToken(session.accessToken)
      navigate('/admin')
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'The password could not be updated.')
    } finally {
      setSending(false)
    }
  }

  const headline = mode === 'login' ? 'Welcome back.' : 'Choose a new password.'
  const lead =
    mode === 'login'
      ? 'Use the email and password on your seller account.'
      : 'We email a code, then you set the new password.'

  return (
    <main className="marketing-site m-auth-page">
      <section className="m-auth-panel">
        <img src="/hbs.jpeg" alt="" />
        <div className="m-auth-copy">
          <p>{mode === 'login' ? 'Sign in' : 'Reset password'}</p>
          <h2>{headline}</h2>
          <p>{lead}</p>
        </div>
      </section>
      <div className="m-auth">
        <Link className="m-logo" to="/">
          <img src="/storefront%20logo.png" alt="Shopfront" />
        </Link>
        <div className="m-auth-bar">
          {step > 0 || mode === 'reset' ? (
            <button type="button" className="m-auth-back" aria-label="Back" onClick={back}>
              <ArrowLeft size={18} />
            </button>
          ) : null}
          <p className="m-auth-kicker">
            {mode === 'login' ? 'Sign in' : 'Reset'} · {step + 1} of {total}
          </p>
          {mode === 'reset' && step === 1 ? (
            <button
              type="button"
              className="m-auth-skip"
              disabled={sending || resendIn > 0}
              onClick={() => void deliverCode(false)}
            >
              {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend'}
            </button>
          ) : (
            <span />
          )}
        </div>
        <form onSubmit={submit} noValidate>
          {mode === 'login' && step === 0 ? (
            <>
              <h1>What&apos;s your email?</h1>
              <p className="m-auth-lead">This is the email on your seller account.</p>
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  data-step-focus
                  value={email}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setError('')
                  }}
                />
              </label>
            </>
          ) : null}
          {mode === 'login' && step === 1 ? (
            <>
              <h1>Enter your password.</h1>
              <p className="m-auth-lead">The password you chose when you opened the store.</p>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  data-step-focus
                  value={password}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setError('')
                  }}
                />
              </label>
            </>
          ) : null}
          {mode === 'reset' && step === 0 ? (
            <>
              <h1>What&apos;s your email?</h1>
              <p className="m-auth-lead">We&apos;ll send a code if this account exists.</p>
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  data-step-focus
                  value={email}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setError('')
                  }}
                />
              </label>
            </>
          ) : null}
          {mode === 'reset' && step === 1 ? (
            <>
              <h1>Enter the code.</h1>
              <p className="m-auth-lead">We sent a 6-digit code to {email.trim()}.</p>
              <label>
                Code
                <input
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  data-step-focus
                  value={code}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => {
                    setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                    setError('')
                  }}
                />
              </label>
            </>
          ) : null}
          {mode === 'reset' && step === 2 ? (
            <>
              <h1>Choose a new password.</h1>
              <p className="m-auth-lead">Use at least 8 characters.</p>
              <label>
                New password
                <input
                  name="new-password"
                  type="password"
                  autoComplete="new-password"
                  data-step-focus
                  value={nextPassword}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => {
                    setNextPassword(event.target.value)
                    setError('')
                  }}
                />
              </label>
            </>
          ) : null}
          {mode === 'reset' && step === 3 ? (
            <>
              <h1>Confirm the new password.</h1>
              <p className="m-auth-lead">Enter the same password again.</p>
              <label>
                Confirm password
                <input
                  name="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  data-step-focus
                  value={confirmPassword}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value)
                    setError('')
                  }}
                />
              </label>
            </>
          ) : null}
          {error ? <span className="m-field-error">{error}</span> : null}
          <div className="m-auth-actions">
            <button type="submit" className="m-button" disabled={sending}>
              {sending
                ? mode === 'reset' && step === 0
                  ? 'Sending…'
                  : mode === 'reset' && step === 3
                    ? 'Updating…'
                    : mode === 'login' && step === 1
                      ? 'Signing in…'
                      : 'Sending…'
                : mode === 'login' && step === 1
                  ? 'Log in'
                  : mode === 'reset' && step === 0
                    ? 'Send code'
                    : mode === 'reset' && step === 3
                      ? 'Update password'
                      : 'Continue'}
            </button>
          </div>
        </form>
        {mode === 'login' ? (
          <p className="m-auth-note">
            <button type="button" className="m-text-button" onClick={beginReset}>
              Forgot password?
            </button>
          </p>
        ) : null}
        <p className="m-auth-note">
          Need an account? <Link to="/admin/register">Get started</Link>
        </p>
      </div>
    </main>
  )
}
