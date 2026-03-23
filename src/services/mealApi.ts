import { PUBLIC_DATA_SERVICE_KEY } from "../constants";

export interface MealInfo {
  menu: string[];
  calories: string;
  date: string;
}

export interface SchoolInfo {
  atptOfcdcScCode: string;
  sdSchulCode: string;
  schulNm: string;
  schulKndScCode: string;
}

/**
 * NEIS Open API (open.neis.go.kr)를 사용하여 학교를 검색합니다.
 */
export async function searchSchools(
  officeCode: string,
  schoolLevel: string,
  schoolName: string
): Promise<SchoolInfo[]> {
  // NEIS API는 별도의 인증키 없이도 호출 가능하지만, 대량 호출 시 인증키가 필요할 수 있습니다.
  // 여기서는 공공데이터포털 키와 형식이 다르므로 키 없이 호출하거나 샘플 키를 사용합니다.
  const baseUrl = "https://open.neis.go.kr/hub/schoolInfo";
  const url = `${baseUrl}?Type=json&pIndex=1&pSize=100&SCHUL_NM=${encodeURIComponent(schoolName)}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.schoolInfo && data.schoolInfo[1]?.row) {
      const rows = data.schoolInfo[1].row;
      
      return rows.map((item: any) => ({
        atptOfcdcScCode: item.ATPT_OFCDC_SC_CODE,
        sdSchulCode: item.SD_SCHUL_CODE,
        schulNm: item.SCHUL_NM,
        schulKndScCode: item.SCHUL_KND_SC_CODE,
      })).filter((s: any) => {
        // 학교급 필터링 (1: 초등, 2: 중등, 3: 고등, 4: 특수)
        // NEIS SCHUL_KND_SC_CODE: 초등학교, 중학교, 고등학교 등 문자열로 올 수 있음
        if (schoolLevel === "1") return s.schulNm.includes("초등학교");
        if (schoolLevel === "2") return s.schulNm.includes("중학교");
        if (schoolLevel === "3") return s.schulNm.includes("고등학교");
        return true;
      });
    }
    return [];
  } catch (error) {
    console.error("Error searching schools:", error);
    return [];
  }
}

/**
 * NEIS Open API (open.neis.go.kr)를 사용하여 급식 정보를 가져옵니다.
 */
export async function fetchMealInfo(
  officeCode: string,
  schoolCode: string,
  date: string
): Promise<MealInfo | null> {
  const baseUrl = "https://open.neis.go.kr/hub/mealServiceDietInfo";
  const url = `${baseUrl}?Type=json&ATPT_OFCDC_SC_CODE=${officeCode}&SD_SCHUL_CODE=${schoolCode}&MLSV_YMD=${date}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.mealServiceDietInfo && data.mealServiceDietInfo[1]?.row) {
      const row = data.mealServiceDietInfo[1].row[0];
        
      const rawMenu = row.DDISH_NM;
      const calories = row.CAL_INFO;

      // 메뉴 클리닝 (알레르기 정보 숫자 제거 등)
      const cleanedMenu = rawMenu
        .replace(/[0-9.]/g, "")
        .replace(/\(\)/g, "")
        .split("<br/>")
        .map((item: string) => item.trim())
        .filter((item: string) => item.length > 0);

      return {
        menu: cleanedMenu,
        calories: calories,
        date: date,
      };
    }
    return null;
  } catch (error) {
    console.error("Error fetching meal info:", error);
    return null;
  }
}
