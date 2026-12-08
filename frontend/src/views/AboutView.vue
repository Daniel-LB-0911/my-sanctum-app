<script setup>
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()
</script>

<template>
  <section class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
    <h2 class="text-xl font-bold text-slate-900">關於本系統</h2>
    <p class="mt-2 text-sm text-slate-600">這是一個公開頁面，未登入也能瀏覽。</p>

    <div class="mt-4 flex items-center gap-2 text-sm">
      <span class="text-slate-600">目前登入狀態：</span>
      <span
        v-if="authStore.isAuthenticated"
        class="rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-700"
      >
        已登入 ({{ authStore.user.name }})
      </span>
      <span
        v-else
        class="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-600"
      >
        未登入
      </span>
    </div>
  </section>
</template>