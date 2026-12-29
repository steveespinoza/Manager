import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'

type Props = { title: string; busy: boolean; onClose: () => void; children: ReactNode }

export default function Modal({ title, busy, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    // Cerrarlo antes de quitarlo devuelve el foco al botón que lo abrió.
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
    >
      <h2 id={titleId}>{title}</h2>
      {children}
    </dialog>
  )
}
