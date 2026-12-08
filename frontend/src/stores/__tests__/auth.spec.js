import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import api from '@/api/axios'

vi.mock('@/api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

describe('useAuthStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('預設應為未登入狀態', () => {
    const store = useAuthStore()
    expect(store.user).toBeNull()
    expect(store.isAuthenticated).toBe(false)
  })

  it('登入成功應先取 CSRF Cookie 並更新 user 狀態', async () => {
    const mockUser = { id: 1, name: 'Daniel', email: 'daniel@example.com' }
    api.get.mockResolvedValueOnce({})
    api.post.mockResolvedValueOnce({ data: { user: mockUser } })

    const store = useAuthStore()
    const result = await store.login({ email: 'daniel@example.com', password: 'secret' })

    expect(result).toBe(true)
    expect(api.get).toHaveBeenCalledWith('/sanctum/csrf-cookie')
    expect(api.post).toHaveBeenCalledWith('/api/login', {
      email: 'daniel@example.com',
      password: 'secret',
    })
    expect(store.user).toEqual(mockUser)
    expect(store.isAuthenticated).toBe(true)
  })

  it('登入驗證失敗 (422) 應記錄錯誤訊息並回傳 false', async () => {
    api.get.mockResolvedValueOnce({})
    api.post.mockRejectedValueOnce({
      response: {
        status: 422,
        data: {
          message: '驗證失敗',
          errors: { email: ['帳號或密碼錯誤'] },
        },
      },
    })

    const store = useAuthStore()
    const result = await store.login({ email: 'wrong@example.com', password: '123' })

    expect(result).toBe(false)
    expect(store.isAuthenticated).toBe(false)
    expect(store.errorMessage).toBe('驗證失敗')
    expect(store.validationErrors.email).toEqual(['帳號或密碼錯誤'])
  })

  it('登出應呼叫 /api/logout 並清空 user', async () => {
    api.post.mockResolvedValueOnce({})

    const store = useAuthStore()
    store.user = { id: 1, name: 'Daniel' }

    await store.logout()

    expect(api.post).toHaveBeenCalledWith('/api/logout')
    expect(store.user).toBeNull()
    expect(store.isAuthenticated).toBe(false)
  })
})