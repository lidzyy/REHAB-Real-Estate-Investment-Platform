import '@testing-library/jest-dom/vitest'

// Reset fetch mocks between tests if msw is used
afterEach(() => {
  vi.restoreAllMocks()
})
