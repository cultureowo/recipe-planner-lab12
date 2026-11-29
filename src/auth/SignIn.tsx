import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, CookingPot } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { Notice, Photo } from '../shared/ui'
import { credentialsSchema, logIn, useSession } from './session'

type ReturnState = { from?: string }

export function RequireSession() {
  const status = useSession((state) => state.status)
  const { pathname, search } = useLocation()
  if (status === 'loading') return <Notice title="Перевіряємо сеанс…" />
  if (status === 'guest') return <Navigate replace to="/login" state={{ from: pathname + search }} />
  return <Outlet />
}

export function SignIn() {
  const status = useSession((state) => state.status)
  const location = useLocation()
  const target = (location.state as ReturnState | null)?.from
  const back = target && /^\/(planner|favorites|recipes\/\d+)?(\?.*)?$/.test(target) ? target : '/planner'
  const form = useForm({ resolver: zodResolver(credentialsSchema) })
  const { errors, isSubmitting } = form.formState
  if (status === 'member') return <Navigate replace to={back} />

  return <section className="sign-in">
    <div className="sign-in__form">
      <span className="brand__mark"><CookingPot aria-hidden="true" size={22} /></span>
      <h1>Увійти в Meal Mood</h1>
      <p>Зберігай улюблені рецепти й плануй меню на тиждень.</p>
      <form className="meal-form" noValidate onSubmit={form.handleSubmit(async (values) => {
        form.clearErrors('root')
        try {
          await logIn(values)
        } catch (error) {
          form.setError('root', { message: error instanceof Error ? error.message : 'Не вдалося увійти.' })
        }
      })} aria-busy={isSubmitting}>
        <label htmlFor="sign-in-username">Логін</label>
        <input id="sign-in-username" autoComplete="username" {...form.register('username')} aria-invalid={!!errors.username}
          aria-describedby={errors.username ? 'username-error' : undefined} />
        {errors.username && <p className="meal-form__error" id="username-error">{errors.username.message}</p>}
        <label htmlFor="sign-in-password">Пароль</label>
        <input id="sign-in-password" type="password" autoComplete="current-password" {...form.register('password')} aria-invalid={!!errors.password}
          aria-describedby={errors.password ? 'password-error' : undefined} />
        {errors.password && <p className="meal-form__error" id="password-error">{errors.password.message}</p>}
        {errors.root && <p className="meal-form__error" role="alert">{errors.root.message}</p>}
        <button className="button button--primary" disabled={isSubmitting || status === 'loading'}>
          {isSubmitting ? 'Входимо…' : 'Увійти'} <ArrowRight size={17} aria-hidden="true" />
        </button>
      </form>
      <Link to="/" replace>Продовжити як гість</Link>
    </div>
    <Photo src={import.meta.env.BASE_URL + 'food/6.webp'} eager />
  </section>
}
