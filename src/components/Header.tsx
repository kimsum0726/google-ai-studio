import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronRight,
  Headphones,
  Info,
  Menu,
  Moon,
  Play,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CONSTELLATIONS,
  ConstellationId,
  findBirthdayConstellationId,
} from '../data/constellations';
import { MixPreset } from '../types/audio';
import { GNB_ITEMS, GnbMenuItem, SectionId } from '../types/navigation';

interface HeaderProps {
  activeSection: SectionId;
  onScrollToSection: (sectionId: SectionId) => void;
  nightDimmer: boolean;
  onToggleNightDimmer: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  birthMonth: number;
  birthDay: number;
  onSelectBirthdayConstellation: (month: number, day: number, id: ConstellationId) => void;
  builtInPresets: MixPreset[];
  customPresets: MixPreset[];
  activePresetId: string | null;
  onSelectPreset: (preset: MixPreset) => void;
  onResetAllSettings: () => void;
}

export function Header({
  activeSection,
  onScrollToSection,
  nightDimmer,
  onToggleNightDimmer,
  isPlaying,
  onTogglePlay,
  birthMonth,
  birthDay,
  onSelectBirthdayConstellation,
  builtInPresets,
  customPresets,
  activePresetId,
  onSelectPreset,
  onResetAllSettings,
}: HeaderProps) {
  const [hoveredMenu, setHoveredMenu] = useState<GnbMenuItem | null>(null);
  const [activePopover, setActivePopover] = useState<'none' | 'search' | 'presets' | 'engine'>('none');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [tempMonth, setTempMonth] = useState(birthMonth);
  const [tempDay, setTempDay] = useState(birthDay);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileDrawerOpen]);

  const filteredSigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CONSTELLATIONS.slice(0, 6);
    return CONSTELLATIONS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.englishName.toLowerCase().includes(q) ||
        c.dateRange.includes(q)
    );
  }, [searchQuery]);

  const handleMenuClick = (sectionId: SectionId) => {
    setHoveredMenu(null);
    setActivePopover('none');
    setMobileDrawerOpen(false);
    onScrollToSection(sectionId);
  };

  const handleApplyBirthdaySearch = () => {
    const id = findBirthdayConstellationId(tempMonth, tempDay);
    onSelectBirthdayConstellation(tempMonth, tempDay, id);
    setActivePopover('none');
    onScrollToSection('birthday-constellation');
  };

  const allPresets = useMemo(
    () => [...customPresets, ...builtInPresets],
    [customPresets, builtInPresets]
  );

  return (
    <header
      id="site-header"
      onMouseLeave={() => setHoveredMenu(null)}
      className="sticky top-0 z-40 border-b border-[rgba(243,236,225,0.1)] bg-[#0A0D14]/94 backdrop-blur-md"
    >
      {/* Tier 1: Top Utility Bar (Tablet/Desktop >=768px, Right-Aligned) */}
      <div className="hidden md:block border-b border-[rgba(243,236,225,0.06)] bg-[#07090F]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-end gap-4 px-6 xl:px-10 py-1.5 text-[11px] text-[#A8A199]">
          <button
            type="button"
            onClick={() => handleMenuClick('sleep-care')}
            className="hover:text-[#F3ECE1] transition-colors cursor-pointer whitespace-nowrap"
          >
            수면 가이드
          </button>
          <span aria-hidden="true" className="text-[rgba(243,236,225,0.2)]">
            ·
          </span>
          <button
            type="button"
            onClick={() =>
              setActivePopover((prev) => (prev === 'engine' ? 'none' : 'engine'))
            }
            className="hover:text-[#F3ECE1] transition-colors cursor-pointer whitespace-nowrap"
          >
            사운드 엔진 안내
          </button>
          <span aria-hidden="true" className="text-[rgba(243,236,225,0.2)]">
            ·
          </span>
          <button
            type="button"
            onClick={onToggleNightDimmer}
            className={`transition-colors cursor-pointer whitespace-nowrap ${
              nightDimmer ? 'text-[#E6A15C] font-medium' : 'hover:text-[#F3ECE1]'
            }`}
          >
            취침 딤머 모드
          </button>
          <span aria-hidden="true" className="text-[rgba(243,236,225,0.2)]">
            ·
          </span>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="hover:text-[#F3ECE1] transition-colors cursor-pointer whitespace-nowrap"
            >
              설정 초기화
            </button>
          ) : (
            <span className="inline-flex items-center gap-2 text-[#E6A15C]">
              <button
                type="button"
                onClick={() => {
                  onResetAllSettings();
                  setConfirmReset(false);
                }}
                className="font-semibold underline underline-offset-2 cursor-pointer"
              >
                초기화 실행
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-[#A8A199] hover:text-[#F3ECE1] cursor-pointer"
              >
                취소
              </button>
            </span>
          )}
        </div>
      </div>

      {/* Tier 2: Main GNB Bar (Mobile <768px: Logo + Right Hamburger Button; >=768px: Logo + 5 GNB Links + Utility Icons) */}
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 lg:gap-6 px-4 py-2 md:py-2.5 sm:px-6 xl:px-10">
        {/* Left: Bold Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setHoveredMenu(null);
            setActivePopover('none');
            setMobileDrawerOpen(false);
          }}
          className="font-display text-lg sm:text-xl font-bold tracking-[0.08em] text-[#F3ECE1] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E6A15C] rounded-sm"
        >
          SOUNDSCAPE
        </a>

        {/* Mobile (<768px) Right-Aligned Hamburger Menu Button */}
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          aria-label="메뉴 열기"
          aria-expanded={mobileDrawerOpen}
          aria-controls="mobile-nav-drawer"
          className="md:hidden flex h-11 w-11 items-center justify-center rounded-xl border border-[rgba(243,236,225,0.14)] bg-[#111520] text-[#F3ECE1] hover:border-[#E6A15C]/60 hover:text-[#E6A15C] transition-colors cursor-pointer shrink-0"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Center: 5 Category GNB Links (100% synced order, Tablet/Desktop >=768px) */}
        <nav
          aria-label="주요 섹션 내비게이션"
          className="hidden md:flex items-center gap-3.5 lg:gap-6 xl:gap-7 text-[12px] lg:text-[13px] font-medium"
        >
          {GNB_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            const isHovered = hoveredMenu?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setHoveredMenu(item)}
                onFocus={() => setHoveredMenu(item)}
                onClick={() => handleMenuClick(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive || isHovered
                    ? 'text-[#E6A15C] font-semibold'
                    : 'text-[#D8D1C7] hover:text-[#F3ECE1]'
                }`}
              >
                <span>{item.label}</span>
                {(isActive || isHovered) && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#E6A15C]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: 3 Simple Utility Icons (Tablet/Desktop >=768px) */}
        <div className="hidden md:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setTempMonth(birthMonth);
              setTempDay(birthDay);
              setActivePopover((prev) => (prev === 'search' ? 'none' : 'search'));
            }}
            aria-label="생일 별자리 검색"
            aria-expanded={activePopover === 'search'}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors cursor-pointer ${
              activePopover === 'search'
                ? 'bg-[#E6A15C] text-[#0D1017]'
                : 'text-[#D8D1C7] hover:bg-[#141824] hover:text-[#F3ECE1]'
            }`}
          >
            <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() =>
              setActivePopover((prev) => (prev === 'presets' ? 'none' : 'presets'))
            }
            aria-label="내 사운드 프리셋 열기"
            aria-expanded={activePopover === 'presets'}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors cursor-pointer ${
              activePopover === 'presets'
                ? 'bg-[#E6A15C] text-[#0D1017]'
                : 'text-[#D8D1C7] hover:bg-[#141824] hover:text-[#F3ECE1]'
            }`}
          >
            <Headphones className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleNightDimmer}
            aria-pressed={nightDimmer}
            aria-label={nightDimmer ? '야간 취침 딤머 끄기' : '야간 취침 딤머 켜기'}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors cursor-pointer ${
              nightDimmer
                ? 'bg-[#E6A15C] text-[#0D1017]'
                : 'text-[#D8D1C7] hover:bg-[#141824] hover:text-[#E6A15C]'
            }`}
          >
            <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Hover Mega-Dropdown Preview Bar (Tablet/Desktop >=768px) */}
      {hoveredMenu && (
        <div className="hidden md:block border-t border-[rgba(243,236,225,0.08)] bg-[#0D111B]/98 shadow-2xl">
          <div className="mx-auto max-w-[1440px] px-6 xl:px-10 py-6">
            <div className="grid grid-cols-12 gap-8 items-start">
              <div className="col-span-4 space-y-1.5 border-r border-[rgba(243,236,225,0.08)] pr-6">
                <div className="text-xs font-medium text-[#E6A15C]">{hoveredMenu.label}</div>
                <p className="text-sm leading-relaxed text-[#D8D1C7]">{hoveredMenu.summary}</p>
              </div>
              <div className="col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {hoveredMenu.subLinks.map((sub) => (
                  <button
                    key={sub.label}
                    type="button"
                    onClick={() => handleMenuClick(sub.sectionId)}
                    className="group rounded-xl border border-[rgba(243,236,225,0.08)] bg-[#131826] p-3.5 text-left hover:border-[#E6A15C]/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#F3ECE1] group-hover:text-[#E6A15C]">
                      <span>{sub.label}</span>
                      <ChevronRight className="h-3.5 w-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </div>
                    <div className="mt-1 text-[11px] text-[#A8A199] leading-snug">
                      {sub.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Utility Icon Popover (Tablet/Desktop >=768px): Birthday Search / My Presets / Sound Engine Info */}
      {activePopover !== 'none' && (
        <div className="hidden md:block border-t border-[rgba(243,236,225,0.1)] bg-[#0C1019]/98 shadow-2xl">
          <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 xl:px-10">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-semibold text-[#F3ECE1]">
                {activePopover === 'search' && '생일 별자리 빠른 검색'}
                {activePopover === 'presets' && '내 사운드 프리셋 & 추천 씬'}
                {activePopover === 'engine' && 'Soundscape Web Audio 엔진 안내'}
              </div>
              <button
                type="button"
                onClick={() => setActivePopover('none')}
                aria-label="패널 닫기"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A8A199] hover:text-[#F3ECE1] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {activePopover === 'search' && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
                <div className="lg:col-span-5 space-y-3">
                  <div className="text-xs text-[#A8A199]">생년월일(월/일)로 즉시 찾기</div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="생일 월 선택"
                      value={tempMonth}
                      onChange={(e) => setTempMonth(Number(e.target.value))}
                      className="min-h-[44px] flex-1 rounded-xl border border-[rgba(243,236,225,0.16)] bg-[#131724] px-3 text-xs text-[#F3ECE1]"
                    >
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                        <option key={m} value={m}>
                          {m}월
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="생일 일 선택"
                      value={tempDay}
                      onChange={(e) => setTempDay(Number(e.target.value))}
                      className="min-h-[44px] flex-1 rounded-xl border border-[rgba(243,236,225,0.16)] bg-[#131724] px-3 text-xs text-[#F3ECE1]"
                    >
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                        <option key={d} value={d}>
                          {d}일
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleApplyBirthdaySearch}
                      className="btn-tactile min-h-[44px] rounded-xl bg-[#E6A15C] px-4 text-xs font-semibold text-[#0D1017] cursor-pointer whitespace-nowrap"
                    >
                      별자리로 이동
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-2.5">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="별자리 이름 또는 날짜로 검색 (예: 사자, 물병, 8월)"
                    className="min-h-[44px] w-full rounded-xl border border-[rgba(243,236,225,0.14)] bg-[#131724] px-3.5 text-xs text-[#F3ECE1] placeholder:text-[#7D776F] focus:border-[#E6A15C] focus:outline-none"
                  />
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {filteredSigns.map((sign) => (
                      <button
                        key={sign.id}
                        type="button"
                        onClick={() => {
                          onSelectBirthdayConstellation(birthMonth, birthDay, sign.id);
                          setActivePopover('none');
                          onScrollToSection('birthday-constellation');
                        }}
                        className="rounded-xl border border-[rgba(243,236,225,0.1)] bg-[#131724] px-3 py-2 text-left hover:border-[#E6A15C]/60 cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-[#F3ECE1]">{sign.name}</div>
                        <div className="text-[10.5px] text-[#A8A199]">{sign.shortDate}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activePopover === 'presets' && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {allPresets.map((preset) => {
                  const active = activePresetId === preset.id && isPlaying;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onSelectPreset(preset);
                        setActivePopover('none');
                      }}
                      className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#E6A15C] bg-[#E6A15C]/15'
                          : 'border-[rgba(243,236,225,0.12)] bg-[#131724] hover:border-[#E6A15C]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3ECE1]">
                          <Sparkles className="h-3.5 w-3.5 text-[#E6A15C]" aria-hidden="true" />
                          <span>{preset.name}</span>
                        </span>
                        <Play className="h-3.5 w-3.5 text-[#E6A15C]" aria-hidden="true" />
                      </div>
                      <p className="mt-1 text-[11px] text-[#A8A199] truncate">{preset.subtitle}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {activePopover === 'engine' && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs leading-relaxed text-[#D8D1C7]">
                <div className="rounded-xl border border-[rgba(243,236,225,0.1)] bg-[#131724] p-4 space-y-1">
                  <div className="inline-flex items-center gap-1.5 font-semibold text-[#E6A15C]">
                    <Info className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>100% 실시간 Web Audio 합성</span>
                  </div>
                  <p className="text-[#A8A199]">
                    외부 MP3 파일 로딩 없이 브라우저 안에서 실시간으로 빗소리·모닥불·파도·오르골을
                    합성하므로 끊김이나 루프 이음새가 전혀 없습니다.
                  </p>
                </div>
                <div className="rounded-xl border border-[rgba(243,236,225,0.1)] bg-[#131724] p-4 space-y-1">
                  <div className="font-semibold text-[#E6A15C]">입체 공간 패닝 &amp; 드리프트</div>
                  <p className="text-[#A8A199]">
                    14개 채널마다 좌우 음향 위치(L/R)와 부드러운 자동 유영(Drift)을 설정해 실제
                    공간에 둘러싸인 듯한 입체감을 구현합니다.
                  </p>
                </div>
                <div className="rounded-xl border border-[rgba(243,236,225,0.1)] bg-[#131724] p-4 space-y-1">
                  <div className="font-semibold text-[#E6A15C]">10초 슬로우 페이드아웃</div>
                  <p className="text-[#A8A199]">
                    수면 타이머 종료 시 10초에 걸쳐 볼륨이 서서히 낮아지며 정지해, 잠든 뒤 갑작스러운
                    정적으로 깨지 않도록 설계했습니다.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Slide-Over Drawer Menu (<768px) rendered in Portal so header backdrop-filter never clips fixed viewport positioning */}
      {mobileDrawerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="모바일 빠른 섹션 이동 메뉴"
            className="md:hidden fixed inset-0 z-[70] flex justify-end"
          >
            {/* Dark Dimmed Backdrop Overlay */}
            <button
              type="button"
              aria-label="메뉴 배경 닫기"
              onClick={() => setMobileDrawerOpen(false)}
              className="absolute inset-0 bg-[rgba(0,0,0,0.65)] backdrop-blur-xs cursor-pointer"
            />

            {/* Opaque Deep Midnight-Navy Slide Drawer Panel */}
            <aside className="relative z-10 flex h-full w-[min(82vw,320px)] flex-col justify-between border border-[rgba(244,239,230,0.14)] bg-[rgba(11,14,23,0.98)] backdrop-blur-xl shadow-2xl">
              <div className="overflow-y-auto">
                <div className="flex items-center justify-between border-b border-[rgba(244,239,230,0.12)] px-5 py-3.5">
                  <span className="font-display text-base font-bold tracking-[0.08em] text-[#F3ECE1]">
                    SOUNDSCAPE
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(false)}
                    aria-label="메뉴 닫기"
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-[rgba(244,239,230,0.14)] bg-[#131826] text-[#D8D1C7] hover:text-[#F3ECE1] cursor-pointer"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <nav aria-label="모바일 섹션 목록" className="p-4 space-y-1.5">
                  {GNB_ITEMS.map((item, idx) => {
                    const isActive = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleMenuClick(item.id)}
                        className={`flex min-h-[48px] w-full items-center justify-between rounded-xl px-4 py-2.5 text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#E6A15C]/20 border border-[#E6A15C]/60 text-[#E6A15C] font-semibold'
                            : 'border border-transparent text-[#F3ECE1] hover:bg-[#141926]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5 text-sm">
                          <span className="font-mono-num text-[11px] text-[#E6A15C]">
                            0{idx + 1}
                          </span>
                          <span>{item.label}</span>
                        </span>
                        <ChevronRight
                          className={`h-4 w-4 ${isActive ? 'text-[#E6A15C]' : 'text-[#A8A199]'}`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="border-t border-[rgba(244,239,230,0.12)] p-4">
                <button
                  type="button"
                  onClick={() => {
                    onToggleNightDimmer();
                    setMobileDrawerOpen(false);
                  }}
                  aria-pressed={nightDimmer}
                  className={`flex min-h-[48px] w-full items-center justify-between rounded-xl px-4 text-sm font-semibold transition-colors cursor-pointer ${
                    nightDimmer
                      ? 'bg-[#E6A15C] text-[#0D1017]'
                      : 'border border-[#E6A15C]/50 bg-[#E6A15C]/14 text-[#E6A15C] hover:bg-[#E6A15C]/22'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Moon className="h-4 w-4" aria-hidden="true" />
                    <span>취침 딤머 모드</span>
                  </span>
                  <span className="font-mono-num text-xs">
                    {nightDimmer ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
            </aside>
          </div>,
          document.body
        )}
    </header>
  );
}
