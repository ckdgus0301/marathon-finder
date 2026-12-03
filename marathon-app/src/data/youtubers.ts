// 새 영상 알림을 받는 러닝 유튜버 (사용자가 고른 채널)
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
    id: 'UCtDBpcdvB2TZ-zymCKAbz2A',
    name: '262wave',
    handle: '@262wave',
    tag: '러닝 리뷰부터 퍼포먼스 이야기까지',
    avatar: av('PAW59fXxj7m4QzY3sgLsIbSjqPpqEj4d80DsYh6RphLsx8IqUOjmJanhKw54sRctQVok7aP_7g'),
  },
  {
    id: 'UCJj0vLOkrs9IOkEjC-MBZrw',
    name: 'Sub3 TV',
    handle: '@KimKiWon',
    tag: '김기원의 마라톤 대회 브이로그',
    avatar: av('uYDghOZMunYv3zBUc5iE08i_G_IqtLe137EOV4Tvccn3UyjXKoWJBfcbo067sdNKJcOsF1o8'),
  },
  {
    id: 'UC9nsYqPt7Yrs1xmTYqzgsxw',
    name: '러너임바',
    handle: '@Runner_imba',
    tag: '1년 1만km 러너의 달리기 정보',
    avatar: av('1dCPNSGJizkeBjstL9E4J4E_ZjusyfrnYdezlgmouRCzKXePOJkSR9bTG7MrNoTNlm0arFG_oHU'),
  },
  {
    id: 'UCxgJX3W0WJy3UjL9Vplj6YA',
    name: '아빠달려',
    handle: '@rundaddy',
    tag: '서브3 아빠 러너의 훈련과 대회',
    avatar: av('xRR7sio2l7zVqqWyj5TeJH3TI66to-LKIjaI3ADMxesMzsp3kmFWifLoo1KHLxH0IM01VZW6hA'),
  },
  {
    id: 'UCOcUbvoHnmJh-u0GudSmjKA',
    name: '러닝크루학박사',
    handle: '@러닝크루학박사',
    tag: '선수 출신의 훈련 정보',
    avatar: av('b9aNZSD098dn7pXgTUjtyGSFJpPpRwZx9N4zpPoEcrReaF33kHvCV2opb9WFcY1KO2B3DMr4pw'),
  },
];
