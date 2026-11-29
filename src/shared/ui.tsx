import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, ImageOff, X } from 'lucide-react'
import { Link } from 'react-router'

export function Photo({ src, eager = false }: { src: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false)
  return <div className="photo">
    {failed ? <span className="photo__placeholder" aria-hidden="true"><ImageOff size={28} /></span>
      : <img src={src} alt="" loading={eager ? 'eager' : 'lazy'} onError={() => setFailed(true)} />}
  </div>
}

export function Notice({ title, children, error = false }: { title: string; children?: ReactNode; error?: boolean }) {
  return <section className="notice" role={error ? 'alert' : 'status'}>
    <strong>{title}</strong>
    {children}
  </section>
}

export function ActionLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link className="button button--primary" to={to}>{children}<ArrowUpRight aria-hidden="true" size={17} /></Link>
}

export function Dialog({ title, children, close, busy = false }: {
  title: string; children: ReactNode; close: () => void; busy?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const element = dialog.current
    const trigger = document.activeElement
    element?.showModal()
    return () => {
      element?.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
      else document.querySelector<HTMLElement>('#main h1')?.focus()
    }
  }, [])
  return <dialog className="dialog" ref={dialog} aria-labelledby={id}
    onCancel={(event) => { event.preventDefault(); if (!busy) close() }}>
    <div className="dialog__heading">
      <h2 id={id}>{title}</h2>
      <button type="button" className="icon-button" aria-label="Закрити" onClick={close} disabled={busy}><X size={20} /></button>
    </div>
    {children}
  </dialog>
}
