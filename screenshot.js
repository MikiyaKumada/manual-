require('dotenv').config();
const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const BASE_URL = process.env.KINTONE_BASE_URL;
const LOGIN_ID = process.env.KINTONE_LOGIN_ID;
const PASSWORD = process.env.KINTONE_PASSWORD;
const SCREENSHOTS_DIR = path.join(__dirname, 'screenshots');

if (!fs.existsSync(SCREENSHOTS_DIR)) fs.mkdirSync(SCREENSHOTS_DIR);

const APP_ID = process.env.KINTONE_APP_ID || 8;

const VIEWS = [
  { name: '02_案件一覧',       url: `${BASE_URL}/k/${APP_ID}/?view=5118336` },
  { name: '03_担当①案件一覧',  url: `${BASE_URL}/k/${APP_ID}/?view=8252393` },
  { name: '04_現在進行中案件', url: `${BASE_URL}/k/${APP_ID}/?view=13312194` },
  { name: '05_作業者が自分',   url: `${BASE_URL}/k/${APP_ID}/?view=13312008` },
  { name: '06_当月一覧',       url: `${BASE_URL}/k/${APP_ID}/?view=13312243` },
  { name: '07_先月一覧',       url: `${BASE_URL}/k/${APP_ID}/?view=13312241` },
  { name: '08_翌月一覧',       url: `${BASE_URL}/k/${APP_ID}/?view=13312245` },
];

(async () => {
  // 既存のChromeに接続
  const browser = await puppeteer.connect({
    browserURL: 'http://localhost:9222',
    defaultViewport: { width: 1440, height: 900 },
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  // ログイン
  console.log('ログイン中...');
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2', timeout: 30000 });
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '01_ログイン画面.png') });
  console.log('  → 01_ログイン画面.png');

  await page.type('[name=username]', LOGIN_ID);
  await page.type('[name=password]', PASSWORD);
  await page.click('.login-button');
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });
  console.log('ログイン完了');

  // 各ビューのスクリーンショット
  for (const view of VIEWS) {
    console.log(`撮影中: ${view.name}`);
    await page.goto(view.url, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(r => setTimeout(r, 2000));
    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, `${view.name}.png`),
      fullPage: true,
    });
    console.log(`  → ${view.name}.png`);
  }

  // レコード詳細: 最初のレコードを開く
  console.log('撮影中: 09_レコード詳細');
  await page.goto(`${BASE_URL}/k/${APP_ID}/?view=5118336`, { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 2000));
  const firstLink = await page.$('table.recordlist-table tbody tr td a');
  if (firstLink) {
    await firstLink.click();
    await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(r => setTimeout(r, 2000));
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '09_レコード詳細.png'), fullPage: true });
    console.log('  → 09_レコード詳細.png');
  } else {
    console.log('  → レコードが見つかりませんでした');
  }

  await page.close();
  console.log('完了');
  process.exit(0);
})();
