require('dotenv').config();
const puppeteer = require('puppeteer-core');

const BASE_URL = process.env.KINTONE_BASE_URL;
const APP_ID = process.env.KINTONE_APP_ID || 8;

(async () => {
  const browser = await puppeteer.connect({
    browserURL: 'http://localhost:9222',
    defaultViewport: { width: 1440, height: 900 },
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  await page.goto(`${BASE_URL}/k/admin/app/status?app=${APP_ID}`, {
    waitUntil: 'networkidle2',
    timeout: 30000,
  });
  await new Promise(r => setTimeout(r, 2000));

  // 上部：ステータス一覧
  await page.evaluate(() => window.scrollTo(0, 0));
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: 'screenshots/WF_上部_ステータス.png' });
  console.log('WF_上部_ステータス.png');

  // 中部：アクション定義（完了する〜工事完了）
  await page.evaluate(() => window.scrollTo(0, 750));
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: 'screenshots/WF_中部_アクション1.png' });
  console.log('WF_中部_アクション1.png');

  // 下部：アクション定義（請求書作成〜差し戻し）
  await page.evaluate(() => window.scrollTo(0, 1600));
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: 'screenshots/WF_下部_アクション2.png' });
  console.log('WF_下部_アクション2.png');

  await page.close();
  process.exit(0);
})();
