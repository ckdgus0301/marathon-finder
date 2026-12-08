// 웹앱(아이폰 홈 화면 앱) 만들기: npm run export:web
// 1) GitHub Pages 주소(/marathon-finder-data/app)에 맞춰 dist/ 에 내보낸다.
// 2) 옆 폴더에 데이터 저장소(../marathon-data)가 있으면 app/ 폴더를 새로 바꿔 넣는다.
//    - 404.html: 깊은 주소(예: /app/race/123)를 새로고침해도 앱이 뜨게 index.html을 저장소 맨 위에 복사
//    - .nojekyll: _expo 폴더가 GitHub Pages에서 빠지지 않게
//    올린 뒤에는 데이터 저장소에서 커밋·푸시하면 된다.
import { execSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = '/marathon-finder-data/app';
// 배포마다 다른 번호: 켜져 있던 웹앱이 version.json과 비교해 새 배포면 새로 불러온다
const BUILD = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
const VERSION = JSON.parse(readFileSync('app.json', 'utf8')).expo.version;

execSync('npx expo export -p web --clear', {
  stdio: 'inherit',
  env: { ...process.env, WEB_BASE_URL: BASE, EXPO_PUBLIC_WEB_BUILD: BUILD },
});

writeFileSync(join('dist', 'version.json'), JSON.stringify({ version: VERSION, build: BUILD }));

const repo = join('..', 'marathon-data');
if (existsSync(join(repo, 'races.json'))) {
  const app = join(repo, 'app');
  rmSync(app, { recursive: true, force: true });
  cpSync('dist', app, { recursive: true });
  // 앱 밖의 없는 주소(저장소 첫 화면 등)는 앱 첫 화면으로 보낸다
  const html = readFileSync(join('dist', 'index.html'), 'utf8').replace(
    '<head>',
    `<head>\n    <script>if (location.pathname.indexOf('${BASE}/') !== 0) location.replace('${BASE}/');</script>`,
  );
  if (!html.includes('location.replace')) throw new Error('404.html을 만들지 못했어요');
  writeFileSync(join(repo, '404.html'), html);
  writeFileSync(join(repo, '.nojekyll'), '');
  console.log(`\n웹앱을 ${app} 에 넣었어요. 데이터 저장소에서 커밋·푸시하면 올라가요.`);
} else {
  console.log('\n웹앱을 dist/ 에 만들었어요.');
}
