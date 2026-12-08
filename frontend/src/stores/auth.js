import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '../api/axios'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const initialized = ref(false)
  const loading = ref(false)
  const errorMessage = ref('')
  const validationErrors = ref({})

  const isAuthenticated = computed(() => !!user.value)

  function clearErrors() {
    errorMessage.value = ''
    validationErrors.value = {}
  }

  function handleError(err) {
    if (err.response?.status === 422) {
      validationErrors.value = err.response.data.errors || {}
      errorMessage.value = err.response.data.message || '資料驗證失敗'
    } else {
      errorMessage.value = err.response?.data?.message || '發生未知錯誤'
    }
  }

  async function getCsrfCookie() {
    await api.get('/sanctum/csrf-cookie')
  }

  async function fetchUser() {
    loading.value = true
    try {
      const { data } = await api.get('/api/user')
      user.value = data
    } catch {
      user.value = null
    } finally {
      initialized.value = true
      loading.value = false
    }
  }

  async function register(payload) {
    clearErrors()
    loading.value = true
    try {
      await getCsrfCookie()
      const { data } = await api.post('/api/register', payload)
      user.value = data.user
      return true
    } catch (err) {
      handleError(err)
      return false
    } finally {
      loading.value = false
    }
  }

  async function login(credentials) {
    clearErrors()
    loading.value = true
    try {
      await getCsrfCookie()
      const { data } = await api.post('/api/login', credentials)
      user.value = data.user
      return true
    } catch (err) {
      handleError(err)
      return false
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    clearErrors()
    loading.value = true
    try {
      await api.post('/api/logout')
      user.value = null
    } catch (err) {
      handleError(err)
    } finally {
      loading.value = false
    }
  }

  return {
    user,
    initialized,
    loading,
    errorMessage,
    validationErrors,
    isAuthenticated,
    clearErrors,
    fetchUser,
    register,
    login,
    logout,
  }
})