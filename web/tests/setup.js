import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

afterEach(() => {
  cleanup()
  sessionStorage.clear()
})
window.scrollTo = vi.fn()
window.matchMedia = (q) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} })
globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} }
globalThis.IntersectionObserver = class { observe() {} disconnect() {} unobserve() {} }
HTMLCanvasElement.prototype.getContext = () => null
