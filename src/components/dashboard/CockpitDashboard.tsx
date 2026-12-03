import React, { useState, useMemo, useEffect } from 'react';
import {
  DeerRecord,
  HouseInfo,
  DeviceInfo,
  AlarmItem,
  CameraPoint,
  QuadVideoConfig,
  QuadCorner,
  PassageTimeConfig,
  PassageReadRecord,
  BaseStationZone,
} from '../../types/deer';
import { computePassageStats } from '../../utils/passageStats';
import { AMapContainer } from './AMapContainer';
import { CameraStreamModal } from './CameraStreamModal';
import { QuadCameraOverlay } from './QuadCameraOverlay';
import {
  Users,
  Search,
  ChevronDown,
  Sun,
  Bell,
  Maximize2,
  Minimize2,
  User,
  Video,
  Layers,
  ArrowLeft,
  MapPin,
  RefreshCw,
  Eye,
  EyeOff,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  ChevronLeft,
  ChevronRight,
  ArrowRightLeft,
  Settings,
  Smartphone,
  Building2,
  Mountain,
  Camera,
  Play,
} from 'lucide-react';

interface CockpitDashboardProps {
  deers: DeerRecord[];
  houses: HouseInfo[];
  devices: DeviceInfo[];
  alarms: AlarmItem[];
  cameras: CameraPoint[];
  quadConfig: QuadVideoConfig;
  passageConfig: PassageTimeConfig;
  passageLogs: PassageReadRecord[];
  baseStations: BaseStationZone[];
  onSelectDeer: (deer: DeerRecord | null) => void;
  selectedDeer: DeerRecord | null;
  onUpdateQuadConfig: (next: QuadVideoConfig) => void;
  onSimulatePassageRead: (period: 'morning' | 'evening', duplicate?: boolean) => void;
  onRefreshHourlyStations: () => void;
  onNavigateToManagement: (menuKey: string) => void;
  onNavigateToMobilePda: () => void;
  onResolveAlarm: (alarmId: string) => void;
  onOpenAlarmQuickModal?: () => void;
}

const DOT_COLORS: Record<BaseStationZone['statusColor'], string> = {
  cyan: 'bg-cyan-400',
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  rose: 'bg-rose-400',
};

const TEXT_COLORS: Record<BaseStationZone['statusColor'], string> = {
  cyan: 'text-cyan-300',
  emerald: 'text-emerald-300',
  amber: 'text-amber-300',
  rose: 'text-rose-300',
};

export const CockpitDashboard: React.FC<CockpitDashboardProps> = ({
  deers,
  houses,
  devices,
  alarms,
  cameras,
  quadConfig,
  passageConfig,
  passageLogs,
  baseStations,
  onSelectDeer,
  selectedDeer,
  onUpdateQuadConfig,
  onSimulatePassageRead,
  onRefreshHourlyStations,
  onNavigateToManagement,
  onNavigateToMobilePda,
  onResolveAlarm,
  onOpenAlarmQuickModal,
}) => {
  const [viewMode, setViewMode] = useState<'overview' | 'detail'>('overview');
  const [searchCategory, setSearchCategory] = useState<'deer' | 'camera' | 'house'>('deer');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [isSearchCategoryDropdownOpen, setIsSearchCategoryDropdownOpen] = useState(false);

  const [showLeftPanel, setShowLeftPanel] = useState<boolean>(true);
  const [showRightPanel, setShowRightPanel] = useState<boolean>(true);
  const [isFullScreen, setIsFullScreen] = useState(false);

  // 当前点击打开视频流弹窗的摄像机
  const [activeStreamCamera, setActiveStreamCamera] = useState<CameraPoint | null>(null);
  const [hourlyRefreshing, setHourlyRefreshing] = useState(false);

  const [currentTimeStr, setCurrentTimeStr] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const days = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
      setCurrentTimeStr(
        `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
          now.getHours()
        )}:${pad(now.getMinutes())}:${pad(now.getSeconds())} ${days[now.getDay()]}`
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullScreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullScreen(false);
    }
  };

  // 计算通道识别器去重后的今日外出/回栏统计
  const passageStats = useMemo(
    () => computePassageStats(passageLogs, passageConfig),
    [passageLogs, passageConfig]
  );

  // 基站分区统计
  const houseStations = useMemo(
    () => baseStations.filter((bs) => bs.zoneType === 'house'),
    [baseStations]
  );
  const mountainStations = useMemo(
    () => baseStations.filter((bs) => bs.zoneType === 'mountain'),
    [baseStations]
  );

  const totalInHouses = useMemo(
    () => houseStations.reduce((sum, s) => sum + s.perceivedCount, 0),
    [houseStations]
  );
  const totalInMountain = useMemo(
    () => mountainStations.reduce((sum, s) => sum + s.perceivedCount, 0),
    [mountainStations]
  );
  const totalPerceived = totalInHouses + totalInMountain;
  const lastSyncHour = baseStations[0]?.lastSyncHour || '10:00';

  // 告警真实统计
  const pendingAlarms = useMemo(() => alarms.filter((a) => a.status !== 'resolved'), [alarms]);
  const resolvedAlarms = useMemo(() => alarms.filter((a) => a.status === 'resolved'), [alarms]);

  // 设备在线统计
  const onlineDeviceCount = useMemo(
    () => devices.filter((d) => d.status !== 'offline').length,
    [devices]
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchKeyword.trim();
    if (!q) return;

    if (searchCategory === 'deer') {
      const match = deers.find(
        (d) => d.name.includes(q) || d.earTagId.includes(q) || d.houseName.includes(q)
      );
      if (match) onSelectDeer(match);
    } else if (searchCategory === 'camera') {
      const cam = cameras.find(
        (c) => c.id.toLowerCase().includes(q.toLowerCase()) || c.name.includes(q) || c.zone.includes(q)
      );
      if (cam) setActiveStreamCamera(cam);
    }
  };

  const handleHourlySyncClick = () => {
    setHourlyRefreshing(true);
    onRefreshHourlyStations();
    setTimeout(() => setHourlyRefreshing(false), 500);
  };

  const handleAssignToQuadSlot = (slotIndex: 0 | 1 | 2 | 3, cameraId: string) => {
    const nextIds: [string, string, string, string] = [...quadConfig.cameraIds];
    nextIds[slotIndex] = cameraId;
    onUpdateQuadConfig({ ...quadConfig, cameraIds: nextIds, visible: true });
  };

  const handleCornerChange = (corner: QuadCorner) => {
    onUpdateQuadConfig({ ...quadConfig, corner });
  };

  return (
    <div className="relative w-full h-[100vh] bg-[#07111a] text-white overflow-hidden select-none flex flex-col font-sans">
      {/* ===================== 顶部驾驶舱标题与工具栏 ===================== */}
      <header className="relative h-16 w-full z-40 bg-gradient-to-b from-[#071d28]/95 to-[#07131e]/92 border-b border-cyan-500/30 px-4 flex items-center justify-between backdrop-blur-md shrink-0">
        {/* 左侧：返回后台 + PDA协同快捷入口 + 搜索 */}
        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => onNavigateToManagement('basic-entry')}
            className="px-3 py-1.5 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/45 text-cyan-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
            <span>管理后台</span>
          </button>

          <button
            onClick={onNavigateToMobilePda}
            className="px-3 py-1.5 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/45 text-emerald-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            title="打开现场PDA扫描与鹿只档案修改模拟终端"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            <span>PDA终端</span>
          </button>

          <form onSubmit={handleSearchSubmit} className="relative hidden md:flex items-center">
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsSearchCategoryDropdownOpen(!isSearchCategoryDropdownOpen)}
                className="h-8 px-2.5 rounded-l-lg bg-[#09222e] border-y border-l border-cyan-500/35 text-cyan-300 text-xs font-semibold flex items-center gap-1 cursor-pointer hover:bg-cyan-900/50 whitespace-nowrap"
              >
                <span>{searchCategory === 'deer' ? '鹿只' : searchCategory === 'camera' ? '摄像机' : '圈舍'}</span>
                <ChevronDown className="w-3 h-3" />
              </button>

              {isSearchCategoryDropdownOpen && (
                <div className="absolute top-9 left-0 w-24 bg-[#09222e] border border-cyan-500/45 rounded-lg shadow-2xl z-50 text-xs py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchCategory('deer');
                      setIsSearchCategoryDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-cyan-800 text-slate-200 cursor-pointer"
                  >
                    鹿只耳标
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchCategory('camera');
                      setIsSearchCategoryDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-cyan-800 text-slate-200 cursor-pointer"
                  >
                    摄像机点位
                  </button>
                </div>
              )}
            </div>

            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder={searchCategory === 'camera' ? '输入CAM-01或区域...' : '输入001耳标号/鹿名...'}
              className="h-8 w-40 lg:w-48 bg-[#071822] border-y border-r border-cyan-500/35 rounded-r-lg px-2.5 pr-7 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-cyan-400 font-mono"
            />
            <button type="submit" className="absolute right-2 text-cyan-400 hover:text-cyan-200 cursor-pointer">
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* 中间：大屏标题与全景/精细视角切换 */}
        <div className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-auto">
          <h1 className="text-base lg:text-lg font-extrabold tracking-widest bg-gradient-to-r from-cyan-200 via-teal-100 to-cyan-300 bg-clip-text text-transparent whitespace-nowrap">
            南平庭春鹿业智慧驾驶舱
          </h1>
          <div className="flex items-center space-x-1 mt-0.5 bg-[#051722]/90 border border-cyan-500/35 p-0.5 rounded-lg">
            <button
              onClick={() => setViewMode('overview')}
              className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'overview'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-400 hover:text-cyan-200'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>鹿场全景</span>
            </button>
            <button
              onClick={() => setViewMode('detail')}
              className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'detail'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-400 hover:text-cyan-200'
              }`}
            >
              <MapPin className="w-3 h-3" />
              <span>鹿舍聚焦</span>
            </button>
          </div>
        </div>

        {/* 右侧：时钟、告警、数据显隐、全屏 */}
        <div className="flex items-center space-x-2.5 text-xs">
          <div className="hidden 2xl:flex items-center space-x-2 text-cyan-200 font-mono text-[11px] tabular-nums">
            <span>{currentTimeStr}</span>
            <div className="flex items-center space-x-1 pl-2 border-l border-cyan-500/30 text-amber-300 font-sans">
              <Sun className="w-3.5 h-3.5" />
              <span>22℃ 晴</span>
            </div>
          </div>

          <button
            onClick={() => {
              if (onOpenAlarmQuickModal) onOpenAlarmQuickModal();
              else onNavigateToManagement('alarm-records');
            }}
            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 border border-rose-400/70 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>待处置告警 ({pendingAlarms.length})</span>
          </button>

          <button
            onClick={() => {
              const allVisible = showLeftPanel && showRightPanel;
              setShowLeftPanel(!allVisible);
              setShowRightPanel(!allVisible);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            title="一键切换两侧数据面板显隐"
          >
            {showLeftPanel || showRightPanel ? (
              <>
                <EyeOff className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden lg:inline">纯图模式</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden lg:inline">显示面板</span>
              </>
            )}
          </button>

          <button
            onClick={toggleFullScreen}
            className="p-1.5 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/35 text-cyan-300 transition-colors cursor-pointer"
            title="全屏切换"
          >
            {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <div className="hidden xl:flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-cyan-950/60 border border-cyan-500/25 text-slate-200 whitespace-nowrap">
            <User className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-xs font-medium">鹿场管理员</span>
          </div>
        </div>
      </header>

      {/* ===================== 主体：全屏交互地图 + 左右侧数据面板 + 四宫格角窗 ===================== */}
      <div className="relative flex-1 w-full min-h-0">
        <AMapContainer
          deers={deers}
          houses={houses}
          devices={devices}
          alarms={alarms}
          cameras={cameras}
          baseStations={baseStations}
          passageConfig={passageConfig}
          passageStats={passageStats}
          selectedDeer={selectedDeer}
          onSelectDeer={onSelectDeer}
          onOpenCameraStream={(cam) => setActiveStreamCamera(cam)}
          onNavigateToPassageConfig={() => onNavigateToManagement('iot-other-devices')}
          viewMode={viewMode}
          onSwitchViewMode={setViewMode}
          isLeftPanelVisible={showLeftPanel}
        />

        {/* ===================== 左侧数据面板 ===================== */}
        <div
          className={`absolute top-4 left-4 bottom-4 w-[300px] z-30 flex flex-col space-y-3 pointer-events-auto overflow-y-auto pr-0.5 transition-all duration-300 ${
            showLeftPanel
              ? 'translate-x-0 opacity-100'
              : '-translate-x-[340px] opacity-0 pointer-events-none'
          }`}
        >
          {/* 卡片 1：通道识别器 — 今日外出鹿只 & 今日回栏鹿只（按后台时段去重统计） */}
          <div className="bg-[#081b26]/92 backdrop-blur-md rounded-xl border border-cyan-500/40 p-3.5 shadow-2xl">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-1.5">
                <ArrowRightLeft className="w-3.5 h-3.5 text-amber-400" />
                <h3 className="text-xs font-bold text-cyan-200">通道识别 · 今日外出与回栏</h3>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onNavigateToManagement('iot-other-devices')}
                  className="p-1 rounded text-slate-400 hover:text-amber-300 hover:bg-slate-800/70 cursor-pointer"
                  title="后台修改上午/傍晚统计时段"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setShowLeftPanel(false)}
                  className="p-1 rounded text-slate-400 hover:text-cyan-300 hover:bg-slate-800/70 cursor-pointer"
                  title="收起左侧面板"
                >
                  <PanelLeftClose className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono">
              {/* 上午时段：今日外出 */}
              <div className="bg-[#0b2332] border border-cyan-500/30 rounded-lg p-2.5">
                <div className="text-[11px] font-sans text-slate-300">今日外出鹿只</div>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl font-black text-cyan-300 tabular-nums">
                    {passageStats.morningUniqueCount}
                  </span>
                  <span className="text-[11px] text-slate-400 font-sans">头</span>
                </div>
                <div className="text-[10px] text-cyan-200/80 mt-1 tabular-nums">
                  上午 {passageConfig.morningStart}-{passageConfig.morningEnd}
                </div>
                <div className="text-[10px] text-slate-400 font-sans mt-0.5">
                  原始 {passageStats.morningRawCount}次 · 已去重
                </div>
              </div>

              {/* 傍晚时段：今日回栏 */}
              <div className="bg-[#0b2332] border border-emerald-500/30 rounded-lg p-2.5">
                <div className="text-[11px] font-sans text-slate-300">今日回栏鹿只</div>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-2xl font-black text-emerald-300 tabular-nums">
                    {passageStats.eveningUniqueCount}
                  </span>
                  <span className="text-[11px] text-slate-400 font-sans">头</span>
                </div>
                <div className="text-[10px] text-emerald-200/80 mt-1 tabular-nums">
                  傍晚 {passageConfig.eveningStart}-{passageConfig.eveningEnd}
                </div>
                <div className="text-[10px] text-slate-400 font-sans mt-0.5">
                  回栏率 {passageStats.returnRate}% · 余 {passageStats.notYetReturnedCount}头
                </div>
              </div>
            </div>

            {/* 现场测试过鹿与去重验证快捷按钮 */}
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px]">
              <button
                onClick={() => onSimulatePassageRead('morning', false)}
                className="flex-1 py-1 rounded-md bg-cyan-950/90 hover:bg-cyan-800/80 border border-cyan-500/35 text-cyan-200 cursor-pointer transition-colors"
              >
                + 模拟上午外出
              </button>
              <button
                onClick={() => onSimulatePassageRead('evening', false)}
                className="flex-1 py-1 rounded-md bg-emerald-950/90 hover:bg-emerald-800/80 border border-emerald-500/35 text-emerald-200 cursor-pointer transition-colors"
              >
                + 模拟傍晚回栏
              </button>
            </div>
          </div>

          {/* 卡片 2：定位基站 · 各鹿舍与后山实时定位统计（每小时整点感知） */}
          <div className="bg-[#081b26]/92 backdrop-blur-md rounded-xl border border-cyan-500/40 p-3.5 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-cyan-400" />
                <h3 className="text-xs font-bold text-cyan-200">定位基站 · 鹿舍与后山统计</h3>
              </div>
              <button
                onClick={handleHourlySyncClick}
                className="text-[10px] text-cyan-300 hover:text-white flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/35 cursor-pointer"
                title="模拟触发一次每小时整点基站感知同步"
              >
                <RefreshCw className={`w-3 h-3 ${hourlyRefreshing ? 'animate-spin' : ''}`} />
                <span className="font-mono">{lastSyncHour}</span>
              </button>
            </div>

            {/* 鹿场整体总数汇总 */}
            <div className="grid grid-cols-3 gap-1.5 mb-3 text-center font-mono">
              <div className="bg-[#0a2130] py-1.5 rounded-lg border border-cyan-500/20">
                <div className="text-base font-black text-white tabular-nums">{totalPerceived}</div>
                <div className="text-[10px] text-slate-400 font-sans">全场感知</div>
              </div>
              <div className="bg-[#0a2130] py-1.5 rounded-lg border border-cyan-500/20">
                <div className="text-base font-black text-cyan-300 tabular-nums">{totalInHouses}</div>
                <div className="text-[10px] text-slate-400 font-sans">鹿舍在栏</div>
              </div>
              <div className="bg-[#0a2130] py-1.5 rounded-lg border border-emerald-500/25">
                <div className="text-base font-black text-emerald-300 tabular-nums">{totalInMountain}</div>
                <div className="text-[10px] text-slate-400 font-sans">后山放牧</div>
              </div>
            </div>

            {/* 4栋鹿舍基站实时计数（船厂风：色块 + 数量） */}
            <div className="space-y-2 text-xs">
              <div className="text-[10px] text-slate-400">各鹿舍基站每小时感知数量</div>
              {houseStations.map((bs) => {
                const cap = bs.capacity || 60;
                const pct = Math.min(100, Math.round((bs.perceivedCount / cap) * 100));
                return (
                  <div key={bs.id} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-200 flex items-center gap-1.5">
                        <span className={`w-2.5 h-2.5 rounded-xs ${DOT_COLORS[bs.statusColor]}`} />
                        <span>{bs.shortLabel}</span>
                      </span>
                      <span className={`font-mono font-bold tabular-nums ${TEXT_COLORS[bs.statusColor]}`}>
                        {bs.perceivedCount} 头
                        <span className="text-[10px] text-slate-500 font-normal"> /{cap}</span>
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#0e2d3f] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${DOT_COLORS[bs.statusColor]}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 后山外围环山定位基站 */}
            <div className="mt-3 pt-2.5 border-t border-cyan-500/20">
              <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1.5">
                <span className="flex items-center gap-1">
                  <Mountain className="w-3 h-3 text-emerald-400" /> 后山外围基站 ({mountainStations.length}台)
                </span>
                <span className="font-mono text-emerald-300">合计 {totalInMountain} 头</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {mountainStations.map((bs) => (
                  <div
                    key={bs.id}
                    className="px-2 py-1 rounded-md bg-[#0a2130] border border-cyan-500/20 flex items-center justify-between text-[11px]"
                  >
                    <span className="flex items-center gap-1.5 text-slate-300 truncate">
                      <span className={`w-2 h-2 rounded-xs shrink-0 ${DOT_COLORS[bs.statusColor]}`} />
                      <span className="truncate">{bs.shortLabel}</span>
                    </span>
                    <span className={`font-mono font-bold tabular-nums ${TEXT_COLORS[bs.statusColor]}`}>
                      {bs.perceivedCount}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 左侧收起后的悬浮展开按钮 */}
        {!showLeftPanel && (
          <button
            onClick={() => setShowLeftPanel(true)}
            className="absolute top-4 left-4 z-30 bg-[#081b26]/95 hover:bg-[#0c2636] border border-cyan-500/50 text-cyan-200 px-3 py-2 rounded-xl shadow-2xl flex items-center gap-1.5 text-xs font-bold cursor-pointer backdrop-blur-md"
          >
            <PanelLeftOpen className="w-4 h-4 text-cyan-400" />
            <span>通道与基站数据</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
        )}

        {/* ===================== 右侧数据面板 ===================== */}
        <div
          className={`absolute top-4 right-4 bottom-4 w-[300px] z-30 flex flex-col space-y-3 pointer-events-auto overflow-y-auto pl-0.5 transition-all duration-300 ${
            showRightPanel
              ? 'translate-x-0 opacity-100'
              : 'translate-x-[340px] opacity-0 pointer-events-none'
          }`}
        >
          {/* 卡片 1：全场摄像机快速调阅 */}
          <div className="bg-[#081b26]/92 backdrop-blur-md rounded-xl border border-cyan-500/40 p-3.5 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-indigo-400" />
                <h3 className="text-xs font-bold text-cyan-200">鹿场视频监控点 ({cameras.length}路)</h3>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onNavigateToManagement('iot-video-devices')}
                  className="text-[10px] text-cyan-300 hover:text-white cursor-pointer"
                >
                  四宫格配置 &gt;
                </button>
                <button
                  onClick={() => setShowRightPanel(false)}
                  className="p-1 rounded text-slate-400 hover:text-cyan-300 hover:bg-slate-800/70 cursor-pointer"
                  title="收起右侧面板"
                >
                  <PanelRightClose className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-1 max-h-40 overflow-y-auto pr-1 text-[11px]">
              {cameras.map((cam) => {
                const quadIdx = quadConfig.cameraIds.indexOf(cam.id);
                return (
                  <button
                    key={cam.id}
                    onClick={() => setActiveStreamCamera(cam)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0a2130] hover:bg-cyan-900/45 border border-cyan-500/20 hover:border-cyan-400/50 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-indigo-300 font-bold text-[10px]">{cam.id}</span>
                        <span className="text-slate-100 truncate">{cam.name}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{cam.locationDesc}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {quadIdx !== -1 && (
                        <span className="text-[9px] font-mono text-cyan-300">格{quadIdx + 1}</span>
                      )}
                      <Play className="w-3 h-3 text-cyan-400" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 卡片 2：实时告警信息 */}
          <div className="bg-[#081b26]/92 backdrop-blur-md rounded-xl border border-cyan-500/40 p-3.5 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-rose-400" />
                <h3 className="text-xs font-bold text-rose-300">实时预警联动</h3>
              </div>
              <button
                onClick={() => onNavigateToManagement('alarm-feedback')}
                className="text-[10px] text-cyan-300 hover:text-white cursor-pointer"
              >
                全部记录 &gt;
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono bg-[#0a2130] px-2.5 py-1.5 rounded-lg border border-cyan-500/20 mb-2 tabular-nums">
              <span className="text-slate-300">共 {alarms.length} 起</span>
              <span className="text-rose-400">待处置 {pendingAlarms.length}</span>
              <span className="text-emerald-400">已闭环 {resolvedAlarms.length}</span>
            </div>

            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5 text-xs">
              {alarms.slice(0, 4).map((alm) => {
                const isResolved = alm.status === 'resolved';
                return (
                  <div
                    key={alm.id}
                    className="p-2 rounded-lg bg-[#0a202d] border border-cyan-500/20 space-y-1"
                  >
                    <div className="flex justify-between items-center text-[10px]">
                      <span className={isResolved ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                        {isResolved ? '已处理' : '待处置'} · {alm.occurredTime}
                      </span>
                      <span className="text-slate-400 truncate max-w-[115px]">{alm.houseName}</span>
                    </div>
                    <div className="text-[11px] text-slate-200 font-medium truncate">{alm.title}</div>
                    {!isResolved && (
                      <div className="flex justify-end pt-0.5">
                        <button
                          onClick={() => onResolveAlarm(alm.id)}
                          className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-semibold cursor-pointer"
                        >
                          立即闭环
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 卡片 3：物联感知设备总览 */}
          <div className="bg-[#081b26]/92 backdrop-blur-md rounded-xl border border-cyan-500/40 p-3.5 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-cyan-400" />
                <h3 className="text-xs font-bold text-cyan-200">全场感知终端状态</h3>
              </div>
              <span className="text-[10px] font-mono text-emerald-300 tabular-nums">
                在线 {onlineDeviceCount}/{devices.length}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
              <div className="bg-[#0a2130] px-2.5 py-2 rounded-lg border border-cyan-500/20 flex justify-between items-center">
                <span className="font-sans text-slate-300">高清摄像机</span>
                <strong className="text-indigo-300 tabular-nums">{cameras.length} 路</strong>
              </div>
              <div className="bg-[#0a2130] px-2.5 py-2 rounded-lg border border-cyan-500/20 flex justify-between items-center">
                <span className="font-sans text-slate-300">定位基站</span>
                <strong className="text-cyan-300 tabular-nums">{baseStations.length} 台</strong>
              </div>
              <div className="bg-[#0a2130] px-2.5 py-2 rounded-lg border border-cyan-500/20 flex justify-between items-center">
                <span className="font-sans text-slate-300">通道读卡器</span>
                <strong className="text-amber-300 tabular-nums">1 套</strong>
              </div>
              <div className="bg-[#0a2130] px-2.5 py-2 rounded-lg border border-cyan-500/20 flex justify-between items-center">
                <span className="font-sans text-slate-300">测温耳标</span>
                <strong className="text-emerald-300 tabular-nums">{deers.length} 枚</strong>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧收起后的悬浮展开按钮 */}
        {!showRightPanel && (
          <button
            onClick={() => setShowRightPanel(true)}
            className="absolute top-4 right-4 z-30 bg-[#081b26]/95 hover:bg-[#0c2636] border border-cyan-500/50 text-cyan-200 px-3 py-2 rounded-xl shadow-2xl flex items-center gap-1.5 text-xs font-bold cursor-pointer backdrop-blur-md"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-slate-400" />
            <span>监控与告警</span>
            <PanelRightOpen className="w-4 h-4 text-cyan-400" />
          </button>
        )}

        {/* ===================== 大屏任意四角可停靠：四宫格实时视频监控浮窗 ===================== */}
        <QuadCameraOverlay
          cameras={cameras}
          quadConfig={quadConfig}
          showLeftPanel={showLeftPanel}
          showRightPanel={showRightPanel}
          onChangeCorner={handleCornerChange}
          onToggleVisible={(visible) => onUpdateQuadConfig({ ...quadConfig, visible })}
          onOpenCameraStream={(cam) => setActiveStreamCamera(cam)}
          onNavigateToConfig={() => onNavigateToManagement('iot-video-devices')}
        />
      </div>

      {/* ===================== 点击地图摄像机/四宫格打开的实时视频流弹窗 ===================== */}
      <CameraStreamModal
        camera={activeStreamCamera}
        allCameras={cameras}
        quadConfig={quadConfig}
        onClose={() => setActiveStreamCamera(null)}
        onSelectCamera={(cam) => setActiveStreamCamera(cam)}
        onAssignToQuadSlot={handleAssignToQuadSlot}
      />
    </div>
  );
};
