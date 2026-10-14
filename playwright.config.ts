import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'./e2e',outputDir:'./test-results',workers:1,reporter:'list',timeout:30000,
  use:{baseURL:'http://127.0.0.1:5173',headless:true,launchOptions:{executablePath:process.env.CHROME_PATH??'/usr/bin/google-chrome',args:['--no-sandbox']}},
  webServer:[
    {command:'npm run dev',url:'http://127.0.0.1:5173',reuseExistingServer:true},
    {command:'npm run preview -- --port 4173',url:'http://127.0.0.1:4173',reuseExistingServer:true},
  ],
});
