/**
 * 공공데이터포털 (data.go.kr) API 설정
 * 
 * 서비스명: 교육부_전국 초중고등학교 급식정보
 * 활용신청 주소: https://www.data.go.kr/data/15031826/openapi.do
 */

export const PUBLIC_DATA_SERVICE_KEY = "97df6a0c3b20d9614187b5ad2225df5551f1cdc859d2ad6fdd91db390bd70d73"; // 공공데이터포털 인증키 (참고용)

export const OFFICES = [
  { code: "M10", name: "오늘의 급식 정보" },
];

export const SCHOOL_LEVELS = [
  { code: "1", name: "초등학교" },
  { code: "2", name: "중학교" },
  { code: "3", name: "고등학교" },
  { code: "4", name: "특수학교" },
];

export const EXERCISE_DATA = [
  { name: "걷기", kcalPerHour: 200, icon: "🚶" },
  { name: "조깅", kcalPerHour: 400, icon: "🏃" },
  { name: "자전거", kcalPerHour: 350, icon: "🚲" },
  { name: "수영", kcalPerHour: 500, icon: "🏊" },
  { name: "축구", kcalPerHour: 600, icon: "⚽" },
  { name: "등산", kcalPerHour: 450, icon: "⛰️" },
];
