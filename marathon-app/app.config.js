// 앱 설정은 app.json에 있다. 여기서는 웹앱 내보내기 때에만 하위 경로를 붙인다.
// 웹앱은 GitHub Pages의 /marathon-finder-data/app 아래에 올라가는데,
// 이 설정을 app.json에 넣으면 휴대폰 앱 빌드의 화면 주소에도 섞여 들어가서 분리해 둔다.
// 사용: npm run export:web
module.exports = ({ config }) =>
  process.env.WEB_BASE_URL
    ? { ...config, experiments: { ...config.experiments, baseUrl: process.env.WEB_BASE_URL } }
    : config;
