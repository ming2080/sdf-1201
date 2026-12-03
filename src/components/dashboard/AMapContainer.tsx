import React, { useState, useEffect, useMemo } from 'react';
import {
  DeerRecord,
  HouseInfo,
  DeviceInfo,
  AlarmItem,
  CameraPoint,
  BaseStationZone,
  PassageTimeConfig,
} from '../../types/deer';
import { PassageDailyStats } from '../../utils/passageStats';
import {
  Layers,
  Radio,
  Video,
  Activity,
  Footprints,
  Shield,
  Camera,
  X,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ArrowRightLeft,
  Clock,
  Settings,
  Play,
  Mountain,
  Building2,
} from 'lucide-react';

interface AMapContainerProps {
  deers: DeerRecord[];
  houses: HouseInfo[];
  devices: DeviceInfo[];
  alarms: AlarmItem[];
  cameras: CameraPoint[];
  baseStations: BaseStationZone[];
  passageConfig: PassageTimeConfig;
  passageStats: PassageDailyStats;
  selectedDeer: DeerRecord | null;
  onSelectDeer: (deer: DeerRecord | null) => void;
  onOpenCameraStream: (camera: CameraPoint) => void;
  onNavigateToPassageConfig: () => void;
  viewMode: 'overview' | 'detail';
  onSwitchViewMode: (mode: 'overview' | 'detail') => void;
  isLeftPanelVisible?: boolean;
}

const ZONE_COLOR_STYLES: Record<
  BaseStationZone['statusColor'],
  { bg: string; border: string; text: string; dot: string; glow: string }
> = {
  cyan: {
    bg: 'bg-cyan-950/90',
    border: 'border-cyan-400',
    text: 'text-cyan-200',
    dot: 'bg-cyan-400',
    glow: '0 0 14px rgba(6, 182, 212, 0.55)',
  },
  emerald: {
    bg: 'bg-emerald-950/90',
    border: 'border-emerald-400',
    text: 'text-emerald-200',
    dot: 'bg-emerald-400',
    glow: '0 0 14px rgba(16, 185, 129, 0.55)',
  },
  amber: {
    bg: 'bg-amber-950/90',
    border: 'border-amber-400',
    text: 'text-amber-200',
    dot: 'bg-amber-400',
    glow: '0 0 14px rgba(245, 158, 11, 0.55)',
  },
  rose: {
    bg: 'bg-rose-950/90',
    border: 'border-rose-400',
    text: 'text-rose-200',
    dot: 'bg-rose-400',
    glow: '0 0 14px rgba(244, 63, 94, 0.6)',
  },
};

export const AMapContainer: React.FC<AMapContainerProps> = ({
  deers,
  cameras,
  baseStations,
  passageConfig,
  passageStats,
  selectedDeer,
  onSelectDeer,
  onOpenCameraStream,
  onNavigateToPassageConfig,
  viewMode,
  isLeftPanelVisible = true,
}) => {
  const [zoomLevel, setZoomLevel] = useState<number>(viewMode === 'detail' ? 18.2 : 17);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // 图层控制
  const [layerVisibility, setLayerVisibility] = useState({
    baseStations: true, // 鹿舍及后山定位基站（船厂式数量+颜色）
    cameras: true,      // 全场所有摄像机具体位置
    passage: true,      // 主走道通道识别读卡器
    regions: true,      // 电子围栏与后山感知环
    deerDots: false,    // 个体鹿只点位（默认关闭，突出船厂式基站区域计数，按需可开启）
  });

  const [isLayerControlOpen, setIsLayerControlOpen] = useState(true);
  const [activeControlTab, setActiveControlTab] = useState<'layers' | 'cameras' | 'stations'>('layers');

  // 当前选中的基站详情弹窗 & 通道读卡器详情弹窗
  const [selectedStation, setSelectedStation] = useState<BaseStationZone | null>(null);
  const [showPassagePopup, setShowPassagePopup] = useState(false);

  // 轨迹回放状态
  const [isPlayingTrack, setIsPlayingTrack] = useState(false);
  const [trackProgress, setTrackProgress] = useState(0);

  useEffect(() => {
    if (viewMode === 'detail') {
      setZoomLevel(18.2);
      setPanOffset({ x: 0, y: -18 });
    } else {
      setZoomLevel(17);
      setPanOffset({ x: 0, y: 0 });
    }
  }, [viewMode]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isPlayingTrack) {
      interval = setInterval(() => {
        setTrackProgress((prev) => {
          if (prev >= 100) {
            setIsPlayingTrack(false);
            return 100;
          }
          return prev + 5;
        });
      }, 100);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlayingTrack]);

  // 地图核心区域围栏多边形
  const geofencePolygons = [
    {
      id: 'FENCE-HOUSE-1',
      name: '1号特级种公鹿舍',
      points: '35,31 45,31 45,45 35,45',
      fillColor: 'rgba(6, 182, 212, 0.16)',
      borderColor: '#22d3ee',
    },
    {
      id: 'FENCE-HOUSE-2',
      name: '2号繁育母鹿舍',
      points: '46.5,31 57,31 57,45 46.5,45',
      fillColor: 'rgba(16, 185, 129, 0.16)',
      borderColor: '#34d399',
    },
    {
      id: 'FENCE-HOUSE-3',
      name: '3号优质育成鹿舍',
      points: '36.5,47 45.5,47 45.5,56 36.5,56',
      fillColor: 'rgba(245, 158, 11, 0.16)',
      borderColor: '#fbbf24',
    },
    {
      id: 'FENCE-HOUSE-4',
      name: '4号观察与隔离舍',
      points: '47,47 56.5,47 56.5,56 47,56',
      fillColor: 'rgba(244, 63, 94, 0.16)',
      borderColor: '#fb7185',
    },
    {
      id: 'FENCE-BACK-MOUNTAIN',
      name: '后山生态放牧基站感知环',
      points: '22,27 33,12 50,8 68,13 77,28 64,26 46,24 29,27',
      fillColor: 'rgba(16, 185, 129, 0.12)',
      borderColor: '#34d399',
      dashed: true,
    },
  ];

  // 代表鹿只点位（当开启个体点位图层时展示）
  const sampleDeers = useMemo(() => deers.slice(0, 12), [deers]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.interactive-control')) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPanOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const houseStations = useMemo(
    () => baseStations.filter((bs) => bs.zoneType === 'house'),
    [baseStations]
  );
  const mountainStations = useMemo(
    () => baseStations.filter((bs) => bs.zoneType === 'mountain'),
    [baseStations]
  );

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none bg-[#0a1118]"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{ cursor: isDragging ? 'grabbing' : 'default' }}
      onClick={() => {
        setSelectedStation(null);
        setShowPassagePopup(false);
      }}
    >
      {/* ===================== 地图视口可缩放平移层 ===================== */}
      <div
        className="absolute inset-0 transition-transform duration-200 ease-out"
        style={{
          transform: `scale(${zoomLevel / 17}) translate(${panOffset.x * 0.15}px, ${panOffset.y * 0.15}px)`,
          transformOrigin: 'center center',
        }}
      >
        {/* ========== 底图: 福建南平庭春鹿业生态地理遥感底图 ========== */}
        <div className="absolute inset-0 w-full h-full">
          <div
            className="absolute inset-0 bg-[#233122]"
            style={{
              backgroundImage: `radial-gradient(ellipse at 50% 44%, #3c4d34 0%, #243320 52%, #131c12 92%)`,
            }}
          />

          <svg
            className="absolute inset-0 w-full h-full"
            viewBox="0 0 1000 700"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <pattern id="teaTerrace" width="40" height="20" patternUnits="userSpaceOnUse">
                <path d="M0,10 Q20,5 40,10" fill="none" stroke="#536846" strokeWidth="1.4" opacity="0.55" />
                <path d="M0,20 Q20,15 40,20" fill="none" stroke="#3f5034" strokeWidth="1.1" opacity="0.45" />
              </pattern>
              <pattern id="forestPattern" width="32" height="32" patternUnits="userSpaceOnUse">
                <circle cx="8" cy="8" r="4" fill="#263b1f" opacity="0.7" />
                <circle cx="22" cy="18" r="5" fill="#1e3017" opacity="0.8" />
                <circle cx="15" cy="25" r="3.5" fill="#2f4725" opacity="0.6" />
              </pattern>
              <pattern id="roofRibs" width="8" height="20" patternUnits="userSpaceOnUse">
                <rect x="0" y="0" width="4" height="20" fill="#736154" />
                <rect x="4" y="0" width="4" height="20" fill="#605044" />
              </pattern>
            </defs>

            {/* 后山丘陵林地与茶山梯田 */}
            <rect x="0" y="0" width="1000" height="700" fill="url(#teaTerrace)" />
            <path d="M0,0 L1000,0 L1000,240 L760,195 L260,195 L0,240 Z" fill="url(#forestPattern)" />
            <path d="M720,195 L1000,230 L1000,580 L760,540 Z" fill="url(#forestPattern)" />
            <path d="M0,230 L260,210 L250,560 L0,580 Z" fill="url(#forestPattern)" />

            {/* 后山区域地理标识 */}
            <text
              x="500"
              y="138"
              fill="#a7f3d0"
              opacity="0.7"
              fontSize="13"
              textAnchor="middle"
              fontWeight="bold"
              letterSpacing="4"
            >
              后山生态放牧区 · 外围基站感知环
            </text>

            {/* 庭春鹿业核心厂区场地 */}
            <polygon
              points="285,205 715,205 740,515 260,515"
              fill="#7c6a56"
              opacity="0.82"
              stroke="#5b4c3b"
              strokeWidth="2"
            />

            {/* 通往后山的主走道（通道识别读卡器所在走道） */}
            <rect x="448" y="165" width="24" height="62" fill="#cbb9a3" stroke="#6d5d4b" strokeWidth="1.5" rx="3" />
            <line x1="460" y1="168" x2="460" y2="224" stroke="#06b6d4" strokeWidth="2" strokeDasharray="4 3" />

            {/* 4栋标准化鹿舍建筑屋顶 */}
            {/* 1号特级种公鹿舍 */}
            <g>
              <rect x="355" y="222" width="90" height="40" fill="url(#roofRibs)" stroke="#3e3129" strokeWidth="2" rx="2" />
              <rect x="355" y="268" width="90" height="40" fill="url(#roofRibs)" stroke="#3e3129" strokeWidth="2" rx="2" />
            </g>
            {/* 2号繁育母鹿舍 */}
            <g>
              <rect x="470" y="222" width="95" height="40" fill="url(#roofRibs)" stroke="#3e3129" strokeWidth="2" rx="2" />
              <rect x="470" y="268" width="95" height="40" fill="url(#roofRibs)" stroke="#3e3129" strokeWidth="2" rx="2" />
            </g>
            {/* 3号优质育成鹿舍 */}
            <g>
              <rect x="370" y="335" width="80" height="52" fill="url(#roofRibs)" stroke="#3e3129" strokeWidth="2" rx="2" />
            </g>
            {/* 4号观察与隔离舍 */}
            <g>
              <rect x="475" y="335" width="85" height="52" fill="url(#roofRibs)" stroke="#3e3129" strokeWidth="2" rx="2" />
            </g>

            {/* 办公与饲料区 */}
            <rect x="375" y="420" width="65" height="32" fill="#8e7b68" stroke="#4c3d31" strokeWidth="1.5" rx="2" />
            <rect x="460" y="418" width="80" height="34" fill="#7c6b59" stroke="#4c3d31" strokeWidth="1.5" rx="2" />

            {/* 场内硬化环道 */}
            <path
              d="M 325,485 L 325,208 L 600,208 L 600,485 Z"
              fill="none"
              stroke="#cbbba6"
              strokeWidth="10"
              strokeLinejoin="round"
              opacity="0.72"
            />

            {/* 南侧 322国道 */}
            <g>
              <path d="M 0,615 Q 500,595 1000,575" fill="none" stroke="#4b5563" strokeWidth="26" />
              <path d="M 0,615 Q 500,595 1000,575" fill="none" stroke="#374151" strokeWidth="20" />
              <path d="M 0,615 Q 500,595 1000,575" fill="none" stroke="#facc15" strokeWidth="2" strokeDasharray="14 10" />
              <path d="M 460,602 L 460,485" fill="none" stroke="#9ca3af" strokeWidth="13" />
              <g transform="translate(835, 535)">
                <rect x="0" y="0" width="96" height="22" rx="4" fill="#ffffff" stroke="#e5e7eb" />
                <text x="6" y="15" fill="#1f2937" fontSize="10" fontWeight="bold">322国道</text>
                <rect x="54" y="2" width="38" height="18" rx="3" fill="#dc2626" />
                <text x="59" y="15" fill="#ffffff" fontSize="9" fontFamily="monospace" fontWeight="bold">G322</text>
              </g>
            </g>

            {/* 企业地理标识 */}
            <g transform="translate(460, 470)">
              <rect x="-112" y="-12" width="224" height="24" rx="6" fill="rgba(7, 22, 32, 0.88)" stroke="#22d3ee" strokeWidth="1" />
              <text x="0" y="4" fill="#e2e8f0" fontSize="11" textAnchor="middle" fontWeight="bold">
                福建南平庭春鹿业生态发展有限公司
              </text>
            </g>
          </svg>
        </div>

        {/* ===================== SVG 覆盖层：电子围栏与后山基站连线环 ===================== */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
          {layerVisibility.regions &&
            geofencePolygons.map((fence) => (
              <g key={fence.id}>
                <polygon
                  points={fence.points}
                  fill={fence.fillColor}
                  stroke={fence.borderColor}
                  strokeWidth={fence.dashed ? '0.45' : '0.5'}
                  strokeDasharray={fence.dashed ? '1.6 1' : 'none'}
                />
              </g>
            ))}

          {isPlayingTrack && (
            <g>
              <path
                d="M 38 35 L 41 37 L 44 36 L 46 27 L 49 16"
                fill="none"
                stroke="#10b981"
                strokeWidth="0.7"
                strokeDasharray="1.8 1"
              />
              <circle
                cx={38 + (49 - 38) * (trackProgress / 100)}
                cy={35 + (16 - 35) * (trackProgress / 100)}
                r="1.1"
                fill="#34d399"
                stroke="#ffffff"
                strokeWidth="0.35"
              />
            </g>
          )}
        </svg>

        {/* ===================== 地图要素 1：船厂风格定位基站实时数量与颜色展示 ===================== */}
        {layerVisibility.baseStations &&
          baseStations.map((bs) => {
            const style = ZONE_COLOR_STYLES[bs.statusColor];
            const isSelected = selectedStation?.id === bs.id;
            const isMountain = bs.zoneType === 'mountain';

            return (
              <div
                key={bs.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedStation(bs);
                  setShowPassagePopup(false);
                  onSelectDeer(null);
                }}
                className="interactive-control absolute -translate-x-1/2 -translate-y-1/2 z-25 cursor-pointer group"
                style={{ left: `${bs.x}%`, top: `${bs.y}%` }}
              >
                {/* 船厂式简洁色块 + 数量展示 */}
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-transform ${
                    style.bg
                  } ${style.border} ${
                    isSelected ? 'scale-110 ring-2 ring-white/80' : 'hover:scale-105'
                  }`}
                  style={{ boxShadow: style.glow }}
                >
                  <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${style.dot}`} />
                  <span className="text-[11px] font-medium text-slate-100 whitespace-nowrap">
                    {bs.shortLabel}
                  </span>
                  <span className={`text-sm font-black font-mono tabular-nums ${style.text}`}>
                    {bs.perceivedCount}
                  </span>
                </div>

                {/* 底部微小基站类型注记 */}
                <div className="text-center mt-0.5 pointer-events-none">
                  <span className="text-[9px] font-mono text-slate-300/90 bg-slate-950/75 px-1.5 py-0.5 rounded">
                    {isMountain ? '后山基站' : '鹿舍基站'} · {bs.lastSyncHour}
                  </span>
                </div>
              </div>
            );
          })}

        {/* ===================== 地图要素 2：主走道通道识别读卡器 ===================== */}
        {layerVisibility.passage && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              setShowPassagePopup((prev) => !prev);
              setSelectedStation(null);
              onSelectDeer(null);
            }}
            className="interactive-control absolute -translate-x-1/2 -translate-y-1/2 z-30 cursor-pointer group"
            style={{ left: '46%', top: '26.5%' }}
          >
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#07202e]/95 border-2 border-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.45)] hover:scale-105 transition-transform">
              <div className="w-6 h-6 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                <ArrowRightLeft className="w-3.5 h-3.5" />
              </div>
              <div className="text-left leading-tight">
                <div className="text-[10px] font-bold text-amber-300 whitespace-nowrap">
                  走道通道识别器
                </div>
                <div className="text-[10px] font-mono text-white tabular-nums whitespace-nowrap">
                  外出 <strong className="text-cyan-300">{passageStats.morningUniqueCount}</strong> / 回栏{' '}
                  <strong className="text-emerald-300">{passageStats.eveningUniqueCount}</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================== 地图要素 3：鹿场全部摄像机具体点位（点击打开实时视频流） ===================== */}
        {layerVisibility.cameras &&
          cameras.map((cam) => {
            const isAlert = cam.status === 'alert';
            return (
              <div
                key={cam.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenCameraStream(cam);
                }}
                className="interactive-control absolute -translate-x-1/2 -translate-y-1/2 z-30 cursor-pointer group"
                style={{ left: `${cam.x}%`, top: `${cam.y}%` }}
              >
                <div className="flex flex-col items-center">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center border-2 border-white shadow-lg transition-transform group-hover:scale-120 ${
                      isAlert ? 'bg-rose-600' : 'bg-indigo-600'
                    }`}
                    style={{
                      boxShadow: isAlert
                        ? '0 0 14px rgba(244, 63, 94, 0.85)'
                        : '0 0 12px rgba(99, 102, 241, 0.8)',
                    }}
                  >
                    <Camera className="w-3.5 h-3.5 text-white" />
                  </div>
                  <span className="mt-0.5 px-1.5 py-0.5 rounded bg-slate-950/85 border border-indigo-400/50 text-[9px] font-mono font-bold text-indigo-200 whitespace-nowrap">
                    {cam.id}
                  </span>
                </div>

                {/* 悬停气泡：明确提示点击打开对应实时视频流 */}
                <div className="hidden group-hover:block absolute bottom-12 left-1/2 -translate-x-1/2 bg-[#071822]/95 text-white text-[11px] px-3 py-2 rounded-xl border border-cyan-400/60 shadow-2xl whitespace-nowrap z-50 pointer-events-none">
                  <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5" />
                    <span>{cam.name}</span>
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5">
                    位置: {cam.locationDesc}
                  </div>
                  <div className="text-[10px] text-emerald-300 mt-0.5 font-medium">
                    点击立即打开实时监控视频流
                  </div>
                </div>
              </div>
            );
          })}

        {/* ===================== 地图要素 4：鹿只个体点位（按需开启） ===================== */}
        {layerVisibility.deerDots &&
          sampleDeers.map((deer) => {
            const isSelected = selectedDeer?.id === deer.id;
            const color =
              deer.status === 'sick' ? '#ef4444' : deer.status === 'estrus' ? '#f59e0b' : '#10b981';

            return (
              <div
                key={deer.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectDeer(deer);
                  setSelectedStation(null);
                  setShowPassagePopup(false);
                }}
                className={`interactive-control absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer z-25 transition-transform ${
                  isSelected ? 'scale-125 z-40' : 'hover:scale-115'
                }`}
                style={{ left: `${deer.posX}%`, top: `${deer.posY}%` }}
                title={`${deer.name} (${deer.earTagId})`}
              >
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center border border-white shadow-md"
                  style={{ backgroundColor: color }}
                >
                  <Activity className="w-3 h-3 text-white" />
                </div>
              </div>
            );
          })}

        {/* ===================== 定位基站详情卡片 ===================== */}
        {selectedStation && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="interactive-control absolute z-50"
            style={{
              left: `${Math.min(68, Math.max(24, selectedStation.x + 2))}%`,
              top: `${Math.min(64, Math.max(14, selectedStation.y - 6))}%`,
            }}
          >
            <div className="w-[290px] bg-[#071b25]/95 backdrop-blur-xl rounded-xl border border-cyan-400/70 shadow-2xl p-3.5 text-white text-xs space-y-2.5">
              <div className="flex items-start justify-between pb-2 border-b border-cyan-500/25">
                <div>
                  <div className="text-sm font-bold text-cyan-200">{selectedStation.name}</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                    {selectedStation.code} · {selectedStation.zoneType === 'house' ? '鹿舍定位基站' : '后山外围定位基站'}
                  </div>
                </div>
                <button
                  onClick={() => setSelectedStation(null)}
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center font-mono">
                <div className="bg-[#0a2433] p-2 rounded-lg border border-cyan-500/20">
                  <div className="text-[10px] text-slate-400 font-sans">本小时感知鹿只</div>
                  <div className="text-lg font-black text-cyan-300 tabular-nums mt-0.5">
                    {selectedStation.perceivedCount} 头
                  </div>
                </div>
                <div className="bg-[#0a2433] p-2 rounded-lg border border-cyan-500/20">
                  <div className="text-[10px] text-slate-400 font-sans">整点感知时间</div>
                  <div className="text-sm font-bold text-emerald-300 tabular-nums mt-1.5">
                    {selectedStation.lastSyncHour}
                  </div>
                </div>
              </div>

              {selectedStation.sampleTagIds.length > 0 ? (
                <div className="space-y-1">
                  <div className="text-[10px] text-slate-400">感知到的代表耳标（点击查看档案）：</div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedStation.sampleTagIds.map((tagId) => {
                      const matchedDeer = deers.find((d) => d.earTagId === tagId);
                      return (
                        <button
                          key={tagId}
                          onClick={() => {
                            if (matchedDeer) {
                              onSelectDeer(matchedDeer);
                              setSelectedStation(null);
                            }
                          }}
                          className="px-2 py-0.5 rounded bg-cyan-950 hover:bg-cyan-800 border border-cyan-500/40 font-mono text-[10px] text-cyan-200 cursor-pointer"
                        >
                          {tagId}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="text-[11px] text-slate-400">当前整点周期该基站周边暂无感知鹿只。</div>
              )}
            </div>
          </div>
        )}

        {/* ===================== 通道识别读卡器详情弹窗 ===================== */}
        {showPassagePopup && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="interactive-control absolute z-50"
            style={{ left: '48%', top: '18%' }}
          >
            <div className="w-[310px] bg-[#071b25]/95 backdrop-blur-xl rounded-xl border border-amber-400/70 shadow-2xl p-3.5 text-white text-xs space-y-2.5">
              <div className="flex items-start justify-between pb-2 border-b border-amber-500/25">
                <div>
                  <div className="text-sm font-bold text-amber-300">主走道通道识别读卡器</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                    RFID-PASS-4CH · 鹿舍 ↔ 后山主通道
                  </div>
                </div>
                <button
                  onClick={() => setShowPassagePopup(false)}
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono">
                <div className="bg-[#0a2433] p-2.5 rounded-lg border border-cyan-500/25">
                  <div className="text-[10px] text-slate-400 font-sans">今日外出 (去重)</div>
                  <div className="text-lg font-black text-cyan-300 tabular-nums">
                    {passageStats.morningUniqueCount} 头
                  </div>
                  <div className="text-[9px] text-slate-400 mt-0.5">
                    时段 {passageConfig.morningStart}-{passageConfig.morningEnd}
                  </div>
                </div>
                <div className="bg-[#0a2433] p-2.5 rounded-lg border border-emerald-500/25">
                  <div className="text-[10px] text-slate-400 font-sans">今日回栏 (去重)</div>
                  <div className="text-lg font-black text-emerald-300 tabular-nums">
                    {passageStats.eveningUniqueCount} 头
                  </div>
                  <div className="text-[9px] text-slate-400 mt-0.5">
                    时段 {passageConfig.eveningStart}-{passageConfig.eveningEnd}
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-slate-300 flex items-center justify-between">
                <span>原始读卡流水：{passageStats.morningRawCount + passageStats.eveningRawCount} 次</span>
                <span className="text-amber-300 font-mono">待回栏 {passageStats.notYetReturnedCount} 头</span>
              </div>

              <button
                onClick={onNavigateToPassageConfig}
                className="w-full py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>前往后台修改时段与查看去重明细</span>
              </button>
            </div>
          </div>
        )}

        {/* ===================== 鹿只个体档案弹窗 ===================== */}
        {selectedDeer && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="interactive-control absolute z-50"
            style={{
              left: `${Math.min(64, Math.max(26, selectedDeer.posX + 2))}%`,
              top: `${Math.min(55, Math.max(14, selectedDeer.posY - 10))}%`,
            }}
          >
            <div className="w-[295px] bg-[#071d24]/95 backdrop-blur-xl rounded-xl border border-teal-400 shadow-2xl p-3.5 text-white text-xs select-text">
              <div className="flex items-start justify-between pb-2.5 border-b border-teal-500/30">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-lg bg-teal-900/60 border border-teal-400 flex items-center justify-center text-teal-300">
                    <Footprints className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">{selectedDeer.name}</div>
                    <div className="text-[10px] text-teal-200/80 font-mono">
                      {selectedDeer.earTagId} · {selectedDeer.breed}({selectedDeer.gender})
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onSelectDeer(null)}
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="py-2.5 space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">所属圈舍:</span>
                  <span className="font-bold text-teal-100">{selectedDeer.houseName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">栏位 / 体重:</span>
                  <span className="font-mono text-cyan-300">
                    {selectedDeer.penNo} / {selectedDeer.weightKg}kg
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">皮下体温:</span>
                  <span
                    className={`font-mono font-bold ${
                      selectedDeer.temperature >= 39.8 ? 'text-rose-400' : 'text-emerald-300'
                    }`}
                  >
                    {selectedDeer.temperature} ℃
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">今日步数:</span>
                  <span className="font-mono text-amber-300">
                    {selectedDeer.dailySteps.toLocaleString()} 步
                  </span>
                </div>
                {selectedDeer.lastModifyCode && (
                  <div className="flex justify-between pt-1 border-t border-teal-500/20">
                    <span className="text-slate-400">最近PDA修改号:</span>
                    <span className="font-mono text-emerald-300">{selectedDeer.lastModifyCode}</span>
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  setIsPlayingTrack(true);
                  setTrackProgress(0);
                }}
                className="w-full py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${isPlayingTrack ? 'animate-spin' : ''}`} />
                <span>{isPlayingTrack ? `轨迹回放中 ${trackProgress}%` : '查看放牧轨迹回放'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ===================== 地图悬浮控制面板：图层显隐 / 全场摄像机点位 / 基站列表 ===================== */}
      {isLayerControlOpen ? (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`interactive-control absolute z-35 bg-[#081a24]/95 backdrop-blur-md rounded-xl border border-cyan-500/40 shadow-2xl p-3 w-[224px] text-white select-none transition-all duration-300 ${
            isLeftPanelVisible ? 'top-4 left-[320px]' : 'top-16 left-4'
          }`}
        >
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-cyan-500/20">
            <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>地图点位与图层</span>
            </span>
            <button
              onClick={() => setIsLayerControlOpen(false)}
              className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-cyan-300 cursor-pointer"
              title="收起控制面板"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1 p-0.5 bg-[#05121a] rounded-lg border border-cyan-500/25 mb-2.5 text-[11px] font-semibold">
            <button
              onClick={() => setActiveControlTab('layers')}
              className={`py-1 rounded text-center cursor-pointer transition-colors ${
                activeControlTab === 'layers'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              图层
            </button>
            <button
              onClick={() => setActiveControlTab('cameras')}
              className={`py-1 rounded text-center cursor-pointer transition-colors ${
                activeControlTab === 'cameras'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              摄像机
            </button>
            <button
              onClick={() => setActiveControlTab('stations')}
              className={`py-1 rounded text-center cursor-pointer transition-colors ${
                activeControlTab === 'stations'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              基站
            </button>
          </div>

          {activeControlTab === 'layers' && (
            <div className="space-y-1.5 text-xs">
              <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-800/50 cursor-pointer">
                <span className="flex items-center gap-1.5 text-slate-200">
                  <Radio className="w-3.5 h-3.5 text-cyan-400" />
                  <span>基站区域计数 ({baseStations.length})</span>
                </span>
                <input
                  type="checkbox"
                  checked={layerVisibility.baseStations}
                  onChange={(e) =>
                    setLayerVisibility({ ...layerVisibility, baseStations: e.target.checked })
                  }
                  className="accent-cyan-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-800/50 cursor-pointer">
                <span className="flex items-center gap-1.5 text-slate-200">
                  <Camera className="w-3.5 h-3.5 text-indigo-400" />
                  <span>全场摄像机 ({cameras.length})</span>
                </span>
                <input
                  type="checkbox"
                  checked={layerVisibility.cameras}
                  onChange={(e) =>
                    setLayerVisibility({ ...layerVisibility, cameras: e.target.checked })
                  }
                  className="accent-cyan-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-800/50 cursor-pointer">
                <span className="flex items-center gap-1.5 text-slate-200">
                  <ArrowRightLeft className="w-3.5 h-3.5 text-amber-400" />
                  <span>走道通道识别器</span>
                </span>
                <input
                  type="checkbox"
                  checked={layerVisibility.passage}
                  onChange={(e) =>
                    setLayerVisibility({ ...layerVisibility, passage: e.target.checked })
                  }
                  className="accent-cyan-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-800/50 cursor-pointer">
                <span className="flex items-center gap-1.5 text-slate-200">
                  <Shield className="w-3.5 h-3.5 text-emerald-400" />
                  <span>鹿舍/后山感知界</span>
                </span>
                <input
                  type="checkbox"
                  checked={layerVisibility.regions}
                  onChange={(e) =>
                    setLayerVisibility({ ...layerVisibility, regions: e.target.checked })
                  }
                  className="accent-cyan-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-800/50 cursor-pointer">
                <span className="flex items-center gap-1.5 text-slate-200">
                  <Activity className="w-3.5 h-3.5 text-teal-400" />
                  <span>鹿只个体微标</span>
                </span>
                <input
                  type="checkbox"
                  checked={layerVisibility.deerDots}
                  onChange={(e) =>
                    setLayerVisibility({ ...layerVisibility, deerDots: e.target.checked })
                  }
                  className="accent-cyan-500 cursor-pointer"
                />
              </label>
            </div>
          )}

          {activeControlTab === 'cameras' && (
            <div className="space-y-1 max-h-56 overflow-y-auto pr-0.5 text-[11px]">
              {cameras.map((cam) => (
                <button
                  key={cam.id}
                  onClick={() => onOpenCameraStream(cam)}
                  className="w-full px-2 py-1.5 rounded-lg bg-[#06151f] hover:bg-cyan-900/50 border border-transparent hover:border-cyan-500/40 flex items-center justify-between text-left cursor-pointer transition-colors"
                >
                  <div className="min-w-0 pr-1">
                    <div className="font-mono text-indigo-300 font-bold text-[10px]">{cam.id}</div>
                    <div className="text-slate-200 truncate">{cam.name}</div>
                  </div>
                  <Play className="w-3 h-3 text-cyan-400 shrink-0" />
                </button>
              ))}
            </div>
          )}

          {activeControlTab === 'stations' && (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5 text-[11px]">
              <div>
                <div className="text-[10px] text-slate-400 mb-1 flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-cyan-400" /> 鹿舍基站 ({houseStations.length}台)
                </div>
                <div className="space-y-1">
                  {houseStations.map((bs) => {
                    const st = ZONE_COLOR_STYLES[bs.statusColor];
                    return (
                      <button
                        key={bs.id}
                        onClick={() => setSelectedStation(bs)}
                        className="w-full px-2 py-1 rounded bg-[#06151f] hover:bg-slate-800 flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 text-slate-200 truncate">
                          <span className={`w-2 h-2 rounded-xs ${st.dot}`} />
                          {bs.shortLabel}
                        </span>
                        <span className={`font-mono font-bold tabular-nums ${st.text}`}>
                          {bs.perceivedCount} 头
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[10px] text-slate-400 mb-1 flex items-center gap-1">
                  <Mountain className="w-3 h-3 text-emerald-400" /> 后山外围基站 ({mountainStations.length}台)
                </div>
                <div className="space-y-1">
                  {mountainStations.map((bs) => {
                    const st = ZONE_COLOR_STYLES[bs.statusColor];
                    return (
                      <button
                        key={bs.id}
                        onClick={() => setSelectedStation(bs)}
                        className="w-full px-2 py-1 rounded bg-[#06151f] hover:bg-slate-800 flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 text-slate-200 truncate">
                          <span className={`w-2 h-2 rounded-xs ${st.dot}`} />
                          {bs.shortLabel}
                        </span>
                        <span className={`font-mono font-bold tabular-nums ${st.text}`}>
                          {bs.perceivedCount} 头
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsLayerControlOpen(true);
          }}
          className={`interactive-control absolute z-35 bg-[#081a24]/95 hover:bg-[#0d2736] backdrop-blur-md px-3 py-2 rounded-xl border border-cyan-500/40 shadow-2xl text-cyan-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all duration-300 ${
            isLeftPanelVisible ? 'top-4 left-[320px]' : 'top-16 left-4'
          }`}
        >
          <Layers className="w-4 h-4 text-cyan-400" />
          <span>图层与点位</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        </button>
      )}
    </div>
  );
};
