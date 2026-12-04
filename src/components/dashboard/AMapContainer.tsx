import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  DeerRecord,
  HouseInfo,
  DeviceInfo,
  AlarmItem,
  CameraPoint,
  BaseStationZone,
  PassageTimeConfig,
} from '../../types/deer';
import {
  DeerFarm3DScene,
  ProjectedPin,
  ThreeCameraPreset,
  SceneQualityMode,
  PerformanceReport,
} from './DeerFarm3DScene';
import {
  Layers,
  Radio,
  Video,
  Activity,
  Footprints,
  Camera,
  X,
  RotateCcw,
  ArrowRightLeft,
  Settings,
  Cpu,
  Map as MapIcon,
  Compass,
  Mountain,
  Maximize,
  Play,
  Pause,
  Gauge,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export interface HerdOverviewStats {
  totalBoundTags: number;
  inHouseCount: number;
  outOfPenCount: number;
}

export type DeviceSubLayer = 'all' | 'passage_reader' | 'base_station' | 'camera';

interface AMapContainerProps {
  deers: DeerRecord[];
  houses: HouseInfo[];
  devices: DeviceInfo[];
  alarms: AlarmItem[];
  cameras: CameraPoint[];
  baseStations: BaseStationZone[];
  passageConfig: PassageTimeConfig;
  herdStats: HerdOverviewStats;
  selectedDeer: DeerRecord | null;
  onSelectDeer: (deer: DeerRecord | null) => void;
  onOpenCameraStream: (camera: CameraPoint) => void;
  onNavigateToPassageConfig: () => void;
  viewMode: 'overview' | 'detail';
  onSwitchViewMode: (mode: 'overview' | 'detail') => void;
  isLeftPanelVisible?: boolean;
  externalFocusRequest?: {
    x: number;
    y: number;
    stationId?: string;
    nonce: number;
  } | null;
  deviceSubLayerFilter?: DeviceSubLayer;
  onDeviceSubLayerChange?: (layer: DeviceSubLayer) => void;
  autoCruise: boolean;
  onAutoCruiseChange: (enabled: boolean) => void;
  qualityMode: SceneQualityMode;
  onQualityModeChange: (mode: SceneQualityMode) => void;
  fps: number;
  onPerformanceReport?: (report: PerformanceReport) => void;
}

const ZONE_COLOR_STYLES: Record<
  BaseStationZone['statusColor'],
  { bg: string; border: string; text: string; dot: string; ringHex: string }
> = {
  cyan: {
    bg: 'bg-[#0b2338]/84',
    border: 'border-sky-300/65',
    text: 'text-sky-200',
    dot: 'bg-sky-400',
    ringHex: '#38bdf8',
  },
  emerald: {
    bg: 'bg-[#0a2926]/84',
    border: 'border-emerald-300/65',
    text: 'text-emerald-200',
    dot: 'bg-emerald-400',
    ringHex: '#34d399',
  },
  amber: {
    bg: 'bg-[#2a1f0c]/86',
    border: 'border-amber-300/70',
    text: 'text-amber-200',
    dot: 'bg-amber-400',
    ringHex: '#fbbf24',
  },
  rose: {
    bg: 'bg-[#2d101b]/86',
    border: 'border-rose-300/75',
    text: 'text-rose-200',
    dot: 'bg-rose-400',
    ringHex: '#fb7185',
  },
};

export const AMapContainer: React.FC<AMapContainerProps> = ({
  deers,
  cameras,
  baseStations,
  passageConfig,
  herdStats,
  selectedDeer,
  onSelectDeer,
  onOpenCameraStream,
  onNavigateToPassageConfig,
  isLeftPanelVisible = true,
  externalFocusRequest,
  deviceSubLayerFilter,
  onDeviceSubLayerChange,
  autoCruise,
  onAutoCruiseChange,
  qualityMode,
  onQualityModeChange,
  fps,
  onPerformanceReport,
}) => {
  // 图层三开关（鹿只 / 设备 / 区域）及设备子菜单
  const [showDeerLayer, setShowDeerLayer] = useState(true);
  const [showDeviceLayer, setShowDeviceLayer] = useState(true);
  const [showRegionLayer, setShowRegionLayer] = useState(true);
  const [internalSubLayer, setInternalSubLayer] = useState<DeviceSubLayer>('all');
  // 实时追踪中间舞台可用宽度，驱动图层面板宽度联动、子菜单布局切换（并排 vs 内嵌）与极窄自动折叠
  const [centerStageWidth, setCenterStageWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? Math.round(window.innerWidth * 0.6) : 960
  );
  const [isLayerExpanded, setIsLayerExpanded] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1360 : true
  );
  const userToggledLayerRef = useRef(false);

  useEffect(() => {
    const computeCenterWidth = () => {
      const vw = window.innerWidth;
      // 与 index.css 的 --side-panel-w 及 --edge-gap 保持一致估算
      const edgeGap = Math.max(8, Math.min(18, vw * 0.0085));
      let sideW = Math.max(248, Math.min(376, vw * 0.192));
      if (vw <= 1180) sideW = Math.max(218, Math.min(250, vw * 0.215));
      else if (vw <= 1440) sideW = Math.max(238, Math.min(286, vw * 0.196));
      else if (vw >= 2200 && window.innerHeight >= 1150) sideW = Math.max(350, Math.min(430, vw * 0.182));

      const available = isLeftPanelVisible
        ? Math.max(320, vw - sideW * 2 - edgeGap * 4)
        : Math.max(320, vw - edgeGap * 2);

      setCenterStageWidth(available);

      // 未被用户手动固定时，根据中间可用净空自动展开或折叠图层面板，防止遮挡 3D 主模型
      if (!userToggledLayerRef.current) {
        setIsLayerExpanded(available >= 620);
      }
    };

    computeCenterWidth();
    window.addEventListener('resize', computeCenterWidth);
    return () => window.removeEventListener('resize', computeCenterWidth);
  }, [isLeftPanelVisible]);

  // 中间净空 < 760px 时，将“设备子菜单”从右侧并排改为内嵌于图层卡片底部，释放中间 3D 视野
  const useInlineSubLayer = centerStageWidth < 760;

  const deviceSubLayer = deviceSubLayerFilter ?? internalSubLayer;
  const setDeviceSubLayer = (next: DeviceSubLayer) => {
    setInternalSubLayer(next);
    onDeviceSubLayerChange?.(next);
    if (!showDeviceLayer) setShowDeviceLayer(true);
  };

  const [selectedStation, setSelectedStation] = useState<BaseStationZone | null>(null);
  const [showPassagePopup, setShowPassagePopup] = useState(false);

  // 轨迹回放状态
  const [isPlayingTrack, setIsPlayingTrack] = useState(false);
  const [trackProgress, setTrackProgress] = useState(0);

  // Three.js 投影屏幕坐标状态 & 相机视角预设
  const [projectedPins, setProjectedPins] = useState<Record<string, ProjectedPin>>({});
  const [cameraPreset, setCameraPreset] = useState<ThreeCameraPreset | null>(null);
  const [activePresetId, setActivePresetId] = useState<'reset' | 'topdown' | 'mountain' | null>('reset');

  const isLowQuality = qualityMode === 'low';
  const glassSurface = isLowQuality
    ? 'bg-[#0c2338]/84 border-sky-200/25'
    : 'bg-[#0b2338]/66 backdrop-blur-md border-sky-100/25';

  // 外部列表点击触发 3D 视角飞行聚焦（自动暂停巡航）
  useEffect(() => {
    if (!externalFocusRequest) return;
    onAutoCruiseChange(false);
    setActivePresetId(null);
    setCameraPreset({
      id: `focus-${externalFocusRequest.nonce}`,
      targetPct: { x: externalFocusRequest.x, y: externalFocusRequest.y },
      distance: 26,
      nonce: externalFocusRequest.nonce,
    });
    if (externalFocusRequest.stationId) {
      const matched = baseStations.find((b) => b.id === externalFocusRequest.stationId) || null;
      setSelectedStation(matched);
      setShowPassagePopup(false);
      onSelectDeer(null);
    }
  }, [externalFocusRequest, baseStations, onSelectDeer, onAutoCruiseChange]);

  // 轨迹回放定时器
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isPlayingTrack) {
      interval = setInterval(() => {
        setTrackProgress((prev) => {
          if (prev >= 100) {
            setIsPlayingTrack(false);
            return 100;
          }
          return prev + 4;
        });
      }, 90);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlayingTrack]);

  const visibleDeers = useMemo(() => deers.slice(0, 14), [deers]);

  const showBaseStations =
    showDeviceLayer && (deviceSubLayer === 'all' || deviceSubLayer === 'base_station');
  const showCameras =
    showDeviceLayer && (deviceSubLayer === 'all' || deviceSubLayer === 'camera');
  const showPassageReader =
    showDeviceLayer && (deviceSubLayer === 'all' || deviceSubLayer === 'passage_reader');

  const handleProjectedUpdate = useCallback((positions: Record<string, ProjectedPin>) => {
    setProjectedPins(positions);
  }, []);

  const handleBackgroundClick = useCallback(() => {
    setSelectedStation(null);
    setShowPassagePopup(false);
  }, []);

  const handleAutoCruiseStop = useCallback(() => {
    onAutoCruiseChange(false);
  }, [onAutoCruiseChange]);

  const triggerPreset = (presetId: 'reset' | 'topdown' | 'mountain') => {
    onAutoCruiseChange(false);
    setActivePresetId(presetId);
    setCameraPreset({
      id: presetId,
      targetPct: { x: 50, y: 44 },
      nonce: Date.now(),
    });
  };

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#8bc5ea]">
      {/* ===================== Three.js 三维实景数字孪生背景（全屏蓝天白云一体化） ===================== */}
      <DeerFarm3DScene
        baseStations={baseStations}
        cameras={cameras}
        deers={deers}
        showDeerLayer={showDeerLayer}
        showRegionLayer={showRegionLayer}
        isPlayingTrack={isPlayingTrack}
        trackProgress={trackProgress}
        cameraPreset={cameraPreset}
        autoCruise={autoCruise}
        qualityMode={qualityMode}
        onAutoCruiseStop={handleAutoCruiseStop}
        onPerformanceReport={onPerformanceReport}
        onProjectedUpdate={handleProjectedUpdate}
        onCanvasBackgroundClick={handleBackgroundClick}
      />

      {/* 极轻盈四周氛围柔过渡层：左右极柔和承托 HUD，中央三维蓝天绿地 100% 澄澈通透 */}
      <div
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-500"
        style={{
          background: isLeftPanelVisible
            ? 'linear-gradient(90deg, rgba(9,28,45,0.28) 0%, rgba(9,28,45,0.06) 22%, rgba(9,28,45,0) 32%, rgba(9,28,45,0) 68%, rgba(9,28,45,0.06) 78%, rgba(9,28,45,0.28) 100%)'
            : 'none',
        }}
      />
      {/* 顶部柔和天光淡影（保证无背景条悬浮文字在明亮蓝天白云上依然清晰柔和） */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-24 z-10"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,32,54,0.34) 0%, rgba(10,32,54,0.12) 55%, rgba(10,32,54,0) 100%)',
        }}
      />

      {/* ===================== 3D 屏幕投影交互标注层 ===================== */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
        {/* 1. 定位基站标注 */}
        {showBaseStations &&
          baseStations.map((bs) => {
            const pin = projectedPins[`bs:${bs.id}`];
            if (!pin || !pin.visible) return null;
            const style = ZONE_COLOR_STYLES[bs.statusColor];
            const isSelected = selectedStation?.id === bs.id;

            return (
              <div
                key={bs.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onAutoCruiseChange(false);
                  setSelectedStation(bs);
                  setShowPassagePopup(false);
                  onSelectDeer(null);
                  setCameraPreset({
                    id: `bs-${bs.id}`,
                    targetPct: { x: bs.x, y: bs.y },
                    distance: 28,
                    nonce: Date.now(),
                  });
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-full cursor-pointer group transition-transform"
                style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
              >
                <div className="flex flex-col items-center">
                  <div
                    className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border ${
                      style.bg
                    } ${style.border} ${isLowQuality ? '' : 'backdrop-blur-sm'} shadow-[0_6px_16px_rgba(7,22,38,0.35)] ${
                      isSelected ? 'ring-2 ring-white scale-110' : 'group-hover:scale-105'
                    } transition-transform`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                    <span className="text-[10px] font-medium text-white whitespace-nowrap">
                      {bs.shortLabel}
                    </span>
                    <span className={`text-xs font-black font-mono tabular-nums ${style.text}`}>
                      {bs.perceivedCount}
                    </span>
                  </div>

                  <div
                    className="mt-1 w-6 h-6 rounded-full bg-white/95 flex items-center justify-center shadow-md border-2"
                    style={{ borderColor: style.ringHex }}
                  >
                    <Radio className="w-3.5 h-3.5 text-rose-500" />
                  </div>
                </div>
              </div>
            );
          })}

        {/* 2. 主走道通道识别读卡器标注 */}
        {showPassageReader &&
          (() => {
            const pin = projectedPins['passage'];
            if (!pin || !pin.visible) return null;
            return (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  setShowPassagePopup((prev) => !prev);
                  setSelectedStation(null);
                  onSelectDeer(null);
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-full cursor-pointer group"
                style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
              >
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0b2338]/86 ${
                    isLowQuality ? '' : 'backdrop-blur-sm'
                  } border border-amber-300/80 shadow-[0_6px_18px_rgba(12,30,50,0.35)] hover:scale-105 transition-transform`}
                >
                  <div className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                    <ArrowRightLeft className="w-3 h-3" />
                  </div>
                  <span className="text-[10px] font-bold text-amber-100 whitespace-nowrap">
                    通道识别
                  </span>
                  <span className="text-[10px] font-mono text-white tabular-nums whitespace-nowrap">
                    <strong className="text-sky-300">{herdStats.inHouseCount}</strong>/
                    <strong className="text-amber-300">{herdStats.outOfPenCount}</strong>
                  </span>
                </div>
              </div>
            );
          })()}

        {/* 3. 全场摄像头点位 */}
        {showCameras &&
          cameras.map((cam) => {
            const pin = projectedPins[`cam:${cam.id}`];
            if (!pin || !pin.visible) return null;
            const isAlert = cam.status === 'alert';
            return (
              <div
                key={cam.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenCameraStream(cam);
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-full cursor-pointer group z-25"
                style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
              >
                <div className="flex flex-col items-center">
                  <div
                    className={`w-6.5 h-6.5 rounded-full flex items-center justify-center border-2 border-white shadow-md transition-transform group-hover:scale-115 ${
                      isAlert ? 'bg-rose-600' : 'bg-[#ea580c]'
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5 text-white" />
                  </div>
                  <span className="mt-0.5 px-1.5 py-0.2 rounded-full bg-[#0a2135]/85 border border-sky-200/40 text-[9px] font-mono font-bold text-sky-100 whitespace-nowrap shadow-xs">
                    {cam.id}
                  </span>
                </div>

                <div className="hidden group-hover:block absolute bottom-12 left-1/2 -translate-x-1/2 bg-[#0b2338]/92 text-white text-[11px] px-3 py-2 rounded-xl border border-sky-200/45 shadow-2xl whitespace-nowrap z-50 pointer-events-none">
                  <div className="font-bold text-sky-200 flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5" />
                    <span>{cam.name}</span>
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5">点位: {cam.locationDesc}</div>
                  <div className="text-[10px] text-emerald-300 mt-0.5 font-medium">
                    点击打开实时视频流
                  </div>
                </div>
              </div>
            );
          })}

        {/* 4. 鹿只个体交互锚点 */}
        {showDeerLayer &&
          visibleDeers.map((deer) => {
            const pin = projectedPins[`deer:${deer.id}`];
            if (!pin || !pin.visible) return null;
            const isSelected = selectedDeer?.id === deer.id;
            const dotColor =
              deer.status === 'sick' ? '#ef4444' : deer.status === 'estrus' ? '#f59e0b' : '#10b981';

            return (
              <button
                key={deer.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectDeer(deer);
                  setSelectedStation(null);
                  setShowPassagePopup(false);
                }}
                className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border border-white flex items-center justify-center shadow-md cursor-pointer transition-transform ${
                  isSelected ? 'scale-135 ring-2 ring-sky-200 z-30' : 'hover:scale-120'
                }`}
                style={{ left: `${pin.x}px`, top: `${pin.y}px`, backgroundColor: dotColor }}
                title={`${deer.name} (${deer.earTagId})`}
              >
                <Activity className="w-2.5 h-2.5 text-white" />
              </button>
            );
          })}
      </div>

      {/* ===================== 定位基站详情弹窗 ===================== */}
      {selectedStation && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute z-40 left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 max-w-[calc(100vw-24px)]"
        >
          <div
            className={`w-[300px] ${glassSurface} rounded-2xl border shadow-[0_18px_42px_rgba(8,24,42,0.45)] p-4 text-white text-xs space-y-3`}
          >
            <div className="flex items-start justify-between pb-2 border-b border-sky-200/20">
              <div>
                <div className="text-sm font-bold text-sky-100">{selectedStation.name}</div>
                <div className="text-[10px] font-mono text-slate-300 mt-0.5">
                  {selectedStation.code} ·{' '}
                  {selectedStation.zoneType === 'house' ? '鹿舍定位基站' : '后山外围定位基站'}
                </div>
              </div>
              <button
                onClick={() => setSelectedStation(null)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center font-mono">
              <div className="bg-white/8 p-2.5 rounded-xl border border-sky-200/15">
                <div className="text-[10px] text-slate-300 font-sans">本小时感知鹿只</div>
                <div className="text-lg font-black text-sky-300 tabular-nums mt-0.5">
                  {selectedStation.perceivedCount} 头
                </div>
              </div>
              <div className="bg-white/8 p-2.5 rounded-xl border border-sky-200/15">
                <div className="text-[10px] text-slate-300 font-sans">整点感知时间</div>
                <div className="text-sm font-bold text-emerald-300 tabular-nums mt-1.5">
                  {selectedStation.lastSyncHour}
                </div>
              </div>
            </div>

            {selectedStation.sampleTagIds.length > 0 ? (
              <div className="space-y-1.5">
                <div className="text-[10px] text-slate-300">感知到的代表耳标（点击查看档案）：</div>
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
                        className="px-2 py-0.5 rounded-md bg-sky-500/20 hover:bg-sky-500/35 border border-sky-300/40 font-mono text-[10px] text-sky-100 cursor-pointer"
                      >
                        {tagId}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="text-[11px] text-slate-300">当前整点周期该基站周边暂无感知鹿只。</div>
            )}
          </div>
        </div>
      )}

      {/* ===================== 通道识别读卡器详情弹窗 ===================== */}
      {showPassagePopup && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute z-40 left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 max-w-[calc(100vw-24px)]"
        >
          <div
            className={`w-[308px] ${glassSurface} rounded-2xl border border-amber-300/50 shadow-[0_18px_42px_rgba(8,24,42,0.45)] p-4 text-white text-xs space-y-3`}
          >
            <div className="flex items-start justify-between pb-2 border-b border-amber-300/25">
              <div>
                <div className="text-sm font-bold text-amber-200">主走道通道识别读卡器</div>
                <div className="text-[10px] font-mono text-slate-300 mt-0.5">
                  RFID-PASS-4CH · 鹿舍 ↔ 后山主通道
                </div>
              </div>
              <button
                onClick={() => setShowPassagePopup(false)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 font-mono text-center">
              <div className="bg-white/8 p-2 rounded-xl border border-sky-200/15">
                <div className="text-[10px] text-slate-300 font-sans">绑定耳标</div>
                <div className="text-base font-black text-white tabular-nums mt-0.5">
                  {herdStats.totalBoundTags}
                </div>
              </div>
              <div className="bg-white/8 p-2 rounded-xl border border-sky-200/15">
                <div className="text-[10px] text-slate-300 font-sans">在栏鹿只</div>
                <div className="text-base font-black text-sky-300 tabular-nums mt-0.5">
                  {herdStats.inHouseCount}
                </div>
              </div>
              <div className="bg-white/8 p-2 rounded-xl border border-amber-300/20">
                <div className="text-[10px] text-slate-300 font-sans">离栏鹿只</div>
                <div className="text-base font-black text-amber-300 tabular-nums mt-0.5">
                  {herdStats.outOfPenCount}
                </div>
              </div>
            </div>

            <div className="text-[11px] text-slate-200 flex items-center justify-between font-mono">
              <span>
                上午: {passageConfig.morningStart}-{passageConfig.morningEnd}
              </span>
              <span>
                傍晚: {passageConfig.eveningStart}-{passageConfig.eveningEnd}
              </span>
            </div>

            <button
              onClick={onNavigateToPassageConfig}
              className="w-full py-1.5 rounded-xl bg-amber-500/90 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>配置通道时段参数</span>
            </button>
          </div>
        </div>
      )}

      {/* ===================== 鹿只个体档案弹窗 ===================== */}
      {selectedDeer && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute z-40 left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 max-w-[calc(100vw-24px)]"
        >
          <div
            className={`w-[300px] ${glassSurface} rounded-2xl border border-emerald-300/50 shadow-[0_18px_42px_rgba(8,24,42,0.45)] p-4 text-white text-xs select-text`}
          >
            <div className="flex items-start justify-between pb-2.5 border-b border-emerald-300/25">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-300/50 flex items-center justify-center text-emerald-200">
                  <Footprints className="w-4.5 h-4.5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{selectedDeer.name}</div>
                  <div className="text-[10px] text-emerald-200/85 font-mono">
                    {selectedDeer.earTagId} · {selectedDeer.breed}({selectedDeer.gender})
                  </div>
                </div>
              </div>
              <button
                onClick={() => onSelectDeer(null)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-2.5 space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-300">所属圈舍:</span>
                <span className="font-bold text-emerald-100">{selectedDeer.houseName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">栏位 / 体重:</span>
                <span className="font-mono text-sky-200">
                  {selectedDeer.penNo} / {selectedDeer.weightKg}kg
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">皮下体温:</span>
                <span
                  className={`font-mono font-bold ${
                    selectedDeer.temperature >= 39.8 ? 'text-rose-300' : 'text-emerald-300'
                  }`}
                >
                  {selectedDeer.temperature} ℃
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">今日步数:</span>
                <span className="font-mono text-amber-200">
                  {selectedDeer.dailySteps.toLocaleString()} 步
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                setIsPlayingTrack(true);
                setTrackProgress(0);
              }}
              className="w-full py-1.5 rounded-xl bg-emerald-500/90 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isPlayingTrack ? 'animate-spin' : ''}`} />
              <span>{isPlayingTrack ? `三维轨迹回放中 ${trackProgress}%` : '三维放牧轨迹回放'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ===================== 悬浮「图层」控件（严格联动 --center-left / --layer-panel-w，并自动在并排/内嵌子菜单间切换） ===================== */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute z-30 flex items-start gap-2 transition-all duration-300"
        style={{
          top: 'calc(var(--cockpit-top-offset, 64px) + var(--control-bar-h, 36px) + var(--panel-gap, 10px))',
          left: 'var(--center-left, 320px)',
          maxHeight:
            'calc(100vh - var(--cockpit-top-offset, 64px) - var(--control-bar-h, 36px) - var(--bottom-monitor-h, 150px) - var(--edge-gap, 12px) * 2 - var(--panel-gap, 10px) * 2)',
        }}
      >
        <div
          className={`${glassSurface} rounded-2xl border shadow-[0_10px_28px_rgba(9,26,44,0.28)] overflow-y-auto overflow-x-hidden cockpit-scroll transition-all`}
          style={{
            width: isLayerExpanded ? 'var(--layer-panel-w, 144px)' : 'auto',
          }}
        >
          <button
            type="button"
            onClick={() => {
              userToggledLayerRef.current = true;
              setIsLayerExpanded((v) => !v);
            }}
            className="w-full px-2.5 py-1.5 flex items-center justify-between gap-2 font-semibold text-sky-100 hover:bg-white/6 cursor-pointer transition-colors whitespace-nowrap"
            style={{ fontSize: 'var(--body-fs, 12px)' }}
            title={isLayerExpanded ? '收起图层开关' : '展开图层开关'}
          >
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span>图层</span>
            </span>
            {isLayerExpanded ? (
              <ChevronUp className="w-3.5 h-3.5 text-sky-200/75 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-sky-200/75 shrink-0" />
            )}
          </button>

          {isLayerExpanded && (
            <div
              className="px-2 pb-2 pt-1.5 border-t border-white/10 space-y-1.5"
              style={{ fontSize: 'var(--body-fs, 12px)' }}
            >
              <button
                type="button"
                onClick={() => setShowDeerLayer((v) => !v)}
                className="w-full px-2 py-1.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 flex items-center justify-between cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-1.5 text-slate-100 font-medium">
                  <Activity className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>鹿只</span>
                </span>
                <span
                  className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                    showDeerLayer ? 'bg-emerald-400 justify-end' : 'bg-slate-600/80 justify-start'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowDeviceLayer((v) => !v)}
                className="w-full px-2 py-1.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 flex items-center justify-between cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-1.5 text-slate-100 font-medium">
                  <Cpu className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span>设备</span>
                </span>
                <span
                  className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                    showDeviceLayer ? 'bg-sky-400 justify-end' : 'bg-slate-600/80 justify-start'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
                </span>
              </button>

              {/* 紧凑净空下：设备子分类内嵌于主图层卡片内，避免横向侵占中间 3D 视野 */}
              {useInlineSubLayer && showDeviceLayer && (
                <div className="pl-1.5 pt-0.5 pb-1 grid grid-cols-2 gap-1">
                  {(
                    [
                      { key: 'all', label: '全部' },
                      { key: 'passage_reader', label: '通道' },
                      { key: 'base_station', label: '基站' },
                      { key: 'camera', label: '监控' },
                    ] as const
                  ).map((opt) => {
                    const active = deviceSubLayer === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setDeviceSubLayer(opt.key)}
                        className={`px-1.5 py-1 rounded-lg text-center transition-colors cursor-pointer whitespace-nowrap text-[10.5px] ${
                          active
                            ? 'bg-sky-400/28 border border-sky-300/65 text-white font-semibold'
                            : 'bg-white/5 text-slate-200/85 hover:bg-white/12 hover:text-white border border-transparent'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowRegionLayer((v) => !v)}
                className="w-full px-2 py-1.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 flex items-center justify-between cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-1.5 text-slate-100 font-medium">
                  <MapIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>区域</span>
                </span>
                <span
                  className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                    showRegionLayer ? 'bg-sky-400 justify-end' : 'bg-slate-600/80 justify-start'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
                </span>
              </button>
            </div>
          )}
        </div>

        {/* 宽屏净空充足时：设备子分类侧挂联动显示 */}
        {isLayerExpanded && showDeviceLayer && !useInlineSubLayer && (
          <div
            className={`mt-8 ${glassSurface} rounded-2xl border shadow-[0_10px_28px_rgba(9,26,44,0.28)] p-1.5 space-y-1`}
            style={{ width: 'var(--layer-sub-w, 108px)' }}
          >
            {(
              [
                { key: 'all', label: '全部设备' },
                { key: 'passage_reader', label: '通道识别器' },
                { key: 'base_station', label: '定位主基站' },
                { key: 'camera', label: '监控摄像头' },
              ] as const
            ).map((opt) => {
              const active = deviceSubLayer === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setDeviceSubLayer(opt.key)}
                  className={`w-full px-2 py-1.5 rounded-xl text-left transition-colors cursor-pointer whitespace-nowrap text-[11px] ${
                    active
                      ? 'bg-sky-400/25 border border-sky-300/60 text-white font-semibold'
                      : 'text-slate-200/85 hover:bg-white/10 hover:text-white border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ===================== 中间舞台顶部控制条（严格约束于 --center-left ~ --center-right，@container 自适应紧凑） ===================== */}
      <div
        className="@container pointer-events-none absolute z-30 flex justify-center transition-all duration-300"
        style={{
          top: 'var(--cockpit-top-offset, 64px)',
          left: 'var(--center-left, 320px)',
          right: 'var(--center-right, 320px)',
        }}
      >
        <div
          className={`pointer-events-auto flex items-center gap-0.5 @[520px]:gap-1 px-1.5 @[520px]:px-2 rounded-full ${glassSurface} border shadow-[0_10px_28px_rgba(8,26,44,0.26)] max-w-full overflow-x-auto no-scrollbar`}
          style={{
            height: 'var(--control-bar-h, 36px)',
            fontSize: 'var(--micro-fs, 11px)',
          }}
        >
          <button
            type="button"
            onClick={() => triggerPreset('reset')}
            className={`px-2 @[520px]:px-2.5 py-1 rounded-full flex items-center gap-1 cursor-pointer transition-all whitespace-nowrap shrink-0 ${
              activePresetId === 'reset' && !autoCruise
                ? 'bg-sky-400/30 text-white border border-sky-200/60 font-semibold shadow-xs'
                : 'text-slate-100/85 hover:text-white hover:bg-white/10 border border-transparent'
            }`}
            title="全景航拍视角"
          >
            <Compass className="w-3 h-3 text-sky-200 shrink-0" />
            <span className="hidden @[400px]:inline">全景航拍</span>
            <span className="@[400px]:hidden">全景</span>
          </button>

          <button
            type="button"
            onClick={() => triggerPreset('topdown')}
            className={`px-2 @[520px]:px-2.5 py-1 rounded-full flex items-center gap-1 cursor-pointer transition-all whitespace-nowrap shrink-0 ${
              activePresetId === 'topdown' && !autoCruise
                ? 'bg-sky-400/30 text-white border border-sky-200/60 font-semibold shadow-xs'
                : 'text-slate-100/85 hover:text-white hover:bg-white/10 border border-transparent'
            }`}
            title="正射俯瞰视角"
          >
            <Maximize className="w-3 h-3 text-sky-200 shrink-0" />
            <span className="hidden @[400px]:inline">正射俯瞰</span>
            <span className="@[400px]:hidden">俯瞰</span>
          </button>

          <button
            type="button"
            onClick={() => triggerPreset('mountain')}
            className={`px-2 @[520px]:px-2.5 py-1 rounded-full flex items-center gap-1 cursor-pointer transition-all whitespace-nowrap shrink-0 ${
              activePresetId === 'mountain' && !autoCruise
                ? 'bg-sky-400/30 text-white border border-sky-200/60 font-semibold shadow-xs'
                : 'text-slate-100/85 hover:text-white hover:bg-white/10 border border-transparent'
            }`}
            title="后山放牧区视角"
          >
            <Mountain className="w-3 h-3 text-emerald-200 shrink-0" />
            <span className="hidden @[400px]:inline">后山牧区</span>
            <span className="@[400px]:hidden">后山</span>
          </button>

          <span className="w-px h-3.5 bg-white/20 mx-0.5 shrink-0" />

          {/* 自动巡航展示开关 */}
          <button
            type="button"
            onClick={() => {
              const next = !autoCruise;
              onAutoCruiseChange(next);
              if (next) setActivePresetId(null);
            }}
            className={`px-2 @[520px]:px-2.5 py-1 rounded-full flex items-center gap-1 cursor-pointer transition-all whitespace-nowrap shrink-0 ${
              autoCruise
                ? 'bg-emerald-400/28 text-emerald-100 border border-emerald-300/65 font-semibold shadow-[0_0_12px_rgba(52,211,153,0.28)]'
                : 'text-slate-100/85 hover:text-white hover:bg-white/10 border border-transparent'
            }`}
            title="开启或暂停三维场景自动巡航展示（鼠标拖拽可随时接管视角）"
          >
            {autoCruise ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse shrink-0" />
                <Pause className="w-3 h-3 text-emerald-200 shrink-0" />
                <span>巡航中</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 text-emerald-200 shrink-0" />
                <span className="hidden @[440px]:inline">自动巡航</span>
                <span className="@[440px]:hidden">巡航</span>
              </>
            )}
          </button>

          <span className="w-px h-3.5 bg-white/20 mx-0.5 shrink-0" />

          {/* 高画质 / 低配流畅 实时切换 */}
          <button
            type="button"
            onClick={() => onQualityModeChange(isLowQuality ? 'high' : 'low')}
            className={`px-2 @[520px]:px-2.5 py-1 rounded-full flex items-center gap-1 cursor-pointer transition-all whitespace-nowrap shrink-0 ${
              isLowQuality
                ? 'bg-amber-400/25 text-amber-100 border border-amber-300/60 font-semibold'
                : 'text-slate-100/85 hover:text-white hover:bg-white/10 border border-transparent'
            }`}
            title={
              isLowQuality
                ? '当前为低配流畅模式（已关闭阴影、磨砂与高分辨率渲染以降低硬件开销），点击切回标准画质'
                : '当前为标准高画质模式，低配置电脑可点击一键切换为流畅模式'
            }
          >
            {isLowQuality ? (
              <Gauge className="w-3 h-3 text-amber-300 shrink-0" />
            ) : (
              <Sparkles className="w-3 h-3 text-sky-200 shrink-0" />
            )}
            <span className="hidden @[480px]:inline">{isLowQuality ? '低配流畅' : '标准画质'}</span>
            <span className="@[480px]:hidden">{isLowQuality ? '低配' : '高清'}</span>
            {fps > 0 && (
              <span className="text-[10px] font-mono tabular-nums text-sky-200/80 ml-0.5 hidden @[620px]:inline">
                {fps}FPS
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
