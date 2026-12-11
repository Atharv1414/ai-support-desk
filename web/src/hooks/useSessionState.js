import { useEffect, useState } from 'react'

/** State that survives a reload in the same tab, and falls back quietly if storage is refused. */
export default function useSessionState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = sessionStorage.getItem(key)
      return saved === null ? initial : JSON.parse(saved)
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      if (value === null || value === undefined) sessionStorage.removeItem(key)
      else sessionStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* private browsing: it is only lost on reload */
    }
  }, [key, value])
  return [value, setValue]
}
