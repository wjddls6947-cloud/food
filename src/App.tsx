import { useState, useEffect, useMemo, FormEvent } from "react";
import { 
  Calendar, 
  ThumbsUp, 
  ThumbsDown, 
  Utensils, 
  Activity, 
  ChevronLeft, 
  ChevronRight, 
  Info,
  Loader2,
  Search,
  School,
  Heart
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { fetchMealInfo, searchSchools, MealInfo, SchoolInfo } from "./services/mealApi";
import { EXERCISE_DATA, OFFICES, SCHOOL_LEVELS } from "./constants";

// Helper to format date to YYYYMMDD
const formatDateToYYYYMMDD = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
};

// Helper to format date for display
const formatDateForDisplay = (date: Date) => {
  return date.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
};

export default function App() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [mealData, setMealData] = useState<MealInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [votes, setVotes] = useState<Record<string, "like" | "dislike">>({});
  
  // School Selection State
  const [selectedSchool, setSelectedSchool] = useState<SchoolInfo | null>(null);
  const [isSelecting, setIsSelecting] = useState(true);
  
  // Search Form State
  const [officeCode, setOfficeCode] = useState(OFFICES[0].code);
  const [schoolLevel, setSchoolLevel] = useState(SCHOOL_LEVELS[0].code);
  const [schoolNameInput, setSchoolNameInput] = useState("");
  const [searchResults, setSearchResults] = useState<SchoolInfo[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Load saved school and votes from localStorage
  useEffect(() => {
    const savedSchool = localStorage.getItem("selected_school");
    if (savedSchool) {
      setSelectedSchool(JSON.parse(savedSchool));
      setIsSelecting(false);
    }
    
    const savedVotes = localStorage.getItem("meal_votes");
    if (savedVotes) {
      setVotes(JSON.parse(savedVotes));
    }
  }, []);

  // Save votes to localStorage
  const handleVote = (menuItem: string, type: "like" | "dislike") => {
    const newVotes = { ...votes };
    const voteKey = `${formatDateToYYYYMMDD(selectedDate)}_${menuItem}`;
    
    if (newVotes[voteKey] === type) {
      delete newVotes[voteKey]; // Toggle off
    } else {
      newVotes[voteKey] = type;
    }
    
    setVotes(newVotes);
    localStorage.setItem("meal_votes", JSON.stringify(newVotes));
  };

  // Fetch meal data when date or school changes
  useEffect(() => {
    if (!selectedSchool) return;

    const loadMeal = async () => {
      setLoading(true);
      const data = await fetchMealInfo(
        selectedSchool.atptOfcdcScCode,
        selectedSchool.sdSchulCode,
        formatDateToYYYYMMDD(selectedDate)
      );
      setMealData(data);
      setLoading(false);
    };
    loadMeal();
  }, [selectedDate, selectedSchool]);

  // Calculate exercise time based on calories
  const exerciseGuide = useMemo(() => {
    if (!mealData) return [];
    const kcal = parseFloat(mealData.calories.replace(/[^0-9.]/g, ""));
    if (isNaN(kcal)) return [];

    return EXERCISE_DATA.map((ex) => ({
      ...ex,
      minutes: Math.round((kcal / ex.kcalPerHour) * 60),
    }));
  }, [mealData]);

  const changeDate = (days: number) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + days);
    setSelectedDate(newDate);
  };

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!schoolNameInput.trim()) return;
    
    setIsSearching(true);
    setHasSearched(false);
    const results = await searchSchools(officeCode, schoolLevel, schoolNameInput);
    setSearchResults(results);
    setIsSearching(false);
    setHasSearched(true);
  };

  const selectSchool = (school: SchoolInfo) => {
    setSelectedSchool(school);
    localStorage.setItem("selected_school", JSON.stringify(school));
    setIsSelecting(false);
  };

  const resetSelection = () => {
    setIsSelecting(true);
  };

  if (isSelecting) {
    return (
      <div className="min-h-screen bg-[#FDFCF0] text-[#4A4A4A] font-sans p-4 md:p-8">
        <div className="max-w-md mx-auto">
          <header className="text-center mb-10">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="inline-flex items-center justify-center p-4 bg-white rounded-3xl shadow-sm mb-4"
            >
              <School className="w-10 h-10 text-[#FFB7B2]" />
            </motion.div>
            <h1 className="text-2xl font-bold text-[#5D5D5D] mb-2">✨ 오늘의 급식 ✨</h1>
            <p className="text-[#8E8E8E] text-sm">우리 학교의 급식을 찾아봐요! 🍱</p>
          </header>

          <div className="bg-white rounded-[2.5rem] p-8 shadow-lg shadow-pink-50/50 border border-[#FFF0F0]">
            <form onSubmit={handleSearch} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-[#FFB7B2] uppercase mb-2 ml-1">📍 오늘의 급식</label>
                <div className="w-full p-4 bg-[#FFF9F9] rounded-2xl text-[#5D5D5D] font-medium border border-[#FFE4E4]">
                  오늘의 급식 정보
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#A0A0A0] uppercase mb-2 ml-1">학교급</label>
                <div className="grid grid-cols-2 gap-2">
                  {SCHOOL_LEVELS.map(level => (
                    <button
                      key={level.code}
                      type="button"
                      onClick={() => setSchoolLevel(level.code)}
                      className={`p-3 rounded-2xl text-sm font-medium transition-all ${
                        schoolLevel === level.code 
                        ? "bg-[#FF9A8B] text-white shadow-md shadow-orange-100" 
                        : "bg-[#FDFCF0] text-[#A0A0A0] hover:bg-[#F5F5F0]"
                      }`}
                    >
                      {level.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#A0A0A0] uppercase mb-2 ml-1">학교 이름</label>
                <div className="relative">
                  <input
                    type="text"
                    value={schoolNameInput}
                    onChange={(e) => setSchoolNameInput(e.target.value)}
                    placeholder="학교 이름을 입력하세요"
                    className="w-full p-3 pl-10 bg-[#FDFCF0] rounded-2xl border-none focus:ring-2 focus:ring-[#FF9A8B] text-[#5D5D5D] placeholder-[#D0D0D0]"
                  />
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A0A0A0]" />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSearching}
                className="w-full p-4 bg-[#FF9A8B] text-white font-bold rounded-2xl hover:bg-[#FF8A7B] transition-colors shadow-lg shadow-orange-100 flex items-center justify-center disabled:opacity-50"
              >
                {isSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : "급식 찾아보기"}
              </button>
            </form>

            <AnimatePresence>
              {hasSearched && searchResults.length === 0 && !isSearching && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-6 p-4 bg-[#FDFCF0] rounded-2xl text-center"
                >
                  <p className="text-sm text-[#A0A0A0]">검색 결과가 없습니다.<br/>학교 이름을 다시 확인해주세요.</p>
                </motion.div>
              )}
              {searchResults.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6 pt-6 border-t border-[#F0F0F0]"
                >
                  <h3 className="text-xs font-bold text-[#A0A0A0] uppercase mb-4 ml-1">검색 결과</h3>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                    {searchResults.map((school) => (
                      <button
                        key={school.sdSchulCode}
                        onClick={() => selectSchool(school)}
                        className="w-full p-4 bg-[#FDFCF0] hover:bg-[#F5F5F0] rounded-2xl text-left transition-colors group flex items-center justify-between"
                      >
                        <div>
                          <p className="font-bold text-[#5D5D5D]">{school.schulNm}</p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-[#D0D0D0] group-hover:text-[#FF9A8B] transition-colors" />
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFCF0] text-[#4A4A4A] font-sans p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <div className="flex items-center">
            <div className="p-3 bg-white rounded-2xl shadow-sm mr-3 border border-[#FFF0F0]">
              <Utensils className="w-6 h-6 text-[#FFB7B2]" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#5D5D5D]">
                {selectedSchool?.schulNm} 🏫
              </h1>
              <p className="text-[#FFB7B2] text-xs font-medium">오늘의 급식 정보 ✨</p>
            </div>
          </div>
          <button 
            onClick={resetSelection}
            className="p-3 bg-white rounded-2xl shadow-sm text-lg hover:bg-[#FFF9F9] transition-colors border border-[#FFF0F0]"
            title="홈으로"
          >
            🏠
          </button>
        </header>

        {/* Date Selector */}
        <section className="bg-white rounded-[2rem] p-6 shadow-md mb-8 border border-[#FFF0F0]">
          <div className="flex items-center justify-between">
            <button
              onClick={() => changeDate(-1)}
              className="p-3 hover:bg-[#FFF9F9] rounded-full transition-colors text-[#FFB7B2]"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <div className="flex flex-col items-center">
              <div className="flex items-center text-[#5D5D5D] font-bold mb-1">
                <Calendar className="w-4 h-4 mr-2 text-[#FFB7B2]" />
                <span>{formatDateForDisplay(selectedDate)}</span>
              </div>
              <input
                type="date"
                className="opacity-0 absolute w-0 h-0"
                id="date-picker"
                onChange={(e) => setSelectedDate(new Date(e.target.value))}
              />
              <label
                htmlFor="date-picker"
                className="text-xs text-[#FFB7B2] cursor-pointer hover:underline font-medium"
              >
                📅 날짜 바꾸기
              </label>
            </div>
            <button
              onClick={() => changeDate(1)}
              className="p-3 hover:bg-[#FFF9F9] rounded-full transition-colors text-[#FFB7B2]"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
        </section>

        {/* Meal Content */}
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20"
            >
              <Loader2 className="w-10 h-10 text-[#FF9A8B] animate-spin mb-4" />
              <p className="text-[#A0A0A0]">급식 정보를 불러오는 중...</p>
            </motion.div>
          ) : mealData ? (
            <motion.div
              key="content"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
            >
              {/* Menu Card */}
              <div className="bg-white rounded-[2.5rem] overflow-hidden shadow-lg shadow-pink-50/50 border border-[#FFF0F0] mb-8">
                <div className="bg-gradient-to-r from-[#FFB7B2] to-[#FFDAC1] p-6 text-white flex justify-between items-center">
                  <h2 className="font-bold text-lg flex items-center">
                    <Utensils className="w-5 h-5 mr-2" />
                    오늘의 냠냠 식단 😋
                  </h2>
                  <span className="bg-white/30 backdrop-blur-sm px-4 py-1 rounded-full text-sm font-bold">
                    🔥 {mealData.calories}
                  </span>
                </div>
                <div className="p-8">
                  <ul className="space-y-4">
                    {mealData.menu.map((item, index) => {
                      const voteKey = `${formatDateToYYYYMMDD(selectedDate)}_${item}`;
                      const currentVote = votes[voteKey];
                      
                      return (
                        <motion.li
                          key={index}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="flex items-center justify-between p-4 rounded-2xl hover:bg-[#FFF9F9] transition-colors group border border-transparent hover:border-[#FFF0F0]"
                        >
                          <span className="text-[#5D5D5D] font-bold flex items-center">
                            <Heart className={`w-3 h-3 mr-2 ${index % 2 === 0 ? 'text-pink-200' : 'text-orange-200'}`} />
                            {item}
                          </span>
                          <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => handleVote(item, "like")}
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center ${
                                currentVote === "like"
                                  ? "bg-[#FFB7B2] text-white shadow-md shadow-pink-100"
                                  : "bg-white border border-[#F0F0F0] text-[#A0A0A0] hover:border-[#FFB7B2] hover:text-[#FFB7B2]"
                              }`}
                            >
                              <ThumbsUp className="w-3 h-3 mr-1" />
                              좋아요
                            </button>
                            <button
                              onClick={() => handleVote(item, "dislike")}
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center ${
                                currentVote === "dislike"
                                  ? "bg-[#D0D0D0] text-white shadow-md"
                                  : "bg-white border border-[#F0F0F0] text-[#A0A0A0] hover:border-[#D0D0D0] hover:text-[#5D5D5D]"
                              }`}
                            >
                              <ThumbsDown className="w-3 h-3 mr-1" />
                              싫어요
                            </button>
                          </div>
                        </motion.li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              {/* Health Guide */}
              <div className="bg-white rounded-[2.5rem] p-8 shadow-lg shadow-green-50/50 border border-[#F0FFF0]">
                <h2 className="font-bold text-[#5D5D5D] mb-8 flex items-center">
                  <Activity className="w-5 h-5 mr-2 text-[#B2F2BB]" />
                  튼튼해지는 운동 가이드 🏃‍♂️
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                  {exerciseGuide.map((ex, index) => (
                    <div
                      key={index}
                      className="bg-[#F8FFF8] p-6 rounded-[2rem] flex flex-col items-center text-center border border-[#E0F9E0] hover:scale-105 transition-transform"
                    >
                      <span className="text-3xl mb-3">{ex.icon}</span>
                      <span className="text-xs font-bold text-[#77D9A8] mb-1">{ex.name}</span>
                      <span className="text-sm font-black text-[#5D5D5D]">
                        {ex.minutes}분
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-8 flex items-start bg-[#F0F9FF] p-5 rounded-3xl border border-[#D0EFFF]">
                  <Info className="w-5 h-5 text-[#3B82F6] mr-3 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-[#3B82F6] leading-relaxed font-medium">
                    위 수치는 평균 체중을 기준으로 계산된 예상치예요! 
                    친구들의 체질과 운동 강도에 따라 실제 소모량은 다를 수 있답니다. ✨
                  </p>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-white rounded-3xl p-12 shadow-sm border border-[#F0F0F0] text-center"
            >
              <div className="bg-[#FFF9F9] w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-white shadow-inner">
                <span className="text-4xl">😴</span>
              </div>
              <h3 className="text-[#5D5D5D] font-bold mb-2 text-xl">급식 정보가 없어요!</h3>
              <p className="text-[#A0A0A0] text-sm">
                주말이거나 공휴일이라 급식이 쉬는 날인가 봐요.<br/>다른 날짜를 콕 찍어볼까요? ✨
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer */}
        <footer className="mt-12 text-center text-[#A0A0A0] text-xs pb-8">
          <p>© 2026 {selectedSchool?.schulNm} 급식 & 건강 계산기</p>
          <p className="mt-1">Data provided by Public Data Portal</p>
        </footer>
      </div>
    </div>
  );
}
