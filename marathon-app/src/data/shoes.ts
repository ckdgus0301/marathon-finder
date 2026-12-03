// 러닝화 정리 (각 브랜드 공개 자료 기준, 2026년 12월).
// 무게는 남성 270mm(US 9) 기준 대략값, 드롭은 뒤꿈치-앞꿈치 높이 차이. 확인 못 한 값은 비워 둔다.
export type ShoeCat = 'race' | 'tempo' | 'daily' | 'stability' | 'trail';

export interface Shoe {
  brand: string;
  name: string;
  cat: ShoeCat;
  plate: '카본' | '나일론' | '유리섬유' | 'PEBA' | '없음';
  foam: string;
  drop?: number;
  weight?: number;
  price: 1 | 2 | 3; // 1 보급형 · 2 중가 · 3 고가
  forWhat: string;
  note: string;
}

export const SHOE_CATS: [ShoeCat, string, string][] = [
  ['race', '대회용 카본화', '기록 단축을 위한 카본 플레이트 레이싱화'],
  ['tempo', '훈련용 플레이트화', '템포런·인터벌에 쓰는 반발력 좋은 훈련화'],
  ['daily', '데일리 쿠션화', '조깅·장거리용 편안한 쿠션화'],
  ['stability', '안정화', '발이 안쪽으로 무너지는(과회내) 러너용'],
  ['trail', '트레일화', '산길·비포장용 접지력 강화'],
];

export const PRICE_LABEL = { 1: '보급형', 2: '중가', 3: '고가' } as const;

export const BRAND_COLOR: Record<string, string> = {
  나이키: '#111111',
  아디다스: '#1F1F1F',
  아식스: '#001E62',
  호카: '#3756D8',
  써코니: '#C8102E',
  뉴발란스: '#CF0A2C',
  푸마: '#0B0B0B',
  브룩스: '#1B3C8C',
  미즈노: '#00205B',
  온: '#3A3A3A',
  살로몬: '#1E1E1E',
};

export const SHOES: Shoe[] = [
  // ---- 대회용 카본화 ----
  { brand: '나이키', name: '알파플라이 3', cat: 'race', plate: '카본', foam: 'ZoomX + Air Zoom 유닛', drop: 8, weight: 218, price: 3, forWhat: '풀코스 기록 단축', note: '앞쪽 에어 유닛의 강한 반발감. 풀코스 후반까지 다리를 아껴 주는 대표 레이싱화.' },
  { brand: '나이키', name: '베이퍼플라이 3', cat: 'race', plate: '카본', foam: 'ZoomX', drop: 8, weight: 184, price: 3, forWhat: '10km~풀코스', note: '가볍고 경쾌한 카본화의 기준. 알파플라이보다 날렵하고 안정적.' },
  { brand: '아디다스', name: '아디제로 아디오스 프로 4', cat: 'race', plate: '카본', foam: 'Lightstrike Pro', drop: 6.5, price: 3, forWhat: '하프~풀코스', note: '카본 막대(에너지로드)가 구르듯 밀어 주는 느낌. 엘리트 선수 착용이 많다.' },
  { brand: '아식스', name: '메타스피드 스카이 도쿄', cat: 'race', plate: '카본', foam: 'FF Turbo²', price: 3, forWhat: '보폭이 큰 주법', note: '보폭을 늘려 달리는 러너에 맞춘 버전. 가볍고 반발력이 높다.' },
  { brand: '아식스', name: '메타스피드 엣지 도쿄', cat: 'race', plate: '카본', foam: 'FF Turbo²', price: 3, forWhat: '발 회전이 빠른 주법', note: '케이던스(발 구름)로 속도를 내는 러너용. 스카이와 짝을 이루는 모델.' },
  { brand: '써코니', name: '엔돌핀 프로 4', cat: 'race', plate: '카본', foam: 'PWRRUN HG + PWRRUN PB', drop: 8, price: 3, forWhat: '하프~풀코스', note: '안정감이 좋은 편이라 카본화 입문용으로도 많이 고른다.' },
  { brand: '뉴발란스', name: '퓨어셀 SC 엘리트 v4', cat: 'race', plate: '카본', foam: 'FuelCell', drop: 4, price: 3, forWhat: '풀코스', note: '부드럽고 쿠션이 두툼한 레이싱화. 낮은 드롭.' },
  { brand: '푸마', name: '패스트-R 니트로 엘리트 3', cat: 'race', plate: '카본', foam: 'Nitro Elite', price: 3, forWhat: '기록 단축(상급자)', note: '매우 가볍고 공격적인 형태. 앞쪽으로 굴러가는 느낌이 강하다.' },
  { brand: '푸마', name: '디비에이트 니트로 엘리트 3', cat: 'race', plate: '카본', foam: 'Nitro Elite', price: 3, forWhat: '하프~풀코스', note: '패스트-R보다 무난하고 안정적인 카본 레이싱화.' },
  { brand: '호카', name: '로켓 X 2', cat: 'race', plate: '카본', foam: 'PEBA 폼', drop: 5, price: 3, forWhat: '10km~풀코스', note: '호카 특유의 굴림(로커) 형태에 가벼운 무게.' },
  { brand: '온', name: '클라우드붐 스트라이크', cat: 'race', plate: '카본', foam: 'Helion HF', price: 3, forWhat: '풀코스', note: '온(On)의 마라톤용 레이싱화. 단단하고 탄탄한 반발감.' },

  // ---- 훈련용 플레이트화 ----
  { brand: '써코니', name: '엔돌핀 스피드 5', cat: 'tempo', plate: '나일론', foam: 'PWRRUN PB', drop: 8, price: 2, forWhat: '템포런·장거리', note: '훈련용 플레이트화의 대표. 레이스용으로 써도 될 만큼 빠르다.' },
  { brand: '아디다스', name: '아디제로 보스턴 13', cat: 'tempo', plate: '유리섬유', foam: 'Lightstrike Pro + Lightstrike 2.0', drop: 6, price: 2, forWhat: '템포·장거리 훈련', note: '단단하고 내구성이 좋아 많이 뛰는 러너에게 인기.' },
  { brand: '아식스', name: '매직 스피드 4', cat: 'tempo', plate: '카본', foam: 'FF Turbo+', drop: 8, price: 2, forWhat: '인터벌·템포·대회', note: '합리적인 가격의 카본화. 훈련과 대회 겸용.' },
  { brand: '나이키', name: '줌플라이 6', cat: 'tempo', plate: '카본', foam: 'ZoomX + SR-02', drop: 8, price: 2, forWhat: '템포·장거리', note: '베이퍼플라이의 훈련용 형제. 무겁지만 튼튼하다.' },
  { brand: '푸마', name: '디비에이트 니트로 3', cat: 'tempo', plate: '카본', foam: 'Nitro', price: 2, forWhat: '템포·대회 겸용', note: '카본 플레이트를 넣은 훈련화. 가격 대비 성능이 좋다.' },
  { brand: '호카', name: '마하 X 2', cat: 'tempo', plate: 'PEBA', foam: 'PEBA + EVA', drop: 5, price: 2, forWhat: '템포·장거리', note: '쿠션과 반발을 함께 챙긴 플레이트 훈련화.' },
  { brand: '아식스', name: '슈퍼블라스트 2', cat: 'tempo', plate: '없음', foam: 'FF Turbo+ + FF Blast+', drop: 8, price: 3, forWhat: '장거리·템포', note: '플레이트 없이도 높은 반발. 두툼하지만 가볍다.' },
  { brand: '아디다스', name: '아디제로 에보 SL', cat: 'tempo', plate: '없음', foam: 'Lightstrike Pro', drop: 6, weight: 224, price: 2, forWhat: '템포·데일리', note: '레이싱화 폼을 쓴 플레이트 없는 훈련화. 가볍고 경쾌하다.' },

  // ---- 데일리 쿠션화 ----
  { brand: '나이키', name: '페가수스 41', cat: 'daily', plate: '없음', foam: 'ReactX + Air Zoom', drop: 10, price: 1, forWhat: '매일 조깅', note: '가장 무난한 입문용 러닝화. 처음 한 켤레로 추천.' },
  { brand: '나이키', name: '보메로 18', cat: 'daily', plate: '없음', foam: 'ZoomX + ReactX', drop: 10, price: 2, forWhat: '회복주·장거리', note: '푹신한 쿠션의 장거리용. 회복주에 좋다.' },
  { brand: '아식스', name: '노바블라스트 5', cat: 'daily', plate: '없음', foam: 'FF Blast Max', drop: 8, price: 1, forWhat: '조깅·가벼운 템포', note: '통통 튀는 쿠션. 가격 대비 만족도가 높은 데일리화.' },
  { brand: '아식스', name: '젤-님버스 27', cat: 'daily', plate: '없음', foam: 'FF Blast+ + PureGEL', drop: 8, price: 2, forWhat: '장거리·회복주', note: '아식스의 최고급 쿠션화. 편안함 위주.' },
  { brand: '호카', name: '클리프톤 10', cat: 'daily', plate: '없음', foam: 'CMEVA', drop: 8, price: 2, forWhat: '매일 조깅', note: '가볍고 두툼한 쿠션의 스테디셀러.' },
  { brand: '호카', name: '본디 9', cat: 'daily', plate: '없음', foam: 'CMEVA', drop: 5, price: 2, forWhat: '회복주·장시간', note: '호카에서 쿠션이 가장 두꺼운 모델 중 하나.' },
  { brand: '호카', name: '마하 6', cat: 'daily', plate: '없음', foam: 'Supercritical EVA', drop: 5, price: 2, forWhat: '조깅·가벼운 스피드', note: '가볍고 경쾌한 데일리화.' },
  { brand: '뉴발란스', name: '프레시폼 X 1080 v14', cat: 'daily', plate: '없음', foam: 'Fresh Foam X', drop: 6, price: 2, forWhat: '장거리', note: '부드럽고 편안한 뉴발란스 대표 쿠션화.' },
  { brand: '브룩스', name: '고스트 17', cat: 'daily', plate: '없음', foam: 'DNA Loft v3', drop: 12, price: 1, forWhat: '매일 조깅', note: '무난하고 오래 신는 입문용 데일리화.' },
  { brand: '브룩스', name: '글리세린 22', cat: 'daily', plate: '없음', foam: 'DNA Tuned', drop: 10, price: 2, forWhat: '장거리·회복주', note: '브룩스 최고급 쿠션화.' },
  { brand: '써코니', name: '트라이엄프 22', cat: 'daily', plate: '없음', foam: 'PWRRUN PB', drop: 10, price: 2, forWhat: '장거리', note: '반발력 있는 폼을 쓴 고쿠션 데일리화.' },
  { brand: '써코니', name: '라이드 18', cat: 'daily', plate: '없음', foam: 'PWRRUN+', drop: 8, price: 1, forWhat: '매일 조깅', note: '균형 잡힌 쿠션의 입문용.' },
  { brand: '푸마', name: '벨로시티 니트로 3', cat: 'daily', plate: '없음', foam: 'Nitro', drop: 10, price: 1, forWhat: '매일 조깅', note: '가격 부담이 적은 데일리화. 접지력이 좋다.' },
  { brand: '미즈노', name: '웨이브 라이더 28', cat: 'daily', plate: '없음', foam: 'Mizuno Enerzy', price: 1, forWhat: '매일 조깅', note: '미즈노의 대표 데일리화. 안정감 있는 착화감.' },
  { brand: '온', name: '클라우드몬스터 2', cat: 'daily', plate: '없음', foam: 'Helion', price: 2, forWhat: '조깅·장거리', note: '두툼한 쿠션과 온 특유의 탄탄한 느낌.' },

  // ---- 안정화 ----
  { brand: '아식스', name: '젤-카야노 32', cat: 'stability', plate: '없음', foam: 'FF Blast+ + PureGEL', price: 2, forWhat: '과회내 러너 장거리', note: '안정화의 대명사. 발목이 안쪽으로 무너지는 러너에게.' },
  { brand: '브룩스', name: '아드레날린 GTS 24', cat: 'stability', plate: '없음', foam: 'DNA Loft v3', drop: 12, price: 1, forWhat: '과회내 러너 조깅', note: '가이드레일로 무릎·발목 흔들림을 잡아 준다.' },
  { brand: '호카', name: '아라히 7', cat: 'stability', plate: '없음', foam: 'CMEVA', drop: 5, price: 2, forWhat: '가벼운 안정화', note: 'J-프레임 구조로 딱딱하지 않게 안정감을 준다.' },
  { brand: '써코니', name: '가이드 18', cat: 'stability', plate: '없음', foam: 'PWRRUN', price: 1, forWhat: '과회내 러너 조깅', note: '부드러운 안정화. 입문 러너에게 무난.' },

  // ---- 트레일화 ----
  { brand: '호카', name: '스피드고트 6', cat: 'trail', plate: '없음', foam: 'Supercritical EVA', price: 2, forWhat: '산악·트레일 대회', note: '비브람 밑창의 대표 트레일화. 쿠션과 접지력이 좋다.' },
  { brand: '살로몬', name: '스피드크로스 6', cat: 'trail', plate: '없음', foam: 'EnergyCell', drop: 10, price: 2, forWhat: '진흙·험한 산길', note: '깊은 돌기로 진흙길에서 강한 접지력.' },
  { brand: '나이키', name: '페가수스 트레일 5', cat: 'trail', plate: '없음', foam: 'ReactX', price: 1, forWhat: '도로+가벼운 산길', note: '도로와 공원 흙길을 함께 달리는 러너에게.' },
];
