import { test, expect } from '@playwright/test'

test.describe('Sanctum SPA 認證端對端測試', () => {
  test('完整流程：未登入導向、註冊、重整保留登入、登出、錯誤密碼與重新登入', async ({ page }) => {
    const uniqueEmail = `e2e-${Date.now()}@example.com`
    const password = 'password123'

    // 1. 未登入訪問首頁，應被 Vue Router 導航守衛攔截並導向 /login
    await page.goto('/')
    await expect(page).toHaveURL(/\/login$/)

    // 2. 公開頁面 /about 未登入也能瀏覽
    await page.goto('/about')
    await expect(page.getByText('關於本系統')).toBeVisible()
    await expect(page.getByText('未登入', { exact: true })).toBeVisible()

    // 3. 前往註冊頁建立新帳號
    await page.goto('/register')
    await page.locator('input[type="text"]').fill('E2E Tester')
    await page.locator('input[type="email"]').fill(uniqueEmail)
    await page.locator('input[type="password"]').first().fill(password)
    await page.locator('input[type="password"]').nth(1).fill(password)
    await page.getByRole('button', { name: '註冊並登入' }).click()

    // 註冊成功應跳轉首頁並顯示使用者資訊
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByText('歡迎回來，E2E Tester')).toBeVisible()
    await expect(page.getByText(uniqueEmail)).toBeVisible()

    // 4. 模擬使用者按 F5 重新整理，驗證 Sanctum Session Cookie 是否持久有效
    await page.reload()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByText('歡迎回來，E2E Tester')).toBeVisible()

    // 5. 已登入時手動訪問 /login，應自動導回首頁
    await page.goto('/login')
    await expect(page).toHaveURL(/\/$/)

    // 6. 點擊登出，應清除 Session 並導向 /login
    await page.getByRole('button', { name: '登出' }).click()
    await expect(page).toHaveURL(/\/login$/)

    // 登出後再訪首頁應被攔截回 /login
    await page.goto('/')
    await expect(page).toHaveURL(/\/login$/)

    // 7. 測試輸入錯誤密碼，應顯示驗證錯誤並停留在 /login
    await page.locator('input[type="email"]').fill(uniqueEmail)
    await page.locator('input[type="password"]').fill('wrong-password')
    await page.getByRole('button', { name: '登入' }).click()

    await expect(page).toHaveURL(/\/login$/)
    await expect(page.locator('.text-rose-700')).toBeVisible()

    // 8. 改用正確密碼重新登入
    await page.locator('input[type="password"]').fill(password)
    await page.getByRole('button', { name: '登入' }).click()

    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByText('歡迎回來，E2E Tester')).toBeVisible()
  })
})