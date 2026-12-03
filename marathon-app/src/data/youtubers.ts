// 한국 러닝·마라톤 유튜버 (2026년 12월 조사, 구독자 많은 순)
// 새 영상은 유튜브 공개 피드(RSS)로 받아온다 — API 키 불필요.
export interface Youtuber {
  id: string; // 채널 ID
  name: string;
  handle: string;
  tag: string; // 한 줄 소개
  avatar: string;
}

const av = (path: string) => `https://yt3.googleusercontent.com/${path}=s176-c-k-c0x00ffffff-no-rj`;

export const YOUTUBERS: Youtuber[] = [
  {
    id: 'UCNIam-lUt69PyGWFDRYUuzA',
    name: '한스 HANS',
    handle: '@hans_daily',
    tag: '먹고 달리고 도전하는 풀코스 도전기',
    avatar: av('gpzXQNOiGLjE2239HJSIKCLLb2zij2n_DeehC53HBeEp_-yDBRMmtlFmbChsSHqElVC_fNB0KtQ'),
  },
  {
    id: 'UCvzGYMVP5h9CTV8LdtEQUww',
    name: '션과 함께',
    handle: '@Togetherwithsean',
    tag: '기부 러너 션의 달리기 이야기',
    avatar: av('C396O9j8n3b7l5qNyaYP8S3ZrVX622efUOjELjGGglGx7wER81Op2qCgI91peeYZPqDRzfoqqrc'),
  },
  {
    id: 'UCx_2bXULZciQY76UoDhIntA',
    name: '마라닉TV',
    handle: '@maranic_tv',
    tag: '마라톤을 피크닉처럼, 초보 훈련',
    avatar: av('4qBi9Hzx4aaCU6R4oGVtR2stYjV2ADGqiGCweK4t8Z2shyF3Kp0KSLleHJQ0rqrAMqVulT4WpQ'),
  },
  {
    id: 'UCGDGw1dMotpPPWXC6ee_cZA',
    name: '런업TV',
    handle: '@runup_tv',
    tag: '러닝화·러닝기어 리뷰',
    avatar: av('5q3x0kpPPM5s3OcHv40yD-k2F2dVBSsaPg8P9_8Yg3lClGgGURmOyiH6RffIkWUm3YKFyu2j'),
  },
  {
    id: 'UCQqEWSmdf0970sOmG4GIHbw',
    name: '지니코치',
    handle: '@zinirun',
    tag: '러닝 코치의 훈련법과 대회 브이로그',
    avatar: av('ua65ihOI9Ker9YS6Zpo2M6osgy5sRL4-YkoE7U8lSkNQfaJRrPnGYBCUyGjC5VjYI1ngf1L_'),
  },
  {
    id: 'UCTuI8ebyr6-MxFHD0VUNN3A',
    name: '영조형',
    handle: '@황영조형',
    tag: '황영조 감독의 마라톤 강의',
    avatar: av('D7oAd4r-utyhX_nvTIbTMf23qiGrUx478lhvyyRmqi0qy6sW7zjb3bf7sPEBh2_S_dxHlGLb'),
  },
  {
    id: 'UCLMgTOIsSuQhkRg_W52zMjQ',
    name: '정석근헬스라이프TV',
    handle: '@TV-bt4wr',
    tag: '기록 단축 훈련과 경기력 향상',
    avatar: av('ytc/AIdro_mqqtbP71WMbhQg174qqGE3G-gzsvGOmgv5bvmMiGJ9SQ'),
  },
  {
    id: 'UCBFRJiukit6bK9v6ELt8xTQ',
    name: '러닝해영',
    handle: '@RunningHY',
    tag: '러닝 운동법과 대회 도전기',
    avatar: av('8dufpIomvMgWU35E0joRkzn_f_7kB1IkD1b8absR_kCBLBAqwhj_dITEuDuONUBbz_3oSzZllzs'),
  },
  {
    id: 'UCmafuqR6Iya-c0CPMOgApYA',
    name: '민티런',
    handle: '@mintyrun',
    tag: '런데이 개발자의 달리기 이야기',
    avatar: av('DMWJWymz76NpA2clC8FvXWUkTMy-ic_MZadKwEb3MD0Ru1d6j7WCb7SYytJfbKkFJE3xI8b7HII'),
  },
  {
    id: 'UCOcUbvoHnmJh-u0GudSmjKA',
    name: '러닝크루학박사',
    handle: '@러닝크루학박사',
    tag: '선수 출신의 훈련 정보',
    avatar: av('b9aNZSD098dn7pXgTUjtyGSFJpPpRwZx9N4zpPoEcrReaF33kHvCV2opb9WFcY1KO2B3DMr4pw'),
  },
  {
    id: 'UCKCgmQz0_zbxAuE2FlemjEg',
    name: '초인 CHOIN',
    handle: '@choin_official',
    tag: '대회 현장의 러너 이야기',
    avatar: av('oIZlixlUcUBa-uB7RjZKoWcXZUstYt3fOIOuUPT30hAu7n8jwBxyRPSPvA_MhVdcWtlJ-tcE2g'),
  },
  {
    id: 'UCjJfWFyU8icxmqBvtLg4P_w',
    name: 'Race Log 레이스로그',
    handle: '@Race_Log',
    tag: '마라톤 해설위원의 경기 분석',
    avatar: av('GuQNg8CvRGVv9jBuOZd2WOjZwwPE03MKG_Y7FMwE8AHT3XEbZduz5q5fXFRNqHbfBnOURYHdqJU'),
  },
  {
    id: 'UCB0wCt1trwGGLiSAXJGXTiA',
    name: '달리는 최진수',
    handle: '@달리는최진수',
    tag: '50대 서브3 마스터즈 러너',
    avatar: av('bUTA_aHXz-pbNXdS12mBMftmBEUQY4P10nEMHM1CF-tw5Z3_0mdLzO1QhXIFVkSS7_jnLqR1'),
  },
];
