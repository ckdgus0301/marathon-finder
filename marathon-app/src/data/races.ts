// 대회 데이터 타입과 예시 데이터.
// 주의: 아래 목록은 화면 개발용 "예시 데이터"이며 실제 대회 일정이 아님.
// 실제 데이터 수집 방식이 정해지면 이 파일을 API/크롤링 결과로 교체한다.

export type Course = '5K' | '10K' | '하프' | '풀';

export const REGIONS = [
  '전체',
  '서울',
  '경기',
  '인천',
  '강원',
  '충청',
  '전라',
  '경상',
  '부산',
  '제주',
] as const;

export type Region = Exclude<(typeof REGIONS)[number], '전체'>;

export const COURSES: Course[] = ['5K', '10K', '하프', '풀'];

export interface Race {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  region: Region;
  location: string;
  courses: Course[];
  registrationEnd: string; // YYYY-MM-DD
  fee: string;
  homepage?: string;
}

export const SAMPLE_RACES: Race[] = [
  {
    id: 'sample-1',
    name: '[예시] 한강 봄맞이 마라톤',
    date: '2027-03-21',
    region: '서울',
    location: '서울 여의도 한강공원',
    courses: ['5K', '10K', '하프'],
    registrationEnd: '2027-03-01',
    fee: '3만~5만원',
  },
  {
    id: 'sample-2',
    name: '[예시] 수원 화성 달리기 대회',
    date: '2027-04-11',
    region: '경기',
    location: '경기 수원 종합운동장',
    courses: ['10K', '하프', '풀'],
    registrationEnd: '2027-03-20',
    fee: '4만~6만원',
  },
  {
    id: 'sample-3',
    name: '[예시] 춘천 호반 마라톤',
    date: '2027-05-02',
    region: '강원',
    location: '강원 춘천 공지천',
    courses: ['5K', '10K'],
    registrationEnd: '2027-04-15',
    fee: '2만~4만원',
  },
  {
    id: 'sample-4',
    name: '[예시] 부산 해변 하프마라톤',
    date: '2027-04-25',
    region: '부산',
    location: '부산 광안리 해수욕장',
    courses: ['10K', '하프'],
    registrationEnd: '2027-04-01',
    fee: '4만원',
  },
  {
    id: 'sample-5',
    name: '[예시] 제주 올레 런',
    date: '2027-05-16',
    region: '제주',
    location: '제주 서귀포',
    courses: ['5K', '10K', '하프', '풀'],
    registrationEnd: '2027-04-30',
    fee: '3만~7만원',
  },
  {
    id: 'sample-6',
    name: '[예시] 대전 엑스포 마라톤',
    date: '2027-03-28',
    region: '충청',
    location: '대전 엑스포과학공원',
    courses: ['5K', '10K', '풀'],
    registrationEnd: '2027-03-10',
    fee: '3만~6만원',
  },
];
