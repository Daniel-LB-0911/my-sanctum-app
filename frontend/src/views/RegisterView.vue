<script setup>
import { reactive, onMounted } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const form = reactive({
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
})

onMounted(() => authStore.clearErrors())

async function handleRegister() {
  const ok = await authStore.register({ ...form })
  if (ok) {
    router.push({ name: 'home' })
  }
}
</script>

<template>
  <section class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
    <h2 class="text-xl font-bold text-slate-900">註冊帳號</h2>

    <div
      v-if="authStore.errorMessage"
      class="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
    >
      {{ authStore.errorMessage }}
    </div>

    <form @submit.prevent="handleRegister" class="mt-5 space-y-4">
      <div>
        <label class="block text-sm font-medium text-slate-700">名稱</label>
        <input
          v-model="form.name"
          type="text"
          required
          class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
        <p v-if="authStore.validationErrors.name" class="mt-1 text-xs text-rose-600">
          {{ authStore.validationErrors.name[0] }}
        </p>
      </div>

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
        <label class="block text-sm font-medium text-slate-700">密碼 (至少 8 碼)</label>
        <input
          v-model="form.password"
          type="password"
          required
          class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
        <p v-if="authStore.validationErrors.password" class="mt-1 text-xs text-rose-600">
          {{ authStore.validationErrors.password[0] }}
        </p>
      </div>

      <div>
        <label class="block text-sm font-medium text-slate-700">確認密碼</label>
        <input
          v-model="form.password_confirmation"
          type="password"
          required
          class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
      </div>

      <button
        type="submit"
        :disabled="authStore.loading"
        class="w-full cursor-pointer rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {{ authStore.loading ? '註冊中...' : '註冊並登入' }}
      </button>
    </form>

    <p class="mt-4 text-center text-sm text-slate-600">
      已有帳號？
      <RouterLink to="/login" class="font-medium text-emerald-600 hover:underline">前往登入</RouterLink>
    </p>
  </section>
</template>