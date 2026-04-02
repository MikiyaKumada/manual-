const puppeteer = require('puppeteer-core');
const path = require('path');

(async () => {
  const browser = await puppeteer.connect({
    browserURL: 'http://localhost:9222',
    defaultViewport: { width: 1440, height: 1080 },
  });
  const page = await browser.newPage();

  const htmlPath = path.resolve(__dirname, 'kintone案件管理アプリ_マニュアル.html');
  const fileUrl = 'file:///' + htmlPath.split('\\').join('/');
  console.log('Loading:', fileUrl);

  await page.goto(fileUrl, { waitUntil: 'networkidle0', timeout: 30000 });
  await new Promise(r => setTimeout(r, 3000));

  const pdfPath = path.resolve(__dirname, 'kintone案件管理アプリ_マニュアル_v5.pdf');
  await page.pdf({
    path: pdfPath,
    format: 'A4',
    printBackground: true,
    margin: { top: '20mm', bottom: '20mm', left: '15mm', right: '15mm' },
  });

  console.log('PDF生成完了:', pdfPath);
  await page.close();
  process.exit(0);
})();
