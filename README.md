# Laravel 13 Sanctum (SPA) + Vue 3 + MariaDB + Nginx Docker 全端範例

本專案使用 Docker Compose 整合前後端分離架構，開發環境透過 **Nginx 統一入口反向代理**，實現基於 **Cookie / Session** 的 Laravel Sanctum SPA 同源驗證模式，並涵蓋 **Feature Test / Unit Test / E2E Test** 完整測試金字塔。

---

## 技術棧 (Tech Stack)

* **Web Server / Proxy**: Nginx 1.27 (Alpine)
* **後端 (Backend)**: Laravel 13, Laravel Sanctum, PHP 8.4 FPM, Composer 2, PHPUnit
* **資料庫 (Database)**: MariaDB 11 (開發環境)、SQLite `:memory:` (後端自動化測試)
* **前端 (Frontend)**: Vue 3 (Composition API), Vite, Vue Router, Pinia, Axios, Tailwind CSS v4 (`@tailwindcss/vite`), Yarn 1.x
* **前端單元/元件測試**: Vitest, `@vue/test-utils`, `happy-dom`
* **端對端測試 (E2E)**: Playwright (`@playwright/test` + `mcr.microsoft.com/playwright:v1.65.2-noble`)
* **容器化**: Docker & Docker Compose (`compose.yaml`)

---

## 系統架構與請求流程（開發環境：Nginx 同源代理）

開發階段透過 Nginx 統一監聽 `http://localhost` (Port 80)，讓前後端處於**完全同源 (Same-Origin)** 環境，無需設定 CORS 即可收發 Cookie：

```text
瀏覽器 / Playwright Chromium (http://localhost)
   │
   ▼
Nginx (:80)
   ├── /api/* , /sanctum/* ──(FastCGI)──▶ PHP-FPM (Laravel) ──▶ MariaDB (:3306)
   └── /* (其餘頁面與資源)  ──(Proxy)────▶ Vite Dev Server (:5173, 含 HMR WebSocket)
```

### 目錄結構

```text
my-sanctum-app/
├── compose.yaml
├── docker/
│   ├── nginx/default.conf                    # Nginx 路由分流設定
│   ├── php/Dockerfile                        # PHP 8.4 + 擴充套件 + Composer
│   ├── node/Dockerfile                       # Node 22 + Yarn
│   └── playwright/Dockerfile                 # Playwright Ubuntu Noble + Chromium
├── backend/                                  # Laravel 13 後端專案
│   └── tests/Feature/Api/AuthTest.php        # Sanctum SPA 認證 Feature Test
├── frontend/                                 # Vue 3 前端專案
│   ├── vitest.config.js                      # Vitest 測試設定
│   └── src/
│       ├── api/axios.js                      # Axios 實例 (withCredentials / withXSRFToken)
│       ├── router/index.js                   # Vue Router + 登入驗證守衛
│       ├── stores/
│       │   ├── auth.js                       # Pinia Auth Store
│       │   └── __tests__/auth.spec.js        # Store 單元測試
│       └── views/
│           ├── HomeView.vue / AboutView.vue
│           ├── LoginView.vue / RegisterView.vue
│           └── __tests__/LoginView.spec.js   # 元件整合測試
└── e2e/                                      # Playwright E2E 端對端測試專案
    ├── .dockerignore
    ├── .gitignore                            # 忽略 node_modules、test-results、playwright-report
    ├── package.json
    ├── playwright.config.js
    └── tests/
        └── auth.spec.js                      # 真實瀏覽器完整認證流程測試
```

---

## Sanctum SPA 驗證機制筆記

### 1. 後端關鍵設定 (`backend/`)
* **`.env`**：
  * `APP_URL=http://localhost`
  * `DB_CONNECTION=mariadb`、`DB_HOST=db`
  * `SESSION_DRIVER=database`、`SESSION_DOMAIN=null`
  * `SANCTUM_STATEFUL_DOMAINS=localhost,127.0.0.1`
* **`bootstrap/app.php`**：啟用 `$middleware->statefulApi();`，讓 `/api/*` 自動套用 Session 與 CSRF 驗證中介層。
* **`AuthController.php`**：
  * 登入使用 `Auth::guard('web')->attempt(...)` 並呼叫 `$request->session()->regenerate()` 防止 Session Fixation 攻擊。
  * 登出時**必須明確指定** `Auth::guard('web')->logout()`（因為在 `auth:sanctum` 路由下預設 guard 不具 `logout` 方法），並執行 `invalidate()` 與 `regenerateToken()`。

### 2. 前端關鍵設定 (`frontend/`)
* **`src/api/axios.js`**：
  * 設定 `withCredentials: true`（允許攜帶 Cookie）。
  * 設定 `withXSRFToken: true`（Axios 自動讀取 `XSRF-TOKEN` Cookie 並放入 `X-XSRF-TOKEN` Header）。
* **登入/註冊流程**：
  1. 先呼叫 `GET /sanctum/csrf-cookie` 取得 CSRF Token Cookie。
  2. 再發送 `POST /api/login` 或 `POST /api/register`，後端驗證通過後會寫入 HttpOnly 的 `laravel-session` Cookie。
* **Vue Router 導航守衛 (`src/router/index.js`)**：
  * 透過 `authStore.initialized` 確保首次載入或 F5 重新整理時，先呼叫 `GET /api/user` 確認登入狀態。
  * 配合 `meta: { requiresAuth: true }` 與 `meta: { requiresGuest: true }` 自動控制頁面跳轉。

---

## 正式環境：前後端分網域部署注意事項

若未來上線要將前端與後端拆開部署（例如前端在 `https://app.example.com`、後端 API 在 `https://api.example.com`），架構會從「同源」變成「跨來源」，**務必檢查以下 5 項設定**：

### 1. 主網域限制（極重要）
* Sanctum SPA 的 Cookie / Session 驗證機制**必須共用同一個主網域（Top-Level Domain）**，例如 `app.example.com` 與 `api.example.com`（它們同屬 `example.com`，瀏覽器判定為 Same-Site）。
* **如果主網域完全不同**（例如 `frontend.com` 與 `backend.net`），Chrome 與 Safari 會將其視為「第三方 Cookie」而直接封鎖；該情境應改用 Sanctum 的 **API Token (Bearer Token)** 模式，而非 Cookie/Session。

### 2. 後端釋出並設定 CORS (`backend/config/cors.php`)
開發環境靠 Nginx 同源代理沒用到 CORS，分網域後必須執行指令釋出設定檔：
```bash
docker compose exec backend php artisan config:publish cors
```
修改 `backend/config/cors.php`：
```php
return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    // supports_credentials 為 true 時不能寫 '*'，必須指定明確的前端網址
    'allowed_origins' => [env('FRONTEND_URL', 'https://app.example.com')],
    'allowed_headers' => ['*'],
    // ★ 必須為 true，否則瀏覽器在跨網域請求時不會收發 Session / XSRF Cookie
    'supports_credentials' => true,
];
```

### 3. 後端正式環境 `.env` 調整
```env
APP_URL=https://api.example.com
FRONTEND_URL=https://app.example.com

# 填入「前端」的網域（不含 https://）
SANCTUM_STATEFUL_DOMAINS=app.example.com

# ★ 前面一定要加上點 (.)，讓所有子網域共用 Session Cookie
SESSION_DOMAIN=.example.com

# 正式環境走 HTTPS 時務必開啟，確保 Cookie 僅透過加密連線傳送
SESSION_SECURE_COOKIE=true
SESSION_SAME_SITE=lax
```

### 4. 若後端前方有反向代理 / 負載平衡器 (Cloudflare / Nginx / AWS ALB)
當 SSL 憑證終止在前端代理層、後方 PHP 容器走 HTTP 時，Laravel 可能會誤判目前不是 HTTPS 而無法正確設定 Secure Cookie。需在 `backend/bootstrap/app.php` 加上信任代理：
```php
->withMiddleware(function (Middleware $middleware): void {
    $middleware->statefulApi();
    $middleware->trustProxies(at: '*'); // 或指定代理伺服器 IP
})
```

### 5. 前端 `axios.js` 與靜態檔部署 (`frontend/`)
* **`src/api/axios.js`** 需改為讀取環境變數（不可再留空字串 `''`，否則會打向前端自己的網域）：
  ```js
  const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '',
    withCredentials: true,
    withXSRFToken: true,
    // ...
  })
  ```
* 新增 `frontend/.env.production`：
  ```env
  VITE_API_BASE_URL=https://api.example.com
  ```
* 執行 `yarn build` 產出 `dist/` 靜態檔部署，並於靜態伺服器（Nginx / Cloudflare Pages / Vercel）設定 **SPA History Fallback**，避免使用者在 `/about` 或 `/login` 按 F5 重整時出現 404：
  ```nginx
  location / {
      root /var/www/frontend/dist;
      try_files $uri $uri/ /index.html;
  }
  ```

---

## 自動化測試（測試金字塔）

### 1. 後端 Feature Test (Laravel + PHPUnit)
* 測試檔案：`backend/tests/Feature/Api/AuthTest.php`
* 使用 `RefreshDatabase` 與 `phpunit.xml` 預設的 SQLite `:memory:` 執行，不會影響開發中的 MariaDB 資料。
* **重要觀念**：測試 `statefulApi()` 路由（如 `/api/login`、`/api/logout`）時，請求必須帶上 `Referer: http://localhost` Header，Sanctum 的 `EnsureFrontendRequestsAreStateful` 才會初始化 Session Store。

```bash
# 執行所有後端測試
docker compose exec backend php artisan test

# 只執行認證相關測試
docker compose exec backend php artisan test --filter=AuthTest
```

### 2. 前端 Unit & Component Test (Vue 3 + Vitest)
* 測試工具：`vitest` + `@vue/test-utils` + `happy-dom`（輕量級 Node.js DOM 模擬器，不需開啟真實瀏覽器即可驗證元件與 Store）。
* `vitest.config.js` 使用 `mergeConfig` 繼承 `./vite.config.js`，並明確補上 `resolve.alias['@']` 與 `happy-dom` 測試環境。
* `auth.spec.js`：Mock `@/api/axios`，驗證 Pinia Store 登入、422 錯誤處理與登出狀態變化。
* `LoginView.spec.js`：搭配 `createMemoryHistory()` 與 `flushPromises()`，驗證表單送出、錯誤訊息顯示與登入成功後的路由跳轉。

```bash
# 執行一次所有前端測試
docker compose exec frontend yarn test

# 開啟 Watch 監聽模式（開發時邊改邊測）
docker compose exec frontend yarn vitest
```

### 3. 端對端 E2E Test (Playwright + Chromium)
* **獨立容器設計**：不裝在輕量的 `frontend` (Alpine) 容器內，而是另外用 `docker/playwright/Dockerfile` 掛載 `profiles: ["e2e"]`，平常 `docker compose up -d` 不會啟動它，不浪費系統資源。
* **關鍵網路設定**：`compose.yaml` 中設定 `network_mode: "service:nginx"`，讓 Playwright 容器內的 Chromium 直接存取 `http://localhost`（即 Nginx 入口），Cookie 與 Sanctum 驗證行為與真實使用者完全一致。另加上 `ipc: host` 與 `init: true` 防止 Chromium 記憶體崩潰或殘留行程。
* **版本鎖定**：Docker 映像檔（`v1.65.2-noble`）必須與 `e2e/package.json` 的 `@playwright/test` 版本（`1.65.2`）完全一致。

```bash
# 1. 初次建置或修改 e2e/package.json 後建置映像檔
docker compose --profile e2e build e2e

# 2. 執行真實瀏覽器 E2E 測試（須確保主要服務已啟動，測試完會自動清除暫時容器）
docker compose --profile e2e run --rm e2e
```
*(若測試失敗，截圖與追蹤紀錄會輸出至 `e2e/test-results/` 與 `e2e/playwright-report/index.html`)*

#### 技術選型筆記：為什麼選 Playwright 而不是 Cypress？
1. **Docker 容器化體驗更佳**：Playwright 官方 Docker 映像檔可直接以無頭（Headless）CLI 在 Linux / Windows 容器穩定執行；Cypress 的招牌互動式視窗（GUI）依賴桌面顯示環境，在 Windows 容器內不易投射，通常需改裝在本機。
2. **語法直覺 (`async / await`)**：Playwright 使用標準 JS `async/await`，與 Vue / Vitest 習慣一致；Cypress 採用特殊的鏈式指令佇列（`cy.get().then()`），不可直接 `await`。
3. **多頁籤、多帳號與跨引擎支援**：Playwright 從瀏覽器外部透過協定控制，原生免費支援平行多 Worker 測試、多 Context 模擬不同帳號同時操作、以及 WebKit（Safari）引擎測試（有助驗證 Safari 嚴格的 Cookie 政策）；Cypress 則在多頁籤、WebKit 與免費平行測試上較受限。
4. **Vue 生態系趨勢**：`create-vue` 官方腳手架目前已將 Playwright 列為首選 E2E 方案。*(註：若團隊高度依賴本機即時視覺化 Time-Travel Debugger UI，Cypress 仍是非常優秀的選擇。)*

---

## 日常開發常用指令（Linux / Windows 通用）

> 註：Linux 請確認已安裝 Docker Engine 與 Docker Compose v2（使用 `docker compose` 空白分隔，非舊版 `docker-compose`）。

### 啟動與停止容器
```bash
# 背景啟動所有服務
docker compose up -d

# 若修改過 Dockerfile 或前端 package.json，需重新建置
docker compose up -d --build

# 停止並移除容器 (保留資料庫資料)
docker compose down

# 重啟特定容器 (例如修改 vite.config.js 後)
docker compose restart frontend

# 查看容器 log (除錯用)
docker compose logs -f backend
docker compose logs -f frontend
```

### 後端指令 (Laravel / Composer)
```bash
# 執行資料庫 Migration
docker compose exec backend php artisan migrate

# 清除快取
docker compose exec backend php artisan optimize:clear

# 進入後端容器終端機
docker compose exec backend sh
```

### 前端指令 (Vue / Yarn)
```bash
# 安裝新套件 (會同步更新本機 package.json 與 yarn.lock)
docker compose exec frontend yarn add <套件名稱>

# 清除 Vite 預編譯快取
docker compose exec frontend rm -rf node_modules/.vite
```

---

## 若在新電腦還原專案 (Clone 後初始化)

若從 Git 重新下載本專案（不含 `vendor/`、`node_modules/`、`.env`）：

### Linux / macOS (Bash)
```bash
# 1. 複製後端 .env 並設定 DB 與 Sanctum 參數
cp backend/.env.example backend/.env

# 2. 建置並啟動容器
docker compose up -d --build

# 3. 安裝後端套件、設定權限並初始化資料庫
docker compose exec backend composer install
docker compose exec backend php artisan key:generate
docker compose exec backend chown -R www-data:www-data storage bootstrap/cache
docker compose exec backend php artisan migrate
```

### Windows (PowerShell)
```powershell
# 1. 複製後端 .env 並設定 DB 與 Sanctum 參數
Copy-Item backend\.env.example backend\.env

# 2. 建置並啟動容器
docker compose up -d --build

# 3. 安裝後端套件並初始化資料庫 (Windows Docker Desktop 掛載預設可寫入)
docker compose exec backend composer install
docker compose exec backend php artisan key:generate
docker compose exec backend php artisan migrate
```

---

## 實戰踩坑與除錯紀錄 (Troubleshooting)

1. **單行初始化指令：Linux 與 Windows PowerShell 掛載語法差異**
   * **Linux / macOS**：可使用 `$(pwd):/app`（建議加雙引號避免路徑有空白：`"-v $(pwd):/app"`）。
   * **Windows PowerShell**：必須使用 `"${PWD}:/app"` 加上雙引號，否則會出現 `docker: invalid reference format`。
2. **Linux 原生環境 Laravel 寫入權限 (`Permission denied`)**
   * Linux 下本機檔案權限會直接對應進容器，若 `php-fpm` (`www-data`) 無法寫入 log 或快取，需執行：
     ```bash
     docker compose exec backend chown -R www-data:www-data storage bootstrap/cache
     ```
3. **Windows 下建置 Frontend 出現 `invalid file request node_modules/.bin/nanoid`**
   * 本機殘留的 `node_modules` 內含 Linux 符號連結，Windows BuildKit 無法直接打包。
   * 解法：建立 `frontend/.dockerignore`（內容為 `node_modules` 與 `dist`）並刪除本機 `frontend/node_modules`：
     * Linux：`rm -rf frontend/node_modules && printf "node_modules\ndist\n" > frontend/.dockerignore`
     * Windows PowerShell：`cmd /c "rmdir /s /q frontend\node_modules"` 與 `Set-Content -Path .\frontend\.dockerignore -Value "node_modules`ndist" -Encoding Ascii`
4. **MariaDB 11 Healthcheck 失敗 (`unhealthy`)**
   * MariaDB 11 初次初始化需要緩衝時間，改用內建腳本並加上 `start_period: 30s`：
     `test: ["CMD", "healthcheck.sh", "--connect", "--innodb_initialized"]`
5. **Pinia v4 搭配 Yarn 1.x 缺少 `@vue/devtools-api`**
   * Yarn 1.x 不會自動安裝 `peerDependencies`，需手動補裝：`yarn add @vue/devtools-api`。
6. **Vite 在 Docker + Nginx 後方的熱更新 (HMR) 與 `@` 別名**
   * `vite.config.js` 需設定 `server: { host: '0.0.0.0', port: 5173, hmr: { clientPort: 80 } }`。
   * 若程式使用 `@/` 路徑引入，需保留 `resolve.alias['@']` 並於修改設定後重啟 `frontend` 容器。
7. **Vitest 無法解析 `@/` 別名與 Vite config 副檔名警告**
   * `vitest.config.js` 引入設定時需加上副檔名 `./vite.config.js`，並透過 `typeof viteConfig === 'function'` 判斷後在 `vitest.config.js` 內明確補上 `resolve.alias['@']`。
8. **Laravel Feature Test 出現 `Session store not set on request`**
   * 測試 Sanctum SPA 路由時需加上 `Referer: http://localhost` Header，才會觸發 `EnsureFrontendRequestsAreStateful` 建立 Session。
9. **Playwright 嚴格模式衝突 (`strict mode violation`)**
   * `page.getByText('未登入')` 預設為部分比對，若畫面上同時有多處包含該字串會報錯；改為精準比對 `page.getByText('未登入', { exact: true })` 即可解決。
10. **瀏覽器 DevTools 看到其他 `localhost` Cookie**
    * 瀏覽器 Cookie 以「網域」共用（不區分 Port 與專案），同一台電腦過去測試其他 `localhost` 專案留下的 Cookie 會共同顯示，不影響本專案運作。