<script setup>
import { RouterLink, RouterView } from 'vue-router'
import { useAuthStore } from './stores/auth'

const authStore = useAuthStore()
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800">
    <header class="border-b border-slate-200 bg-white">
      <nav class="mx-auto flex max-w-xl items-center gap-6 px-4 py-4 text-sm font-medium text-slate-600">
        <RouterLink to="/" active-class="text-emerald-600 font-semibold" class="hover:text-slate-900">
          首頁 (需登入)
        </RouterLink>
        <RouterLink to="/about" active-class="text-emerald-600 font-semibold" class="hover:text-slate-900">
          關於頁面 (公開)
        </RouterLink>

        <div v-if="!authStore.isAuthenticated" class="ml-auto flex items-center gap-4">
          <RouterLink to="/login" active-class="text-emerald-600 font-semibold" class="hover:text-slate-900">
            登入
          </RouterLink>
          <RouterLink
            to="/register"
            active-class="bg-emerald-700"
            class="rounded-lg bg-emerald-600 px-3 py-1.5 text-white hover:bg-emerald-700"
          >
            註冊
          </RouterLink>
        </div>
      </nav>
    </header>

    <main class="mx-auto max-w-xl px-4 py-10">
      <RouterView />
    </main>
  </div>
</template>