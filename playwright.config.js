import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests',testMatch:'*browser.spec.js',use:{baseURL:'http://127.0.0.1:4173',channel:'chrome',headless:true},webServer:{command:'npm run dev',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI}});
