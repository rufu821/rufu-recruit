import {defineConfig} from '@playwright/test'
export default defineConfig({
 testDir:'tests',workers:1,timeout:45000,
 use:{browserName:'chromium',launchOptions:{executablePath:process.env.RUFU_CHROMIUM||undefined,args:['--no-sandbox']}},
 webServer:[
  {command:'npm run edit -- --no-open',url:'http://127.0.0.1:5173/api/site',reuseExistingServer:true,timeout:60000},
  {command:'npm run preview',url:'http://127.0.0.1:4173',reuseExistingServer:true,timeout:60000}
 ]
})
