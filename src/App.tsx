import React, { useState, useEffect, useMemo } from 'react';
import { Calendar as CalendarIcon, Heart, ThumbsUp, ThumbsDown, Activity, Info, Loader2, Search, ChevronLeft, ChevronRight, School, X, Sparkles, Utensils } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// ==========================================
// API CONFIGURATION
// ==========================================
const API_KEY = ""; // 나이스 오픈 API 키
const ATPT_OFCDC_SC_CODE = "N10"; // 충남교육청 코드 (고정)
// ==========================================

interface SchoolInfo {
  SD_SCHUL_CODE: string;
  SCHUL_NM: string;
}

interface MealData {
  menu: string[];
  calories: string;
  date: string;
}

const SCHOOL_LEVELS = [
  { id: '초등학교', label: '초등학교', emoji: '🎒' },
  { id: '중학교', label: '중학교', emoji: '📖' },
  { id: '고등학교', label: '고등학교', emoji: '🎓' },
  { id: '특수학교', label: '특수학교', emoji: '🌟' },
];

export default function App() {
  // School Selection State
  const [isSelectingSchool, setIsSelectingSchool] = useState(true);
  const [schoolLevel, setSchoolLevel] = useState('초등학교');
  const [schoolNameInput, setSchoolNameInput] = useState('');
  const [searchResults, setSearchResults] = useState<SchoolInfo[]>([]);
  const [selectedSchool, setSelectedSchool] = useState<SchoolInfo | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);

  // Meal State
  const [displayDate, setDisplayDate] = useState(new Date());
  const [mealData, setMealData] = useState<MealData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [votes, setVotes] = useState<Record<string, { likes: number; dislikes: number }>>({});

  // Load saved data
  useEffect(() => {
    const savedVotes = localStorage.getItem('mealVotes');
    if (savedVotes) {
      try { setVotes(JSON.parse(savedVotes)); } catch (e) { console.error(e); }
    }
    // 이전 학교 정보를 자동으로 불러오지 않고 항상 학교 선택(메인) 화면에서 시작하도록 수정했습니다.
  }, []);

  // Save votes
  const saveVotes = (newVotes: Record<string, { likes: number; dislikes: number }>) => {
    setVotes(newVotes);
    localStorage.setItem('mealVotes', JSON.stringify(newVotes));
  };

  // Search School
  const searchSchool = async () => {
    if (!schoolNameInput.trim()) return;
    setSearchLoading(true);
    setSearchResults([]);
    setError(null);
    try {
      const url = `https://open.neis.go.kr/hub/schoolInfo?Type=json&ATPT_OFCDC_SC_CODE=${ATPT_OFCDC_SC_CODE}&SCHUL_NM=${encodeURIComponent(schoolNameInput)}&SCHUL_KND_SC_NM=${encodeURIComponent(schoolLevel)}${API_KEY ? `&KEY=${API_KEY}` : ''}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.schoolInfo) {
        const schools = data.schoolInfo[1].row.map((row: any) => ({
          SD_SCHUL_CODE: row.SD_SCHUL_CODE,
          SCHUL_NM: row.SCHUL_NM
        }));
        
        setSearchResults(schools);
        
        // 결과가 딱 하나면 바로 선택
        if (schools.length === 1) {
          selectSchool(schools[0]);
        }
      } else {
        setError("학교를 찾을 수 없습니다. 이름을 다시 확인해주세요! 😥");
      }
    } catch (err) {
      console.error(err);
      setError("학교 검색 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요! 🛠️");
    } finally {
      setSearchLoading(false);
    }
  };

  const selectSchool = (school: SchoolInfo) => {
    setSelectedSchool(school);
    setDisplayDate(new Date()); // 새로운 학교 선택 시 오늘 날짜로 초기화
    localStorage.setItem('selectedSchool', JSON.stringify(school));
    setIsSelectingSchool(false);
    setSearchResults([]);
    setSchoolNameInput('');
  };

  // Fetch Meal
  const fetchMeal = async (dateObj: Date, schoolCode: string) => {
    // 로컬 시간 기준으로 날짜 문자열 생성 (toISOString은 UTC 기준이라 날짜가 밀릴 수 있음)
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    const dateStr = `${year}${month}${day}`;

    setLoading(true);
    setError(null);
    try {
      const url = `https://open.neis.go.kr/hub/mealServiceDietInfo?Type=json&ATPT_OFCDC_SC_CODE=${ATPT_OFCDC_SC_CODE}&SD_SCHUL_CODE=${schoolCode}&MLSV_YMD=${dateStr}${API_KEY ? `&KEY=${API_KEY}` : ''}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.mealServiceDietInfo) {
        const info = data.mealServiceDietInfo[1].row[0];
        const menuItems = info.DDISH_NM.split('<br/>').map((item: string) => 
          item.replace(/[0-9.]/g, '').replace(/\(\)/g, '').trim() // 숫자, 마침표 제거 후 빈 괄호() 제거
        ).filter((item: string) => item.length > 0);
        
        setMealData({
          menu: menuItems,
          calories: info.CAL_INFO,
          date: info.MLSV_YMD
        });
      } else {
        setMealData(null);
        setError("해당 날짜에 급식 정보가 없어요! 🍱");
      }
    } catch (err) {
      setError("급식 데이터를 불러오는 중 오류가 발생했습니다. 😵");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedSchool) {
      fetchMeal(displayDate, selectedSchool.SD_SCHUL_CODE);
    }
  }, [displayDate, selectedSchool]);

  const changeDate = (offset: number) => {
    const newDate = new Date(displayDate);
    newDate.setDate(displayDate.getDate() + offset);
    setDisplayDate(newDate);
  };

  const handleVote = (dish: string, type: 'like' | 'dislike') => {
    const currentDishVotes = votes[dish] || { likes: 0, dislikes: 0 };
    const newVotes = {
      ...votes,
      [dish]: {
        ...currentDishVotes,
        likes: type === 'like' ? currentDishVotes.likes + 1 : currentDishVotes.likes,
        dislikes: type === 'dislike' ? currentDishVotes.dislikes + 1 : currentDishVotes.dislikes,
      }
    };
    saveVotes(newVotes);
  };

  const healthGuide = useMemo(() => {
    if (!mealData) return null;
    const kcal = parseFloat(mealData.calories.replace(/[^0-9.]/g, ''));
    if (isNaN(kcal)) return null;
    return [
      { activity: '축구', time: Math.round(kcal / 8), icon: '⚽' },
      { activity: '달리기', time: Math.round(kcal / 10), icon: '🏃' },
      { activity: '수영', time: Math.round(kcal / 9), icon: '🏊' },
      { activity: '자전거', time: Math.round(kcal / 6), icon: '🚴' },
    ];
  }, [mealData]);

  return (
    <div className="min-h-screen bg-[#FFFBEB] text-[#4A4A4A] font-sans p-2 sm:p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <header className="mb-2 sm:mb-8 text-center relative">
          <motion.div 
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute -top-4 -left-4 text-4xl hidden md:block"
          >
            🍱
          </motion.div>
          <motion.div 
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute -top-4 -right-4 text-4xl hidden md:block"
          >
            🍎
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-block bg-[#FEF3C7] px-4 py-1 rounded-full text-[#D97706] text-sm font-bold mb-4 shadow-sm border border-[#FDE68A]"
          >
            ✨ 충남교육청 급식 서비스 ✨
          </motion.div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-[#2C3E50] mb-2 tracking-tight">
            우리 학교 <span className="text-[#F87171]">급식 & 건강</span> 계산기
          </h1>
          
          {selectedSchool && !isSelectingSchool && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center gap-2 mt-4"
            >
              <div className="flex items-center gap-2 bg-white px-4 py-1.5 sm:px-6 sm:py-2 rounded-2xl shadow-sm border-2 border-[#F87171]">
                <School className="text-[#F87171]" size={18} />
                <span className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-[#2C3E50]">{selectedSchool.SCHUL_NM}</span>
              </div>
              <button 
                onClick={() => setIsSelectingSchool(true)}
                className="text-[10px] sm:text-xs font-bold text-[#7F8C8D] hover:text-[#F87171] transition-colors underline underline-offset-4"
              >
                다른 학교 찾아보기 🔍
              </button>
            </motion.div>
          )}
        </header>

        <AnimatePresence mode="wait">
          {isSelectingSchool ? (
            <motion.div 
              key="selection"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-xl border-4 border-[#FEF3C7] max-w-xl mx-auto relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Utensils size={120} />
              </div>
              
              <div className="space-y-10 relative z-10">
                {/* School Level */}
                <div>
                  <label className="flex items-center gap-2 text-lg font-black text-[#2C3E50] mb-6">
                    <Sparkles className="text-[#FBBF24]" size={20} />
                    학교급을 골라주세요!
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    {SCHOOL_LEVELS.map((level) => (
                      <button
                        key={level.id}
                        onClick={() => setSchoolLevel(level.id)}
                        className={`py-5 rounded-3xl transition-all font-black text-lg flex flex-col items-center gap-2 border-4 ${
                          schoolLevel === level.id 
                          ? 'bg-[#F87171] text-white border-[#F87171] shadow-lg scale-105' 
                          : 'bg-[#FFFBEB] text-[#7F8C8D] border-[#FEF3C7] hover:border-[#FDE68A] hover:bg-white'
                        }`}
                      >
                        <span className="text-3xl">{level.emoji}</span>
                        {level.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* School Name */}
                <div>
                  <label className="flex items-center gap-2 text-lg font-black text-[#2C3E50] mb-6">
                    <Search className="text-[#F87171]" size={20} />
                    학교 이름만 적어주세요!
                  </label>
                  <div className="relative group">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-[#BDC3C7] group-focus-within:text-[#F87171] transition-colors" size={24} />
                    <input 
                      type="text"
                      placeholder="예: 예산삽교고"
                      className="w-full bg-[#FFFBEB] border-4 border-[#FEF3C7] rounded-3xl py-5 pl-14 pr-6 focus:border-[#F87171] focus:bg-white outline-none text-xl font-bold transition-all placeholder:text-[#BDC3C7]"
                      value={schoolNameInput}
                      onChange={(e) => setSchoolNameInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && searchSchool()}
                    />
                  </div>
                </div>

                {/* Search Results */}
                {searchResults.length > 0 && (
                  <div className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                    <p className="text-sm font-bold text-[#95A5A6] px-2">검색 결과에서 학교를 선택해주세요! 👇</p>
                    {searchResults.map((school) => (
                      <button
                        key={school.SD_SCHUL_CODE}
                        onClick={() => selectSchool(school)}
                        className="w-full text-left p-5 rounded-2xl border-2 border-[#FEF3C7] bg-[#FFFBEB] hover:bg-white hover:border-[#F87171] transition-all flex items-center justify-between group"
                      >
                        <span className="font-black text-[#2C3E50]">{school.SCHUL_NM}</span>
                        <div className="bg-white p-2 rounded-full shadow-sm group-hover:bg-[#F87171] transition-colors">
                          <ChevronRight size={20} className="text-[#F87171] group-hover:text-white" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {error && (
                  <motion.p 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center text-[#F87171] font-bold"
                  >
                    {error}
                  </motion.p>
                )}

                <button 
                  onClick={searchSchool}
                  disabled={searchLoading}
                  className="w-full bg-[#F87171] text-white font-black text-xl py-6 rounded-[2rem] shadow-xl hover:bg-[#EF4444] hover:-translate-y-1 active:translate-y-0 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                >
                  {searchLoading ? <Loader2 className="animate-spin" /> : (
                    <>
                      <span>급식 찾아보기</span>
                      <Sparkles size={24} />
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="meal"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              {/* Date Navigation */}
              <section className="mb-4 sm:mb-8 md:mb-10 flex justify-center items-center gap-3 sm:gap-4 md:gap-8">
                <button 
                  onClick={() => changeDate(-1)}
                  className="p-2 sm:p-3 md:p-4 bg-white rounded-3xl shadow-lg border-2 border-[#FEF3C7] hover:border-[#F87171] hover:bg-[#FFFBEB] transition-all group"
                >
                  <ChevronLeft size={24} className="text-[#F87171] sm:w-[28px] sm:h-[28px] md:w-[32px] md:h-[32px] group-hover:scale-110 transition-transform" />
                </button>
                
                <div className="bg-white p-3 sm:p-4 md:p-5 rounded-[2rem] shadow-lg border-4 border-[#FEF3C7] flex items-center gap-2 sm:gap-4 min-w-[180px] sm:min-w-[240px] justify-center relative">
                  <CalendarIcon className="text-[#F87171]" size={20} />
                  <input 
                    type="date" 
                    className="bg-transparent border-none focus:ring-0 text-sm sm:text-base md:text-xl font-black cursor-pointer outline-none text-[#2C3E50]"
                    value={displayDate.toISOString().split('T')[0]}
                    onChange={(e) => setDisplayDate(new Date(e.target.value))}
                  />
                </div>

                <button 
                  onClick={() => changeDate(1)}
                  className="p-2 sm:p-3 md:p-4 bg-white rounded-3xl shadow-lg border-2 border-[#FEF3C7] hover:border-[#F87171] hover:bg-[#FFFBEB] transition-all group"
                >
                  <ChevronRight size={24} className="text-[#F87171] sm:w-[28px] sm:h-[28px] md:w-[32px] md:h-[32px] group-hover:scale-110 transition-transform" />
                </button>
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                  <AnimatePresence mode="wait">
                    {loading ? (
                      <motion.div 
                        key="loading"
                        className="bg-white rounded-[2.5rem] p-12 flex flex-col items-center justify-center shadow-xl border-4 border-[#FEF3C7] h-[550px]"
                      >
                        <Loader2 className="animate-spin text-[#F87171] mb-6" size={64} />
                        <p className="text-xl font-black text-[#95A5A6]">맛있는 급식을 가져오고 있어요... 👨‍🍳</p>
                      </motion.div>
                    ) : error ? (
                      <motion.div 
                        key="error"
                        className="bg-white rounded-[2.5rem] p-12 flex flex-col items-center justify-center shadow-xl border-4 border-[#FEF3C7] h-[550px] text-center"
                      >
                        <div className="text-6xl mb-6">🍱</div>
                        <p className="text-2xl font-black text-[#7F8C8D]">{error}</p>
                      </motion.div>
                    ) : mealData ? (
                      <motion.div 
                        key="content"
                        className="bg-white rounded-[2.5rem] shadow-xl border-4 border-[#FEF3C7] overflow-hidden"
                      >
                        <div className="bg-[#F87171] p-4 sm:p-6 md:p-8 text-white flex justify-between items-end">
                          <div>
                            <h2 className="text-xl sm:text-2xl md:text-3xl font-black mb-1">오늘의 식단 🍴</h2>
                            <p className="text-xs sm:text-sm md:text-base lg:text-lg font-bold opacity-90">{displayDate.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}</p>
                          </div>
                          <div className="bg-white/20 px-3 py-1.5 sm:px-6 sm:py-3 rounded-2xl backdrop-blur-md border border-white/30">
                            <span className="font-black text-lg sm:text-xl md:text-2xl">{mealData.calories}</span>
                          </div>
                        </div>
                        
                        <div className="p-3 sm:p-6 md:p-8">
                          <ul className="space-y-1.5 sm:space-y-3 md:space-y-4">
                            {mealData.menu.map((dish, index) => (
                              <motion.li 
                                key={index}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className="flex items-center justify-between p-2.5 sm:p-4 md:p-5 bg-[#FFFBEB] rounded-3xl hover:bg-white hover:shadow-md border-2 border-transparent hover:border-[#FDE68A] transition-all group"
                              >
                                <span className="text-[11px] leading-[1.2] sm:text-sm md:text-base lg:text-lg font-black text-[#2C3E50] break-keep">
                                  {dish}
                                </span>
                                <div className="flex items-center gap-1.5 sm:gap-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2">
                                  <button 
                                    onClick={() => handleVote(dish, 'like')}
                                    className="flex items-center gap-1 sm:gap-2 px-2 py-1 sm:px-4 sm:py-2 rounded-2xl bg-white border-2 border-[#FEF3C7] hover:bg-[#ECFDF5] hover:border-[#10B981] transition-all"
                                  >
                                    <ThumbsUp size={14} className="text-[#10B981] sm:w-[18px] sm:h-[18px]" />
                                    <span className="font-black text-xs sm:text-sm md:text-base text-[#065F46]">{votes[dish]?.likes || 0}</span>
                                  </button>
                                  <button 
                                    onClick={() => handleVote(dish, 'dislike')}
                                    className="flex items-center gap-1 sm:gap-2 px-2 py-1 sm:px-4 sm:py-2 rounded-2xl bg-white border-2 border-[#FEF3C7] hover:bg-[#FEF2F2] hover:border-[#EF4444] transition-all"
                                  >
                                    <ThumbsDown size={14} className="text-[#EF4444] sm:w-[18px] sm:h-[18px]" />
                                    <span className="font-black text-xs sm:text-sm md:text-base text-[#991B1B]">{votes[dish]?.dislikes || 0}</span>
                                  </button>
                                </div>
                              </motion.li>
                            ))}
                          </ul>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>

                <div className="space-y-4 sm:space-y-8">
                  <section className="bg-white rounded-[2rem] p-4 sm:p-6 md:p-8 shadow-xl border-4 border-[#FEF3C7]">
                    <div className="flex items-center gap-3 mb-4 sm:mb-6 md:mb-8">
                      <Activity className="text-[#F87171]" size={24} />
                      <h3 className="text-lg sm:text-xl md:text-2xl font-black text-[#2C3E50]">튼튼 가이드 💪</h3>
                    </div>
                    {healthGuide ? (
                      <div className="space-y-2 sm:space-y-3 md:space-y-5">
                        <p className="text-[10px] sm:text-xs md:text-sm font-bold text-[#7F8C8D] mb-2 sm:mb-4">오늘 밥을 다 먹었다면 이만큼 운동해야 해요!</p>
                        {healthGuide.map((item, index) => (
                          <div key={index} className="flex items-center justify-between p-2 sm:p-3 md:p-4 bg-[#FFFBEB] rounded-[1.5rem] border-2 border-[#FEF3C7]">
                            <div className="flex items-center gap-2 sm:gap-4">
                              <span className="text-xl sm:text-2xl md:text-3xl">{item.icon}</span>
                              <span className="font-black text-[#D97706] text-sm sm:text-base md:text-lg">{item.activity}</span>
                            </div>
                            <span className="text-[#D97706] font-black text-sm sm:text-lg md:text-xl">{item.time}분</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[#95A5A6] font-bold text-center py-4 sm:py-8">급식 정보를 먼저 불러와주세요! ✨</p>
                    )}
                  </section>
                  
                  <section className="bg-[#DBEAFE] rounded-[2rem] p-4 sm:p-6 md:p-8 shadow-xl border-4 border-[#BFDBFE] relative overflow-hidden">
                    <div className="absolute -bottom-4 -right-4 opacity-10 rotate-12">
                      <Heart size={60} className="sm:w-[80px] sm:h-[80px] md:w-[100px] md:h-[100px]" />
                    </div>
                    <div className="flex items-center gap-3 mb-2 sm:mb-4 relative z-10">
                      <Heart className="text-[#2563EB]" size={20} />
                      <h3 className="text-lg sm:text-xl font-black text-[#1E40AF]">영양 꿀팁! 🍯</h3>
                    </div>
                    <p className="text-xs sm:text-sm md:text-md font-bold text-[#1E40AF] leading-relaxed relative z-10">
                      학교 급식은 여러분의 성장에 꼭 필요한 영양소가 가득해요! 
                      골고루 맛있게 먹고 쑥쑥 자라나요! 🌱
                    </p>
                  </section>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <footer className="mt-20 pt-10 border-t-4 border-[#FEF3C7] text-center text-[#95A5A6] font-bold text-sm">
          <p>© 2026 우리 학교 급식 & 건강 계산기. All rights reserved. ✨</p>
          <p className="mt-2">Data provided by NEIS Open API (충청남도교육청)</p>
        </footer>
      </div>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #FFFBEB;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #FEF3C7;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #FDE68A;
        }
      `}</style>
    </div>
  );
}
