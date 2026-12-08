<script setup>
import { reactive, onMounted } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const form = reactive({
  email: '',
  password: '',
  remember: false,
})

onMounted(() => authStore.clearErrors())

async function handleLogin() {
  const ok = await authStore.login({ ...form })
  if (ok) {
    router.push({ name: 'home' })
  }
}
</script>

<template>
  <section class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
    <h2 class="text-xl font-bold text-slate-900">登入帳號</h2>

    <div
      v-if="authStore.errorMessage"
      class="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
    >
      {{ authStore.errorMessage }}
    </div>

    <form @submit.prevent="handleLogin" class="mt-5 space-y-4">
      <div>
        <label class="block text-sm font-medium text-slate-700">Email</label>
        <input
          v-model="form.email"
          type="email"
          required
          class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
        <p v-if="authStore.validationErrors.email" class="mt-1 text-xs text-rose-600">
          {{ authStore.validationErrors.email[0] }}
        </p>
      </div>

      <div>
        <label class="block text-sm font-medium text-slate-700">密碼</label>
        <input
          v-model="form.password"
          type="password"
          required
          class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
      </div>

      <label class="flex items-center gap-2 text-sm text-slate-600">
        <input
          v-model="form.remember"
          type="checkbox"
          class="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
        />
        記住我
      </label>

      <button
        type="submit"
        :disabled="authStore.loading"
        class="w-full cursor-pointer rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {{ authStore.loading ? '登入中...' : '登入' }}
      </button>
    </form>

    <p class="mt-4 text-center text-sm text-slate-600">
      還沒有帳號？
      <RouterLink to="/register" class="font-medium text-emerald-600 hover:underline">前往註冊</RouterLink>
    </p>
  </section>
</template>