<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

async function handleLogout() {
  await authStore.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <section v-if="authStore.user" class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
    <div class="flex items-center justify-between border-b border-slate-100 pb-4">
      <div>
        <p class="text-xs font-medium uppercase tracking-wider text-emerald-600">Sanctum Authenticated</p>
        <h2 class="mt-1 text-2xl font-bold text-slate-900">歡迎回來，{{ authStore.user.name }}</h2>
      </div>
      <span class="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
        ID: {{ authStore.user.id }}
      </span>
    </div>

    <div class="mt-4 space-y-2 text-sm text-slate-600">
      <p><span class="font-medium text-slate-800">Email：</span>{{ authStore.user.email }}</p>
    </div>

    <div class="mt-6 flex flex-wrap gap-3">
      <button
        @click="authStore.fetchUser()"
        :disabled="authStore.loading"
        class="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        重新驗證 /api/user
      </button>
      <button
        @click="handleLogout"
        :disabled="authStore.loading"
        class="cursor-pointer rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        登出
      </button>
    </div>
  </section>
</template>