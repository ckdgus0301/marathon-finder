// 지도 화면(WebView)에 띄우는 Leaflet 지도. 대회 점을 묶음(클러스터)으로 보여 준다.
// 앱 → 지도: window.setRaces(list), window.focusRegion(name), window.resetView()
// 지도 → 앱: postMessage({ type: 'race', id })

export const REGION_CENTER: Record<string, [number, number]> = {
  서울: [37.5665, 126.978],
  경기: [37.4138, 127.5183],
  인천: [37.4563, 126.7052],
  강원: [37.8228, 128.1555],
  충북: [36.8, 127.7],
  충남: [36.5184, 126.8],
  대전: [36.3504, 127.3845],
  세종: [36.48, 127.289],
  전북: [35.7175, 127.153],
  전남: [34.8679, 126.991],
  광주: [35.1595, 126.8526],
  경북: [36.4919, 128.8889],
  경남: [35.4606, 128.2132],
  대구: [35.8714, 128.6014],
  울산: [35.5384, 129.3114],
  부산: [35.1796, 129.0756],
  제주: [33.4996, 126.5312],
};

// OpenStreetMap 타일 정책: 일반·위장 User-Agent 금지 → 앱 이름과 연락처를 밝힌다
export const MAP_USER_AGENT =
  '42195-marathon-app/1.2 (non-commercial; +https://github.com/ckdgus0301/marathon-finder-data)';

export const MAP_HTML = `<!doctype html>
<html><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H" crossorigin="anonymous" />
<link rel="stylesheet" href="https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css" integrity="sha384-pmjIAcz2bAn0xukfxADbZIb3t8oRT9Sv0rvO+BR5Csr6Dhqq+nZs59P0pPKQJkEV" crossorigin="anonymous" />
<style>
  html, body, #map { margin: 0; height: 100%; background: #EEF1F4; }
  .leaflet-tile-pane { filter: saturate(0.55) brightness(1.04) contrast(0.95); }
  .leaflet-control-attribution { font-size: 11px; background: rgba(255,255,255,.85) !important; }
  .cl { display: flex; align-items: center; justify-content: center; border-radius: 50%;
        background: #2F7BF5; color: #fff; font: 800 15px -apple-system, Roboto, sans-serif;
        border: 3px solid #fff; box-shadow: 0 4px 12px rgba(23, 58, 120, .28); }
  .cl.m { background: #1F63D6; font-size: 16px; }
  .cl.l { background: #1A4FB0; font-size: 17px; }
  .pin { width: 18px; height: 18px; border-radius: 50%; background: #2F7BF5; border: 3px solid #fff;
         box-shadow: 0 3px 8px rgba(23, 58, 120, .35); box-sizing: border-box; }
  .pin.on { background: #FF5A4E; transform: scale(1.35); }
  .pin.soft { background: #8DB6FA; }
</style>
</head><body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH" crossorigin="anonymous"></script>
<script src="https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js" integrity="sha384-eXVCORTRlv4FUUgS/xmOyr66XBVraen8ATNLMESp92FKXLAMiKkerixTiBvXriZr" crossorigin="anonymous"></script>
<script>
  const KOREA = [[33.0, 125.0], [38.7, 130.0]];
  const map = L.map('map', { zoomControl: false, attributionControl: true }).fitBounds(KOREA);
  // OpenStreetMap 기본 지도 (키 불필요). 색을 살짝 빼서 점이 잘 보이게 한다.
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  const send = (m) => window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(m));
  let group = null, markers = {}, active = null;

  const clusterIcon = (c) => {
    const n = c.getChildCount();
    const size = n < 5 ? 40 : n < 20 ? 48 : 56;
    const cls = n < 5 ? '' : n < 20 ? 'm' : 'l';
    return L.divIcon({ html: '<div class="cl ' + cls + '" style="width:' + size + 'px;height:' + size + 'px">' + n + '</div>',
      className: '', iconSize: [size, size] });
  };
  const pinIcon = (cls) => L.divIcon({ html: '<div class="pin ' + cls + '"></div>', className: '', iconSize: [18, 18] });

  window.setRaces = (list) => {
    if (group) map.removeLayer(group);
    markers = {}; active = null;
    group = L.markerClusterGroup({ iconCreateFunction: clusterIcon, showCoverageOnHover: false,
      maxClusterRadius: 50, spiderfyDistanceMultiplier: 1.6 });
    list.forEach((r) => {
      const m = L.marker([r.lat, r.lng], { icon: pinIcon(r.exact ? '' : 'soft') });
      m.on('click', () => {
        if (active) active.setIcon(pinIcon(active.options.exact ? '' : 'soft'));
        m.setIcon(pinIcon('on')); active = m;
        send({ type: 'race', id: r.id });
      });
      m.options.exact = r.exact;
      markers[r.id] = m;
      group.addLayer(m);
    });
    map.addLayer(group);
  };
  window.focusRegion = (lat, lng, zoom) => map.flyTo([lat, lng], zoom, { duration: 0.6 });
  window.resetView = () => map.flyToBounds(KOREA, { duration: 0.6 });
  window.clearActive = () => { if (active) { active.setIcon(pinIcon(active.options.exact ? '' : 'soft')); active = null; } };
  map.on('click', () => { window.clearActive(); send({ type: 'blank' }); });
  send({ type: 'ready' });
</script>
</body></html>`;
