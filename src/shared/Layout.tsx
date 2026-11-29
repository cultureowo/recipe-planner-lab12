import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Bookmark, CalendarDays, CookingPot, Moon, Sun, WifiOff } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { usePreferences } from '../planner/store'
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
  const { role, theme, setRole, toggleTheme } = usePreferences()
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
        <Link to="/" className="brand"><span className="brand__mark"><CookingPot size={19} aria-hidden="true" /></span>тарілка<span className="brand__dot">.</span></Link>
        <nav className="masthead__nav" aria-label="Основна навігація">
          <NavLink to="/" end>Рецепти</NavLink>
          <NavLink to="/favorites"><Bookmark size={16} aria-hidden="true" />Обране</NavLink>
          <NavLink to="/planner"><CalendarDays size={16} aria-hidden="true" />Мій тиждень</NavLink>
        </nav>
        <div className="masthead__controls">
          <button className="icon-button" type="button" aria-label="Темна тема" aria-pressed={theme === 'dark'} onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <label className="visually-hidden" htmlFor="profile-role">Режим користувача</label>
          <select className="masthead__role" id="profile-role" value={role} onChange={(event) => setRole(event.target.value === 'planner' ? 'planner' : 'guest')}>
            <option value="guest">Гість</option><option value="planner">Планувальник</option>
          </select>
        </div>
      </div>
    </header>
    <div className="connection" role="status">
      {!online && <span><WifiOff aria-hidden="true" size={17} /> Ви офлайн. Каталог доступний зі збереженої копії, а меню можна редагувати.</span>}
    </div>
    <main id="main" className="page" ref={main} tabIndex={-1}><Outlet /></main>
    <footer className="footer"><span>тарілка.</span><a href="https://dummyjson.com/docs/recipes">Рецепти від DummyJSON</a></footer>
  </>
}

export function Missing() {
  return <section className="page-heading">
    <h1>Цієї сторінки немає</h1>
    <ActionLink to="/">До рецептів</ActionLink>
  </section>
}
