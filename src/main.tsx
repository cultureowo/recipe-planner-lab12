import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HashRouter, Route, Routes } from 'react-router'
import { Layout, Missing } from './shared/Layout'
import { Catalog, Favorites } from './recipes/Catalog'
import { Notice } from './shared/ui'
import { RequireSession, SignIn } from './auth/SignIn'
import { refreshSession } from './auth/session'
import './styles.scss'

const Detail = lazy(() => import('./recipes/Detail').then(({ Detail }) => ({ default: Detail })))
const Planner = lazy(() => import('./planner/Planner').then(({ Planner }) => ({ default: Planner })))

const client = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60_000, retry: 1 },
  },
})

void refreshSession()
window.addEventListener('online', () => void refreshSession())

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}>
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Catalog />} />
          <Route path="recipes/:id" element={<Suspense fallback={<Notice title="Відкриваємо рецепт…" />}><Detail /></Suspense>} />
          <Route path="login" element={<SignIn />} />
          <Route element={<RequireSession />}>
            <Route path="favorites" element={<Favorites />} />
            <Route path="planner" element={<Suspense fallback={<Notice title="Відкриваємо меню…" />}><Planner /></Suspense>} />
          </Route>
          <Route path="*" element={<Missing />} />
        </Route>
      </Routes>
    </HashRouter>
  </QueryClientProvider>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js', { updateViaCache: 'none' }).catch(console.error)
}
