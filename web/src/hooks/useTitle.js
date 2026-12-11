import { useEffect } from 'react'

export default function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Glasshouse` : 'Glasshouse, a support desk with glass walls'
  }, [title])
}
