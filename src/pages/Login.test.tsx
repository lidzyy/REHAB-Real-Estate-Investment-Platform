import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Login from './Login'

const demoUsersResponse = [
  { email: 'demo@rehab.pt', password: 'rehab2024', planId: 'starter', billing: 'monthly' }
]

describe('Login page', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input?.toString?.() ?? ''
      if (url.includes('/api/demo-users')) {
        return new Response(JSON.stringify(demoUsersResponse), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        })
      }
      return new Response(JSON.stringify({ ok: true, user: null }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('mostra contas de demonstração quando disponíveis', async () => {
    render(<Login />)

    await waitFor(() => {
      expect(screen.getByText('Contas de demonstração')).toBeInTheDocument()
    })

    expect(screen.getByText('demo@rehab.pt')).toBeInTheDocument()
    expect(screen.getByText('rehab2024')).toBeInTheDocument()
  })

  it('valida email antes de submeter', async () => {
    const user = userEvent.setup()
    render(<Login />)

    const submitButton = screen.getByRole('button', { name: 'Entrar' })
    await user.click(submitButton)

    expect(await screen.findByText('Email inválido.')).toBeInTheDocument()
  })
})
