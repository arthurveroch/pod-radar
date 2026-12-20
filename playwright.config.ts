import {defineConfig,devices} from "@playwright/test";
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
export default defineConfig({testDir:"./tests/e2e",use:{baseURL:"http://127.0.0.1:3000",...devices["Desktop Chrome"],launchOptions:executablePath?{executablePath}:{}},webServer:{command:"npm run start -- --hostname 127.0.0.1",url:"http://127.0.0.1:3000",reuseExistingServer:!process.env.CI,timeout:120000}});
