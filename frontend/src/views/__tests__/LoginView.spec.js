import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import LoginView from '@/views/LoginView.vue'
import api from '@/api/axios'

vi.mock('@/api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<div>Home</div>' } },
      { path: '/login', name: 'login', component: LoginView },
      { path: '/register', name: 'register', component: { template: '<div>Register</div>' } },
    ],
  })
}

describe('LoginView.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('填寫帳密並送出表單後應成功登入並跳轉至首頁', async () => {
    api.get.mockResolvedValueOnce({})
    api.post.mockResolvedValueOnce({
      data: { user: { id: 1, name: 'Daniel', email: 'daniel@example.com' } },
    })

    const router = createTestRouter()
    await router.push('/login')
    await router.isReady()

    const wrapper = mount(LoginView, {
      global: {
        plugins: [router],
      },
    })

    await wrapper.find('input[type="email"]').setValue('daniel@example.com')
    await wrapper.find('input[type="password"]').setValue('password123')
    await wrapper.find('form').trigger('submit.prevent')

    await flushPromises()

    expect(api.post).toHaveBeenCalledWith('/api/login', {
      email: 'daniel@example.com',
      password: 'password123',
      remember: false,
    })
    expect(router.currentRoute.value.name).toBe('home')
  })

  it('登入失敗時畫面上應顯示錯誤訊息', async () => {
    api.get.mockResolvedValueOnce({})
    api.post.mockRejectedValueOnce({
      response: {
        status: 422,
        data: {
          message: '帳號或密碼錯誤',
          errors: { email: ['找不到相符的使用者'] },
        },
      },
    })

    const router = createTestRouter()
    await router.push('/login')
    await router.isReady()

    const wrapper = mount(LoginView, {
      global: {
        plugins: [router],
      },
    })

    await wrapper.find('input[type="email"]').setValue('bad@example.com')
    await wrapper.find('input[type="password"]').setValue('wrong')
    await wrapper.find('form').trigger('submit.prevent')

    await flushPromises()

    expect(wrapper.text()).toContain('帳號或密碼錯誤')
    expect(wrapper.text()).toContain('找不到相符的使用者')
  })
})