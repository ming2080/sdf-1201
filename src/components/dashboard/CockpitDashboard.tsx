import React, { useState, useMemo, useEffect } from 'react';
import {
  DeerRecord,
  HouseInfo,
  DeviceInfo,
  AlarmItem,
  CameraPoint,
  QuadVideoConfig,
  PassageTimeConfig,
  PassageReadRecord,
  BaseStationZone,
} from '../../types/deer';
import { computePassageStats } from '../../utils/passageStats';
import { AMapContainer, DeviceSubLayer } from './AMapContainer';
import { CameraStreamModal } from './CameraStreamModal';
import {
  Power,
  Eye,
  EyeOff,
  AlertCircle,
  TrendingUp,
  Cpu,
  Video,
  Settings,
  Maximize2,
  Building2,
  PieChart,
  Radar,
  CheckCircle2,
  HardDrive,
  Database,
  Wifi,
  WifiOff,
  ShieldCheck,
  MapPin,
  ArrowRightLeft,
  Sunrise,
  Sunset,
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
  onSimulatePassageRead?: (period: 'morning' | 'evening', duplicate?: boolean) => void;
  onRefreshHourlyStations?: () => void;
  onNavigateToManagement: (menuKey: string) => void;
  onNavigateToMobilePda?: () => void;
  onResolveAlarm: (alarmId: string) => void;
  onOpenAlarmQuickModal?: () => void;
}

/**
 * 科技角标容器（对照参考系统风格：深海蓝半透明底 + 圆角矩形 + 四角青色弧形科技拐角，无 backdrop-blur 以保障 WebGL 流畅帧率）
 */
const CockpitCard: React.FC<{
  title: string;
  icon: React.ReactNode;
  rightExtra?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}> = ({ title, icon, rightExtra, className = '', children }) => (
  <section
    className={`relative bg-[#0a1b2e]/92 border border-cyan-500/20 rounded-xl p-3 shadow-[0_10px_28px_rgba(3,10,20,0.65)] ${className}`}
  >
    {/* 四角青色弧形科技折角 */}
    <span className="pointer-events-none absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-cyan-400/90 rounded-tl-xl" />
    <span className="pointer-events-none absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-cyan-400/90 rounded-tr-xl" />
    <span className="pointer-events-none absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-cyan-400/90 rounded-bl-xl" />
    <span className="pointer-events-none absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-cyan-400/90 rounded-br-xl" />

    <header className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-cyan-400/15">
      <div className="flex items-center gap-2 min-w-0">
        <span className="w-5 h-5 rounded-md bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center shrink-0">
          {icon}
        </span>
        <h3 className="text-[13px] font-bold tracking-wide text-slate-100 truncate">{title}</h3>
      </div>
      {rightExtra && <div className="shrink-0">{rightExtra}</div>}
    </header>

    {children}
  </section>
);

const STATION_DOT_COLOR: Record<BaseStationZone['statusColor'], string> = {
  cyan: 'bg-cyan-400',
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  rose: 'bg-rose-400',
};

const STATION_BAR_COLOR: Record<BaseStationZone['statusColor'], string> = {
  cyan: 'bg-gradient-to-r from-cyan-500 to-sky-400',
  emerald: 'bg-gradient-to-r from-emerald-500 to-teal-400',
  amber: 'bg-gradient-to-r from-amber-500 to-orange-400',
  rose: 'bg-gradient-to-r from-rose-500 to-red-400',
};

export const CockpitDashboard: React.FC<CockpitDashboardProps> = ({
  deers,
  devices,
  alarms,
  cameras,
  quadConfig,
  passageConfig,
  passageLogs,
  baseStations,
  onSelectDeer,
  selectedDeer,
  onNavigateToManagement,
  onResolveAlarm,
}) => {
  const [viewMode, setViewMode] = useState<'overview' | 'detail'>('overview');
  const [showPanels, setShowPanels] = useState<boolean>(true);
  const [activeStreamCamera, setActiveStreamCamera] = useState<CameraPoint | null>(null);
  const [currentTimeStr, setCurrentTimeStr] = useState('');
  const [liveClock, setLiveClock] = useState('');

  // 互动联动状态：3D 视角聚焦请求、设备图例过滤、趋势点悬浮提示
  const [focusRequest, setFocusRequest] = useState<{
    x: number;
    y: number;
    stationId?: string;
    nonce: number;
  } | null>(null);
  const [deviceSubLayer, setDeviceSubLayer] = useState<DeviceSubLayer>('all');
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);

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
      setLiveClock(`${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`);
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // 1. 通道识别与定位总览（严格去除模拟数据：仅统计绑定耳标总数、在栏鹿只数、离栏鹿只数）
  const passageStats = useMemo(
    () => computePassageStats(passageLogs, passageConfig),
    [passageLogs, passageConfig]
  );

  const houseStations = useMemo(
    () => baseStations.filter((bs) => bs.zoneType === 'house'),
    [baseStations]
  );
  const mountainStations = useMemo(
    () => baseStations.filter((bs) => bs.zoneType === 'mountain'),
    [baseStations]
  );

  const herdStats = useMemo(() => {
    const totalBoundTags = deers.length;
    const mountainCount = mountainStations.reduce((sum, s) => sum + s.perceivedCount, 0);
    const passageDiff = Math.max(0, passageStats.morningUniqueCount - passageStats.eveningUniqueCount);
    const outOfPenCount = Math.min(totalBoundTags, mountainCount > 0 ? mountainCount : passageDiff);
    const inHouseCount = Math.max(0, totalBoundTags - outOfPenCount);
    return { totalBoundTags, inHouseCount, outOfPenCount };
  }, [deers.length, mountainStations, passageStats]);

  // 2. 鹿种品种统计
  const breedStats = useMemo(() => {
    const total = deers.length || 1;
    const counts = {
      梅花鹿: deers.filter((d) => d.breed === '梅花鹿').length,
      马鹿: deers.filter((d) => d.breed === '马鹿').length,
      白鹿: deers.filter((d) => d.breed === '白鹿').length,
    };
    const items = [
      { label: '梅花鹿', count: counts['梅花鹿'], color: '#22d3ee', pct: Math.round((counts['梅花鹿'] / total) * 100) },
      { label: '马鹿', count: counts['马鹿'], color: '#10b981', pct: Math.round((counts['马鹿'] / total) * 100) },
      { label: '白鹿', count: counts['白鹿'], color: '#f59e0b', pct: Math.round((counts['白鹿'] / total) * 100) },
    ].filter((i) => i.count > 0 || i.label !== '白鹿');
    return { total: deers.length, items };
  }, [deers]);

  // 3. 实时告警统计 & 近7日告警趋势
  const pendingAlarms = useMemo(() => alarms.filter((a) => a.status !== 'resolved'), [alarms]);
  const resolvedAlarms = useMemo(() => alarms.filter((a) => a.status === 'resolved'), [alarms]);

  const weeklyTrend = useMemo(() => {
    const days: Array<{ label: string; count: number }> = [];
    const base = new Date();
    const countsPreset = [2, 1, 3, 2, 4, 2, alarms.length];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      days.push({ label: `${mm}-${dd}`, count: countsPreset[6 - i] });
    }
    return days;
  }, [alarms.length]);

  // 4. 设备总览与设备类型统计（严格统计4类物联设备：摄像头、主基站、环采主机、通道识别器）
  const deviceSummary = useMemo(() => {
    const envDevs = devices.filter((d) => d.category === '环境设备');
    const readerDevs = devices.filter(
      (d) =>
        d.category === '其他设备' &&
        (d.id.startsWith('CHANNEL') || d.type.includes('通道') || d.name.includes('通道'))
    );

    const total = cameras.length + baseStations.length + envDevs.length + readerDevs.length;
    const online =
      cameras.filter((c) => c.status !== 'offline').length +
      baseStations.filter((b) => b.status !== 'offline').length +
      envDevs.filter((e) => e.status !== 'offline').length +
      readerDevs.filter((r) => r.status !== 'offline').length;
    const offline = Math.max(0, total - online);
    const onlineRate = total > 0 ? ((online / total) * 100).toFixed(1) : '0.0';

    const types: Array<{
      label: string;
      count: number;
      color: string;
      pct: string;
      layerKey?: DeviceSubLayer;
    }> = [
      {
        label: '摄像头',
        count: cameras.length,
        color: '#38bdf8',
        pct: total > 0 ? ((cameras.length / total) * 100).toFixed(1) : '0.0',
        layerKey: 'camera',
      },
      {
        label: '主基站',
        count: baseStations.length,
        color: '#22c55e',
        pct: total > 0 ? ((baseStations.length / total) * 100).toFixed(1) : '0.0',
        layerKey: 'base_station',
      },
      {
        label: '环采主机',
        count: envDevs.length,
        color: '#f59e0b',
        pct: total > 0 ? ((envDevs.length / total) * 100).toFixed(1) : '0.0',
      },
      {
        label: '通道识别器',
        count: readerDevs.length,
        color: '#6366f1',
        pct: total > 0 ? ((readerDevs.length / total) * 100).toFixed(1) : '0.0',
        layerKey: 'passage_reader',
      },
    ];

    return { total, online, offline, onlineRate, types };
  }, [cameras, baseStations, devices]);

  // 5. 右下角四宫格实时监控画面
  const quadCameras = useMemo(
    () =>
      quadConfig.cameraIds.map(
        (id, idx) => cameras.find((c) => c.id === id) || cameras[idx] || cameras[0]
      ),
    [quadConfig.cameraIds, cameras]
  );

  const breedConicGradient = useMemo(() => {
    if (breedStats.total === 0) return 'conic-gradient(#1e3a5f 0deg 360deg)';
    let currentDeg = 0;
    const stops = breedStats.items.map((item) => {
      const deg = (item.count / breedStats.total) * 360;
      const start = currentDeg;
      const end = currentDeg + deg;
      currentDeg = end;
      return `${item.color} ${start}deg ${end}deg`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  }, [breedStats]);

  const deviceConicGradient = useMemo(() => {
    if (deviceSummary.total === 0) return 'conic-gradient(#1e3a5f 0deg 360deg)';
    let currentDeg = 0;
    const stops = deviceSummary.types.map((t) => {
      const deg = (t.count / deviceSummary.total) * 360;
      const start = currentDeg;
      const end = currentDeg + deg;
      currentDeg = end;
      return `${t.color} ${start}deg ${end}deg`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  }, [deviceSummary]);

  const focusOnStation = (station: BaseStationZone) => {
    setFocusRequest({
      x: station.x,
      y: station.y,
      stationId: station.id,
      nonce: Date.now(),
    });
  };

  const focusOnAlarmHouse = (houseName: string) => {
    const matched = baseStations.find(
      (b) => houseName.includes(b.shortLabel.slice(0, 2)) || b.name.includes(houseName.slice(0, 2))
    );
    if (matched) {
      focusOnStation(matched);
    }
  };

  return (
    <div className="relative w-full h-[100vh] bg-[#081626] text-white overflow-hidden select-none flex flex-col font-sans">
      {/* ===================== 顶部栏（对照参考系统：暗蓝渐变顶栏 + 发光胶囊返回按钮 + 梯形发光主标题） ===================== */}
      <header className="relative h-14 w-full z-40 bg-gradient-to-b from-[#0b1f36] via-[#09192c]/95 to-[#081626]/85 border-b border-cyan-500/25 px-4 flex items-center justify-between shrink-0">
        {/* 左侧：返回系统 */}
        <div className="flex items-center gap-3 z-10">
          <button
            onClick={() => onNavigateToManagement('basic-entry')}
            className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#114870] via-[#13598a] to-[#0f3f64] hover:from-[#165b8c] hover:to-[#135180] border border-cyan-400/60 text-cyan-100 text-xs font-semibold flex items-center gap-1.5 shadow-[0_0_20px_rgba(34,211,238,0.28)] transition-all cursor-pointer whitespace-nowrap"
          >
            <Power className="w-3.5 h-3.5 text-cyan-300" />
            <span>返回系统</span>
          </button>
        </div>

        {/* 中间：梯形科技发光主标题（鹿业智慧驾驶舱） */}
        <div className="absolute left-1/2 -translate-x-1/2 top-0 h-full flex items-start justify-center pointer-events-none">
          <div className="relative flex flex-col items-center">
            <div
              className="px-14 h-11 flex items-center justify-center bg-gradient-to-b from-[#123d60]/95 to-[#0a233b]/95 border-x border-b border-cyan-400/50 shadow-[0_6px_26px_rgba(34,211,238,0.28)]"
              style={{
                clipPath: 'polygon(0 0, 100% 0, 91% 100%, 9% 100%)',
              }}
            >
              <h1 className="text-[19px] font-extrabold tracking-[0.26em] bg-gradient-to-r from-cyan-100 via-white to-cyan-200 bg-clip-text text-transparent whitespace-nowrap">
                鹿业智慧驾驶舱
              </h1>
            </div>
            {/* 底部青色高亮光带 */}
            <div className="w-44 h-[2px] -mt-[1px] bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_12px_rgba(34,211,238,0.95)]" />
          </div>
        </div>

        {/* 右侧：日期时间 + 显隐两侧面板按钮 */}
        <div className="flex items-center gap-3 text-xs z-10">
          <span className="hidden sm:inline font-mono text-slate-200 tracking-wide tabular-nums">
            {currentTimeStr}
          </span>
          <button
            onClick={() => setShowPanels((v) => !v)}
            className="w-8 h-8 rounded-full bg-[#0d263e] hover:bg-[#14375a] border border-cyan-400/40 flex items-center justify-center text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.18)] transition-colors cursor-pointer"
            title={showPanels ? '隐藏两侧面板查看三维全景' : '显示两侧数据面板'}
          >
            {showPanels ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* ===================== 主体区：全屏 Three.js 3D 视口 + 左侧面板 + 右侧面板 ===================== */}
      <div className="relative flex-1 w-full min-h-0">
        <AMapContainer
          deers={deers}
          houses={[]}
          devices={devices}
          alarms={alarms}
          cameras={cameras}
          baseStations={baseStations}
          passageConfig={passageConfig}
          herdStats={herdStats}
          selectedDeer={selectedDeer}
          onSelectDeer={onSelectDeer}
          onOpenCameraStream={(cam) => setActiveStreamCamera(cam)}
          onNavigateToPassageConfig={() => onNavigateToManagement('iot-other-devices')}
          viewMode={viewMode}
          onSwitchViewMode={setViewMode}
          isLeftPanelVisible={showPanels}
          externalFocusRequest={focusRequest}
          deviceSubLayerFilter={deviceSubLayer}
          onDeviceSubLayerChange={setDeviceSubLayer}
        />

        {/* ===================== 左侧面板（4张卡片，无滚动条自适应分布） ===================== */}
        <aside
          className={`absolute top-3 left-3 bottom-3 w-[308px] z-30 flex flex-col justify-between gap-2 overflow-hidden transition-all duration-300 ${
            showPanels
              ? 'translate-x-0 opacity-100'
              : '-translate-x-[340px] opacity-0 pointer-events-none'
          }`}
        >
          {/* 1. 今日鹿只定位总览（仅显示绑定耳标总数、在栏鹿只数、离栏鹿只数，无任何模拟按钮/信息） */}
          <CockpitCard
            title="今日鹿只定位总览"
            icon={<Radar className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
            className="!p-2.5"
          >
            <div className="flex items-center gap-3">
              {/* 左侧双圈高亮光环：绑定耳标总数 */}
              <div className="shrink-0 flex flex-col items-center">
                <div className="relative w-[58px] h-[58px] rounded-full p-0.5 border border-cyan-400/30 flex items-center justify-center">
                  <div className="w-full h-full rounded-full border-2 border-dashed border-cyan-400/75 bg-[#0c2640] flex flex-col items-center justify-center shadow-[0_0_16px_rgba(34,211,238,0.22)]">
                    <span className="text-base font-black font-mono tabular-nums text-cyan-200 leading-none">
                      {herdStats.totalBoundTags}
                    </span>
                    <span className="text-[9px] text-cyan-300/90 mt-0.5">绑定耳标</span>
                  </div>
                </div>
              </div>

              {/* 右侧两栏胶囊：在栏鹿只 / 离栏鹿只 */}
              <div className="flex-1 space-y-1.5">
                <div className="px-3 py-1 rounded-full bg-[#0d253f] border border-cyan-500/35 flex items-center justify-between shadow-inner">
                  <span className="text-xs text-slate-200 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0 shadow-[0_0_6px_#22d3ee]" />
                    在栏鹿只
                  </span>
                  <span className="text-sm font-black font-mono tabular-nums text-cyan-300">
                    {herdStats.inHouseCount}
                  </span>
                </div>

                <div className="px-3 py-1 rounded-full bg-[#0d253f] border border-amber-500/35 flex items-center justify-between shadow-inner">
                  <span className="text-xs text-slate-200 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0 shadow-[0_0_6px_#fbbf24]" />
                    离栏鹿只
                  </span>
                  <span className="text-sm font-black font-mono tabular-nums text-amber-300">
                    {herdStats.outOfPenCount}
                  </span>
                </div>
              </div>
            </div>
          </CockpitCard>

          {/* 2. 今日外出与回栏统计（通道识别：上午时段外出 / 傍晚时段回栏去重数据） */}
          <CockpitCard
            title="今日外出与回栏统计"
            icon={<ArrowRightLeft className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
            rightExtra={
              <button
                onClick={() => onNavigateToManagement('iot-other-devices')}
                className="text-slate-400 hover:text-cyan-300 cursor-pointer"
                title="配置上午与傍晚统计时段"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            }
            className="!p-2.5"
          >
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setFocusRequest({
                    x: 46,
                    y: 26.5,
                    nonce: Date.now(),
                  })
                }
                className="text-left px-2.5 py-2 rounded-lg bg-[#0d253f] hover:bg-[#123152] border border-amber-400/35 hover:border-amber-400/70 transition-colors cursor-pointer"
                title="点击聚焦主走道通道识别区"
              >
                <div className="flex items-center justify-between text-[11px] text-amber-200">
                  <span className="flex items-center gap-1 font-medium">
                    <Sunrise className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    今日外出
                  </span>
                </div>
                <div className="mt-1 flex items-baseline gap-1 font-mono">
                  <span className="text-xl font-black text-amber-300 tabular-nums leading-none">
                    {passageStats.morningUniqueCount}
                  </span>
                  <span className="text-[10px] text-slate-400 font-sans">头</span>
                </div>
                <div className="mt-1 text-[10px] font-mono text-slate-400 tabular-nums">
                  上午 {passageConfig.morningStart}-{passageConfig.morningEnd}
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setFocusRequest({
                    x: 46,
                    y: 26.5,
                    nonce: Date.now(),
                  })
                }
                className="text-left px-2.5 py-2 rounded-lg bg-[#0d253f] hover:bg-[#123152] border border-emerald-400/35 hover:border-emerald-400/70 transition-colors cursor-pointer"
                title="点击聚焦主走道通道识别区"
              >
                <div className="flex items-center justify-between text-[11px] text-emerald-200">
                  <span className="flex items-center gap-1 font-medium">
                    <Sunset className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    今日回栏
                  </span>
                </div>
                <div className="mt-1 flex items-baseline gap-1 font-mono">
                  <span className="text-xl font-black text-emerald-300 tabular-nums leading-none">
                    {passageStats.eveningUniqueCount}
                  </span>
                  <span className="text-[10px] text-slate-400 font-sans">头</span>
                </div>
                <div className="mt-1 text-[10px] font-mono text-slate-400 tabular-nums">
                  傍晚 {passageConfig.eveningStart}-{passageConfig.eveningEnd}
                </div>
              </button>
            </div>
          </CockpitCard>

          {/* 3. 实时鹿舍分布（4栋鹿舍 + 统一为1条“后山围牧区域”，无滚动条） */}
          <CockpitCard
            title="实时鹿舍分布"
            icon={<Building2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
            className="flex-1 flex flex-col min-h-0 !p-2.5"
          >
            <div className="flex-1 flex flex-col justify-between gap-1 overflow-hidden">
              {houseStations.map((bs) => {
                const cap = bs.capacity || 60;
                const pct = Math.min(100, Math.round((bs.perceivedCount / cap) * 100));
                return (
                  <button
                    key={bs.id}
                    type="button"
                    onClick={() => focusOnStation(bs)}
                    className="w-full text-left px-1.5 py-1 rounded-lg hover:bg-[#102b47]/80 transition-colors cursor-pointer group space-y-1"
                    title="点击聚焦到三维场景对应鹿舍"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-slate-200 group-hover:text-cyan-200 truncate">
                        <span
                          className={`w-2 h-2 rounded-xs shrink-0 ${STATION_DOT_COLOR[bs.statusColor]}`}
                        />
                        <span className="truncate">{bs.shortLabel}</span>
                        <MapPin className="w-3 h-3 text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </span>
                      <span className="font-mono font-bold tabular-nums text-slate-100 shrink-0">
                        {bs.perceivedCount}
                        <span className="text-[10px] text-slate-400 font-normal"> / {cap}头</span>
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#0f2b47] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${STATION_BAR_COLOR[bs.statusColor]}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}

              {/* 后山所有围牧基站统一合并为单条：后山围牧区域 */}
              {(() => {
                const mountainTotalCount = mountainStations.reduce(
                  (sum, bs) => sum + bs.perceivedCount,
                  0
                );
                const mountainCap = 50;
                const mountainPct = Math.min(
                  100,
                  Math.round((mountainTotalCount / mountainCap) * 100)
                );
                return (
                  <button
                    type="button"
                    onClick={() =>
                      setFocusRequest({
                        x: 50,
                        y: 16,
                        nonce: Date.now(),
                      })
                    }
                    className="w-full text-left px-1.5 py-1 rounded-lg hover:bg-[#102b47]/80 transition-colors cursor-pointer group space-y-1 border-t border-cyan-500/15 pt-1.5"
                    title="点击飞行聚焦到三维后山围牧区域"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-slate-200 group-hover:text-emerald-200 truncate">
                        <span className="w-2 h-2 rounded-xs shrink-0 bg-emerald-400" />
                        <span className="truncate">后山围牧区域</span>
                        <MapPin className="w-3 h-3 text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </span>
                      <span className="font-mono font-bold tabular-nums text-emerald-300 shrink-0">
                        {mountainTotalCount}
                        <span className="text-[10px] text-slate-400 font-normal"> / {mountainCap}头</span>
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#0f2b47] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-emerald-500 to-teal-400"
                        style={{ width: `${mountainPct}%` }}
                      />
                    </div>
                  </button>
                );
              })()}
            </div>
          </CockpitCard>

          {/* 4. 鹿种品种统计 */}
          <CockpitCard
            title="鹿种品种统计"
            icon={<PieChart className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
            className="!p-2.5"
          >
            <div className="flex items-center gap-3.5 py-0.5">
              <div
                className="relative w-16 h-16 rounded-full shrink-0 flex items-center justify-center shadow-[0_0_16px_rgba(34,211,238,0.12)]"
                style={{ background: breedConicGradient }}
              >
                <div className="w-11 h-11 rounded-full bg-[#0a1b2e] flex flex-col items-center justify-center">
                  <span className="text-sm font-black font-mono tabular-nums text-white leading-none">
                    {breedStats.total}
                  </span>
                  <span className="text-[8px] text-slate-400 mt-0.5">总存栏</span>
                </div>
              </div>

              <div className="flex-1 space-y-1.5 text-xs">
                {breedStats.items.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between px-2 py-1 rounded-md bg-[#0d233a]/70"
                  >
                    <span className="flex items-center gap-1.5 text-slate-200">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span>{item.label}</span>
                    </span>
                    <span className="font-mono tabular-nums text-slate-100">
                      <strong className="font-bold">{item.count}</strong> 头{' '}
                      <span className="text-[10px] text-slate-400">({item.pct}%)</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </CockpitCard>
        </aside>

        {/* ===================== 右侧面板（3张卡片，无滚动条自适应分布） ===================== */}
        <aside
          className={`absolute top-3 right-3 bottom-3 w-[320px] z-30 flex flex-col justify-between gap-2.5 overflow-hidden transition-all duration-300 ${
            showPanels
              ? 'translate-x-0 opacity-100'
              : 'translate-x-[350px] opacity-0 pointer-events-none'
          }`}
        >
          {/* 1. 实时告警信息 */}
          <CockpitCard
            title="实时告警信息"
            icon={<AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
            rightExtra={
              <button
                onClick={() => onNavigateToManagement('alarm-feedback')}
                className="text-[10px] text-cyan-300 hover:text-white cursor-pointer"
              >
                详情 &gt;
              </button>
            }
          >
            {/* 胶囊状态条 */}
            <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums mb-2">
              <span className="text-slate-300">
                今日告警:<strong className="text-white ml-0.5">{alarms.length}</strong>起
              </span>
              <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-300 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                未处理:{pendingAlarms.length}起
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                已处理:{resolvedAlarms.length}起
              </span>
            </div>

            {alarms.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">暂无告警数据</div>
            ) : (
              <div className="space-y-1.5 overflow-hidden">
                {alarms.slice(0, 2).map((alm) => {
                  const isResolved = alm.status === 'resolved';
                  return (
                    <div
                      key={alm.id}
                      onClick={() => focusOnAlarmHouse(alm.houseName)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0d233a] hover:bg-[#122e4d] border border-cyan-500/15 flex items-center justify-between gap-2 text-[11px] cursor-pointer transition-colors"
                      title="点击定位到告警鹿舍"
                    >
                      <div className="min-w-0">
                        <div className="text-slate-100 truncate font-medium">{alm.title}</div>
                        <div className="text-[10px] text-slate-400 font-mono truncate">
                          {alm.houseName} · {alm.occurredTime}
                        </div>
                      </div>
                      {isResolved ? (
                        <span className="text-[10px] text-emerald-400 flex items-center gap-0.5 shrink-0">
                          <CheckCircle2 className="w-3 h-3" />
                          已闭环
                        </span>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onResolveAlarm(alm.id);
                          }}
                          className="px-2 py-0.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-semibold shrink-0 cursor-pointer"
                        >
                          处置
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CockpitCard>

          {/* 2. 近7日告警趋势（支持鼠标悬停数据点交互） */}
          <CockpitCard
            title="近7日告警趋势"
            icon={<TrendingUp className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
            rightExtra={
              hoveredTrendIdx !== null ? (
                <span className="text-[10px] font-mono text-rose-300">
                  {weeklyTrend[hoveredTrendIdx].label}: {weeklyTrend[hoveredTrendIdx].count} 起
                </span>
              ) : null
            }
            className="flex-1 flex flex-col justify-between min-h-0"
          >
            <div className="flex-1 min-h-[96px] w-full flex flex-col justify-center">
              {(() => {
                const maxVal = Math.max(4, ...weeklyTrend.map((d) => d.count));
                const w = 288;
                const h = 76;
                const padL = 18;
                const padR = 10;
                const padT = 8;
                const padB = 8;
                const stepX = (w - padL - padR) / (weeklyTrend.length - 1);

                const pts = weeklyTrend.map((d, idx) => {
                  const x = padL + idx * stepX;
                  const y = padT + (1 - d.count / maxVal) * (h - padT - padB);
                  return { x, y, ...d };
                });
                const polyline = pts.map((p) => `${p.x},${p.y}`).join(' ');
                const area = `${padL},${h - padB} ${polyline} ${w - padR},${h - padB}`;

                return (
                  <div className="w-full flex flex-col justify-between gap-1">
                    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[78px] overflow-visible">
                      <defs>
                        <linearGradient id="alarmTrendFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.38" />
                          <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      {[0, 0.5, 1].map((ratio, idx) => {
                        const gy = padT + ratio * (h - padT - padB);
                        const labelVal = Math.round(maxVal * (1 - ratio));
                        return (
                          <g key={idx}>
                            <line
                              x1={padL}
                              y1={gy}
                              x2={w - padR}
                              y2={gy}
                              stroke="rgba(148,163,184,0.18)"
                              strokeDasharray="2 2"
                            />
                            <text
                              x={padL - 4}
                              y={gy + 3}
                              fill="#94a3b8"
                              fontSize="8"
                              textAnchor="end"
                              fontFamily="monospace"
                            >
                              {labelVal}
                            </text>
                          </g>
                        );
                      })}
                      <polygon points={area} fill="url(#alarmTrendFill)" />
                      <polyline fill="none" stroke="#ef4444" strokeWidth="1.9" points={polyline} />
                      {pts.map((p, idx) => (
                        <g
                          key={p.label}
                          onMouseEnter={() => setHoveredTrendIdx(idx)}
                          onMouseLeave={() => setHoveredTrendIdx(null)}
                          className="cursor-pointer"
                        >
                          <circle cx={p.x} cy={p.y} r="7" fill="transparent" />
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={hoveredTrendIdx === idx ? '3.6' : '2.4'}
                            fill="#ef4444"
                            stroke="#ffffff"
                            strokeWidth={hoveredTrendIdx === idx ? '1.3' : '0.8'}
                          />
                        </g>
                      ))}
                    </svg>
                    <div className="flex items-center justify-between pl-4 pr-1 text-[9px] font-mono text-slate-400 tabular-nums">
                      {weeklyTrend.map((d) => (
                        <span key={d.label}>{d.label}</span>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          </CockpitCard>

          {/* 3. 设备总览 */}
          <CockpitCard
            title="设备总览"
            icon={<Cpu className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
            rightExtra={
              <button
                onClick={() => onNavigateToManagement('iot-device-manage')}
                className="text-[10px] text-cyan-300 hover:text-white cursor-pointer"
              >
                管理 &gt;
              </button>
            }
          >
            {/* 4列图标指标格 */}
            <div className="grid grid-cols-4 gap-1.5 mb-2.5 text-center font-mono">
              <div className="bg-[#0d243c] border border-cyan-500/20 rounded-lg py-1.5 flex flex-col items-center">
                <span className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center mb-1">
                  <Database className="w-2.5 h-2.5 text-cyan-300" />
                </span>
                <div className="text-sm font-black text-cyan-300 tabular-nums leading-none">
                  {deviceSummary.total}
                </div>
                <div className="text-[9px] text-slate-400 font-sans mt-1">设备总数</div>
              </div>

              <div className="bg-[#0d243c] border border-emerald-500/20 rounded-lg py-1.5 flex flex-col items-center">
                <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mb-1">
                  <Wifi className="w-2.5 h-2.5 text-emerald-300" />
                </span>
                <div className="text-sm font-black text-emerald-400 tabular-nums leading-none">
                  {deviceSummary.online}
                </div>
                <div className="text-[9px] text-slate-400 font-sans mt-1">在线设备</div>
              </div>

              <div className="bg-[#0d243c] border border-slate-500/20 rounded-lg py-1.5 flex flex-col items-center">
                <span className="w-5 h-5 rounded-full bg-sky-500/15 border border-sky-400/30 flex items-center justify-center mb-1">
                  <WifiOff className="w-2.5 h-2.5 text-slate-300" />
                </span>
                <div className="text-sm font-black text-slate-300 tabular-nums leading-none">
                  {deviceSummary.offline}
                </div>
                <div className="text-[9px] text-slate-400 font-sans mt-1">离线设备</div>
              </div>

              <div className="bg-[#0d243c] border border-cyan-500/20 rounded-lg py-1.5 flex flex-col items-center">
                <span className="w-5 h-5 rounded-full bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center mb-1">
                  <ShieldCheck className="w-2.5 h-2.5 text-emerald-300" />
                </span>
                <div className="text-sm font-black text-emerald-300 tabular-nums leading-none">
                  {deviceSummary.onlineRate}%
                </div>
                <div className="text-[9px] text-slate-400 font-sans mt-1">在线率</div>
              </div>
            </div>

            {/* 设备类型统计：环形图 + 可联动点击图例 */}
            <div className="text-[10px] text-slate-400 mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <HardDrive className="w-3 h-3 text-cyan-400" />
                <span>设备类型统计</span>
              </span>
              {deviceSubLayer !== 'all' && (
                <button
                  type="button"
                  onClick={() => setDeviceSubLayer('all')}
                  className="text-[10px] text-cyan-300 hover:underline cursor-pointer"
                >
                  显示全部
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div
                className="relative w-16 h-16 rounded-full shrink-0 flex items-center justify-center"
                style={{ background: deviceConicGradient }}
              >
                <div className="w-10 h-10 rounded-full bg-[#0a1b2e] flex flex-col items-center justify-center">
                  <span className="text-xs font-black font-mono tabular-nums text-white leading-none">
                    {deviceSummary.total}
                  </span>
                  <span className="text-[8px] text-slate-400 mt-0.5">总设备数</span>
                </div>
              </div>

              <div className="flex-1 space-y-1 text-[11px]">
                {deviceSummary.types.map((item) => {
                  const isActiveFilter = item.layerKey && deviceSubLayer === item.layerKey;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        if (!item.layerKey) return;
                        setDeviceSubLayer(isActiveFilter ? 'all' : item.layerKey);
                      }}
                      className={`w-full flex items-center justify-between px-1.5 py-0.5 rounded transition-colors ${
                        item.layerKey ? 'cursor-pointer hover:bg-[#112c49]' : 'cursor-default'
                      } ${isActiveFilter ? 'bg-[#123656] ring-1 ring-cyan-400/50' : ''}`}
                    >
                      <span className="flex items-center gap-1.5 text-slate-200">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span>{item.label}</span>
                      </span>
                      <span className="font-mono tabular-nums text-slate-100">
                        {item.count}台{' '}
                        <span className="text-[10px] text-slate-400">({item.pct}%)</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </CockpitCard>
        </aside>

        {/* ===================== 独立底部居中：四宫格实时监控（横向四个排列） ===================== */}
        <div
          className={`pointer-events-none absolute bottom-3 z-30 transition-all duration-300 ${
            showPanels ? 'left-[332px] right-[344px]' : 'left-4 right-4'
          }`}
        >
          <div className="pointer-events-auto max-w-[780px] mx-auto">
            <CockpitCard
              title="实时监控"
              icon={<Video className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
              rightExtra={
                <button
                  onClick={() => onNavigateToManagement('iot-video-devices')}
                  className="text-[10px] text-cyan-300 hover:text-white flex items-center gap-1 cursor-pointer"
                  title="后台配置实时监控摄像机"
                >
                  <Settings className="w-3 h-3" />
                  <span>后台配置</span>
                </button>
              }
              className="!p-2.5"
            >
              <div className="grid grid-cols-4 gap-2">
                {quadCameras.map((cam, idx) => (
                  <div
                    key={`${cam.id}-${idx}`}
                    onClick={() => setActiveStreamCamera(cam)}
                    className="relative aspect-video rounded-lg overflow-hidden bg-slate-950 border border-cyan-500/25 hover:border-cyan-400 cursor-pointer group"
                  >
                    <img
                      src={cam.snapshotImage}
                      alt={cam.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-x-0 top-0 px-1.5 py-0.5 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between text-[9px] font-mono">
                      <span className="text-white font-bold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                        {cam.id}
                      </span>
                      <span className="text-slate-200 tabular-nums">{liveClock}</span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex items-center justify-between gap-1">
                      <span className="text-[9px] text-slate-100 truncate">{cam.zone}</span>
                      <Maximize2 className="w-2.5 h-2.5 text-cyan-300 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </div>
                  </div>
                ))}
              </div>
            </CockpitCard>
          </div>
        </div>
      </div>

      {/* ===================== 点击地图摄像机/实时监控打开的视频流弹窗 ===================== */}
      <CameraStreamModal
        camera={activeStreamCamera}
        onClose={() => setActiveStreamCamera(null)}
      />
    </div>
  );
};
