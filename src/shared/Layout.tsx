import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Bookmark, CalendarDays, CookingPot, LogIn, LogOut, Moon, Sun, WifiOff } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { usePreferences } from '../planner/store'
import { logOut, useSession } from '../auth/session'
import { ActionLink } from './ui'

function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

export function Layout() {
  const { theme, toggleTheme } = usePreferences()
  const status = useSession((state) => state.status)
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    main.current?.focus()
    window.scrollTo(0, 0)
  }, [pathname])

  return <>
    <a className="skip-link" href="#main" onClick={(event) => { event.preventDefault(); main.current?.focus() }}>До основного вмісту</a>
    <header className="masthead">
      <div className="masthead__inner">
        <Link to="/" className="brand"><span className="brand__mark"><CookingPot size={19} aria-hidden="true" /></span>Meal Mood</Link>
        <nav className="masthead__nav" aria-label="Основна навігація">
          <NavLink to="/" end>Рецепти</NavLink>
          <NavLink to="/favorites"><Bookmark size={16} aria-hidden="true" />Обране</NavLink>
          <NavLink to="/planner"><CalendarDays size={16} aria-hidden="true" />Мій тиждень</NavLink>
        </nav>
        <div className="masthead__controls">
          <button className="icon-button" type="button" aria-label="Темна тема" aria-pressed={theme === 'dark'} onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          {status === 'member'
            ? <button className="button button--account" onClick={() => void logOut()}><LogOut size={17} aria-hidden="true" />Вийти</button>
            : <Link className="button button--account" to="/login"><LogIn size={17} aria-hidden="true" />Увійти</Link>}
        </div>
      </div>
    </header>
    <div className="connection" role="status">
      {!online && <span><WifiOff aria-hidden="true" size={17} /> {status === 'member' ? 'Ви офлайн. Каталог і меню доступні в цьому браузері.' : 'Ви офлайн. Каталог доступний зі збереженої копії.'}</span>}
    </div>
    <main id="main" className="page" ref={main} tabIndex={-1}><Outlet /></main>
    <footer className="footer"><span>Meal Mood</span><a href="https://dummyjson.com/docs/recipes">Рецепти від DummyJSON</a></footer>
  </>
}

export function Missing() {
  return <section className="page-heading">
    <h1>Цієї сторінки немає</h1>
    <ActionLink to="/">До рецептів</ActionLink>
  </section>
}
