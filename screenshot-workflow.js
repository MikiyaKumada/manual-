require('dotenv').config();
const puppeteer = require('puppeteer-core');

const BASE_URL = process.env.KINTONE_BASE_URL;
const APP_ID = process.env.KINTONE_APP_ID || 8;
const LOGIN_ID = process.env.KINTONE_LOGIN_ID;
const AUTH = Buffer.from(`${LOGIN_ID}:${process.env.KINTONE_PASSWORD}`).toString('base64');

async function shot(page, filename) {
  await new Promise(r => setTimeout(r, 3000));
  await page.screenshot({ path: `screenshots/${filename}`, fullPage: false });
  console.log('撮影:', filename);
}

// APIでレコードの現在のrevisionを取得
async function getRevision(page, recordId) {
  const res = await page.evaluate(async (auth, appId, id) => {
    const r = await fetch(`/k/v1/record.json?app=${appId}&id=${id}`, {
      headers: { 'X-Cybozu-Authorization': auth },
    });
    return r.json();
  }, AUTH, APP_ID, recordId);
  return res.record?.$revision?.value;
}

// APIでワークフローアクションを実行（assigneeあり・なし両方試みる）
async function changeStatus(page, recordId, action) {
  const revision = await getRevision(page, recordId);
  console.log(`ステータス変更: "${action}" (revision: ${revision})`);

  // まずassigneeなしで試みる
  let res = await page.evaluate(async (auth, appId, id, act, rev) => {
    const r = await fetch('/k/v1/record/status.json', {
      method: 'PUT',
      headers: { 'X-Cybozu-Authorization': auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ app: appId, id, action: act, revision: rev }),
    });
    return r.json();
  }, AUTH, APP_ID, recordId, action, revision);

  if (res.code) {
    // assigneeありで再試行
    res = await page.evaluate(async (auth, appId, id, act, rev) => {
      const r = await fetch('/k/v1/record/status.json', {
        method: 'PUT',
        headers: { 'X-Cybozu-Authorization': auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ app: appId, id, action: act, assignee: LOGIN_ID, revision: rev }),
      });
      return r.json();
    }, AUTH, APP_ID, recordId, action, revision);
  }

  if (res.code) {
    console.log('エラー:', res.message);
    return false;
  }
  console.log('成功 → revision:', res.revision);
  return true;
}

// 一覧から最初のレコードをクリックして詳細へ遷移
async function openRecord(page) {
  await page.goto(`${BASE_URL}/k/${APP_ID}/`, { waitUntil: 'networkidle2', timeout: 60000 });
  await new Promise(r => setTimeout(r, 2000));
  const link = await page.$('table tbody tr td a');
  if (link) await link.click();
  await new Promise(r => setTimeout(r, 3500));
}

(async () => {
  const browser = await puppeteer.connect({
    browserURL: 'http://localhost:9222',
    defaultViewport: { width: 1440, height: 900 },
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  // ── テストレコード作成 ──────────────────────────────────
  console.log('テストレコード作成...');
  await page.goto(`${BASE_URL}/k/${APP_ID}/`, { waitUntil: 'networkidle2', timeout: 60000 });
  await new Promise(r => setTimeout(r, 1500));
  const createRes = await page.evaluate(async (auth, appId) => {
    const res = await fetch('/k/v1/record.json', {
      method: 'POST',
      headers: { 'X-Cybozu-Authorization': auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app: appId,
        record: {
          物件名:       { value: '【テスト用】マニュアル作成用' },
          品名:         { value: 'テスト品名' },
          category:     { value: 'TJスポット保守' },
          sales_date:   { value: '2026-04-02' },
          請求日:       { value: '2026-04-02' },
          案件担当者名: { value: [{ code: LOGIN_ID }] },
          業務担当者名: { value: [{ code: LOGIN_ID }] },
        },
      }),
    });
    return res.json();
  }, AUTH, APP_ID);
  const recordId = createRes.id;
  console.log('作成完了 ID:', recordId);

  // ── STEP 0: 一覧でステータス列を確認 ────────────────────
  await page.goto(`${BASE_URL}/k/${APP_ID}/`, { waitUntil: 'networkidle2', timeout: 60000 });
  await new Promise(r => setTimeout(r, 2500));
  await shot(page, 'WF_step0_一覧_ステータス列.png');

  // ── STEP 1: 詳細画面（案件作成）────────────────────────
  await openRecord(page);
  await shot(page, 'WF_step1_案件作成.png');

  // ── STEP 2: 案件確定 ──────────────────────────────────
  await changeStatus(page, recordId, '完了する');
  await openRecord(page);
  await shot(page, 'WF_step2_案件確定.png');

  // ── STEP 3: 工事完了 ──────────────────────────────────
  await changeStatus(page, recordId, '工事完了');
  await openRecord(page);
  await shot(page, 'WF_step3_工事完了.png');

  // ── STEP 4: 請求書作成完了 ────────────────────────────
  await changeStatus(page, recordId, '請求書作成');
  await openRecord(page);
  await shot(page, 'WF_step4_請求書作成完了.png');

  // ── STEP 5: 入金完了 ──────────────────────────────────
  await changeStatus(page, recordId, '売上確定する');
  await openRecord(page);
  await shot(page, 'WF_step5_入金完了.png');

  // ── テストレコード削除 ──────────────────────────────────
  console.log('テストレコード削除...');
  const delRes = await page.evaluate(async (auth, appId, id) => {
    const res = await fetch('/k/v1/records.json', {
      method: 'DELETE',
      headers: { 'X-Cybozu-Authorization': auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ app: appId, ids: [id] }),
    });
    return res.json();
  }, AUTH, APP_ID, recordId);
  console.log('削除:', JSON.stringify(delRes));

  await page.close();
  console.log('全完了');
  process.exit(0);
})();
