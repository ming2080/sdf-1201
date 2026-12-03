import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  DeerRecord,
  HouseInfo,
  DeviceInfo,
  AlarmItem,
  CameraPoint,
  BaseStationZone,
  PassageTimeConfig,
} from '../../types/deer';
import { DeerFarm3DScene, ProjectedPin, ThreeCameraPreset } from './DeerFarm3DScene';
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
}

const ZONE_COLOR_STYLES: Record<
  BaseStationZone['statusColor'],
  { bg: string; border: string; text: string; dot: string; ringHex: string; badgeBg: string }
> = {
  cyan: {
    bg: 'bg-[#081c30]/94',
    border: 'border-cyan-400/80',
    text: 'text-cyan-200',
    dot: 'bg-cyan-400',
    ringHex: '#22d3ee',
    badgeBg: 'from-cyan-500 to-sky-600',
  },
  emerald: {
    bg: 'bg-[#082224]/94',
    border: 'border-emerald-400/80',
    text: 'text-emerald-200',
    dot: 'bg-emerald-400',
    ringHex: '#34d399',
    badgeBg: 'from-emerald-500 to-teal-600',
  },
  amber: {
    bg: 'bg-[#22190a]/94',
    border: 'border-amber-400/80',
    text: 'text-amber-200',
    dot: 'bg-amber-400',
    ringHex: '#fbbf24',
    badgeBg: 'from-amber-500 to-orange-600',
  },
  rose: {
    bg: 'bg-[#250d17]/94',
    border: 'border-rose-400/85',
    text: 'text-rose-200',
    dot: 'bg-rose-400',
    ringHex: '#fb7185',
    badgeBg: 'from-rose-500 to-red-600',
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
}) => {
  // 图层三开关（鹿只 / 设备 / 区域）及设备子菜单
  const [showDeerLayer, setShowDeerLayer] = useState(true);
  const [showDeviceLayer, setShowDeviceLayer] = useState(true);
  const [showRegionLayer, setShowRegionLayer] = useState(true);
  const [internalSubLayer, setInternalSubLayer] = useState<DeviceSubLayer>('all');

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
  const [activePresetId, setActivePresetId] = useState<'reset' | 'topdown' | 'mountain'>('reset');

  // 外部列表点击触发 3D 视角飞行聚焦
  useEffect(() => {
    if (!externalFocusRequest) return;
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
  }, [externalFocusRequest, baseStations, onSelectDeer]);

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

  const triggerPreset = (presetId: 'reset' | 'topdown' | 'mountain') => {
    setActivePresetId(presetId);
    setCameraPreset({
      id: presetId,
      targetPct: { x: 50, y: 44 },
      nonce: Date.now(),
    });
  };

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#0a1b2d]">
      {/* ===================== Three.js 三维实景数字孪生背景 ===================== */}
      <DeerFarm3DScene
        baseStations={baseStations}
        cameras={cameras}
        deers={deers}
        showDeerLayer={showDeerLayer}
        showRegionLayer={showRegionLayer}
        isPlayingTrack={isPlayingTrack}
        trackProgress={trackProgress}
        cameraPreset={cameraPreset}
        onProjectedUpdate={handleProjectedUpdate}
        onCanvasBackgroundClick={handleBackgroundClick}
      />

      {/* 边缘氛围暗角遮罩（不阻挡鼠标拖拽，增强四周 HUD 可读性） */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 48%, rgba(8,22,38,0) 48%, rgba(7,17,30,0.58) 100%)',
        }}
      />

      {/* ===================== 3D 屏幕投影交互标注层 ===================== */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
        {/* 1. 定位基站标注（白底红/青信号图标 + 实时人数色块） */}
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
                  {/* 顶部数值芯片 */}
                  <div
                    className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full border ${
                      style.bg
                    } ${style.border} shadow-lg ${
                      isSelected ? 'ring-2 ring-white scale-110' : 'group-hover:scale-105'
                    } transition-transform`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                    <span className="text-[10px] font-medium text-slate-100 whitespace-nowrap">
                      {bs.shortLabel}
                    </span>
                    <span className={`text-xs font-black font-mono tabular-nums ${style.text}`}>
                      {bs.perceivedCount}
                    </span>
                  </div>

                  {/* 参考图样式白底信号圆标 */}
                  <div
                    className="mt-1 w-6 h-6 rounded-full bg-white flex items-center justify-center shadow-lg border-2"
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
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#091c2f]/95 border border-amber-400/85 shadow-[0_4px_18px_rgba(251,191,36,0.35)] hover:scale-105 transition-transform">
                  <div className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                    <ArrowRightLeft className="w-3 h-3" />
                  </div>
                  <span className="text-[10px] font-bold text-amber-200 whitespace-nowrap">
                    通道识别
                  </span>
                  <span className="text-[10px] font-mono text-white tabular-nums whitespace-nowrap">
                    <strong className="text-cyan-300">{herdStats.inHouseCount}</strong>/
                    <strong className="text-amber-300">{herdStats.outOfPenCount}</strong>
                  </span>
                </div>
              </div>
            );
          })()}

        {/* 3. 全场摄像头点位（点击打开实时监控视频流） */}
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
                    className={`w-6.5 h-6.5 rounded-full flex items-center justify-center border-2 border-white shadow-lg transition-transform group-hover:scale-120 ${
                      isAlert ? 'bg-rose-600' : 'bg-[#ea580c]'
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5 text-white" />
                  </div>
                  <span className="mt-0.5 px-1.5 py-0.2 rounded bg-[#071828]/90 border border-cyan-400/40 text-[9px] font-mono font-bold text-cyan-200 whitespace-nowrap">
                    {cam.id}
                  </span>
                </div>

                {/* Hover 提示卡片 */}
                <div className="hidden group-hover:block absolute bottom-12 left-1/2 -translate-x-1/2 bg-[#081a2b]/96 text-white text-[11px] px-3 py-2 rounded-xl border border-cyan-400/60 shadow-2xl whitespace-nowrap z-50 pointer-events-none">
                  <div className="font-bold text-cyan-300 flex items-center gap-1.5">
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
                  isSelected ? 'scale-135 ring-2 ring-cyan-300 z-30' : 'hover:scale-120'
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
          className="absolute z-40 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          <div className="w-[295px] bg-[#081b2d]/96 rounded-xl border border-cyan-400/65 shadow-2xl p-4 text-white text-xs space-y-3">
            <div className="flex items-start justify-between pb-2 border-b border-cyan-500/25">
              <div>
                <div className="text-sm font-bold text-cyan-200">{selectedStation.name}</div>
                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                  {selectedStation.code} ·{' '}
                  {selectedStation.zoneType === 'house' ? '鹿舍定位基站' : '后山外围定位基站'}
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
              <div className="bg-[#0c243a] p-2.5 rounded-lg border border-cyan-500/20">
                <div className="text-[10px] text-slate-400 font-sans">本小时感知鹿只</div>
                <div className="text-lg font-black text-cyan-300 tabular-nums mt-0.5">
                  {selectedStation.perceivedCount} 头
                </div>
              </div>
              <div className="bg-[#0c243a] p-2.5 rounded-lg border border-cyan-500/20">
                <div className="text-[10px] text-slate-400 font-sans">整点感知时间</div>
                <div className="text-sm font-bold text-emerald-300 tabular-nums mt-1.5">
                  {selectedStation.lastSyncHour}
                </div>
              </div>
            </div>

            {selectedStation.sampleTagIds.length > 0 ? (
              <div className="space-y-1.5">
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
                        className="px-2 py-0.5 rounded-md bg-cyan-950 hover:bg-cyan-800 border border-cyan-500/40 font-mono text-[10px] text-cyan-200 cursor-pointer"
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

      {/* ===================== 通道识别读卡器详情弹窗（无模拟信息） ===================== */}
      {showPassagePopup && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute z-40 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          <div className="w-[305px] bg-[#081b2d]/96 rounded-xl border border-amber-400/70 shadow-2xl p-4 text-white text-xs space-y-3">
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

            <div className="grid grid-cols-3 gap-2 font-mono text-center">
              <div className="bg-[#0c243a] p-2 rounded-lg border border-cyan-500/25">
                <div className="text-[10px] text-slate-400 font-sans">绑定耳标</div>
                <div className="text-base font-black text-white tabular-nums mt-0.5">
                  {herdStats.totalBoundTags}
                </div>
              </div>
              <div className="bg-[#0c243a] p-2 rounded-lg border border-cyan-500/25">
                <div className="text-[10px] text-slate-400 font-sans">在栏鹿只</div>
                <div className="text-base font-black text-cyan-300 tabular-nums mt-0.5">
                  {herdStats.inHouseCount}
                </div>
              </div>
              <div className="bg-[#0c243a] p-2 rounded-lg border border-amber-500/25">
                <div className="text-[10px] text-slate-400 font-sans">离栏鹿只</div>
                <div className="text-base font-black text-amber-300 tabular-nums mt-0.5">
                  {herdStats.outOfPenCount}
                </div>
              </div>
            </div>

            <div className="text-[11px] text-slate-300 flex items-center justify-between font-mono">
              <span>
                上午: {passageConfig.morningStart}-{passageConfig.morningEnd}
              </span>
              <span>
                傍晚: {passageConfig.eveningStart}-{passageConfig.eveningEnd}
              </span>
            </div>

            <button
              onClick={onNavigateToPassageConfig}
              className="w-full py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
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
          className="absolute z-40 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          <div className="w-[295px] bg-[#081d2b]/96 rounded-xl border border-teal-400/80 shadow-2xl p-4 text-white text-xs select-text">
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
            </div>

            <button
              onClick={() => {
                setIsPlayingTrack(true);
                setTrackProgress(0);
              }}
              className="w-full py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isPlayingTrack ? 'animate-spin' : ''}`} />
              <span>{isPlayingTrack ? `三维轨迹回放中 ${trackProgress}%` : '三维放牧轨迹回放'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ===================== 悬浮「图层」控件（严格对照参考截图，无 backdrop-blur 保障 3D FPS） ===================== */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute z-35 flex items-start gap-2 transition-all duration-300 ${
          isLeftPanelVisible ? 'top-[132px] left-[332px]' : 'top-16 left-4'
        }`}
      >
        <div className="w-[146px] bg-[#091c2f]/94 rounded-xl border border-cyan-500/35 shadow-2xl overflow-hidden">
          <div className="px-3 py-2 border-b border-cyan-500/20 flex items-center gap-1.5 text-xs font-bold text-cyan-200">
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span>图层</span>
          </div>

          <div className="p-2 space-y-1.5 text-xs">
            <button
              type="button"
              onClick={() => setShowDeerLayer((v) => !v)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#0d263e] hover:bg-[#133352] border border-cyan-500/25 flex items-center justify-between cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-1.5 text-slate-200 font-medium">
                <Activity className="w-3.5 h-3.5 text-cyan-300" />
                <span>鹿只</span>
              </span>
              <span
                className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                  showDeerLayer ? 'bg-cyan-500 justify-end' : 'bg-slate-600 justify-start'
                }`}
              >
                <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowDeviceLayer((v) => !v)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#0d263e] hover:bg-[#133352] border border-cyan-500/25 flex items-center justify-between cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-1.5 text-slate-200 font-medium">
                <Cpu className="w-3.5 h-3.5 text-cyan-300" />
                <span>设备</span>
              </span>
              <span
                className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                  showDeviceLayer ? 'bg-cyan-500 justify-end' : 'bg-slate-600 justify-start'
                }`}
              >
                <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowRegionLayer((v) => !v)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#0d263e] hover:bg-[#133352] border border-cyan-500/25 flex items-center justify-between cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-1.5 text-slate-200 font-medium">
                <MapIcon className="w-3.5 h-3.5 text-cyan-300" />
                <span>区域</span>
              </span>
              <span
                className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                  showRegionLayer ? 'bg-cyan-500 justify-end' : 'bg-slate-600 justify-start'
                }`}
              >
                <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
              </span>
            </button>
          </div>
        </div>

        {showDeviceLayer && (
          <div className="mt-10 w-[110px] bg-[#091c2f]/94 rounded-xl border border-cyan-500/35 shadow-2xl p-1.5 space-y-1 text-xs">
            {(
              [
                { key: 'all', label: '全部' },
                { key: 'passage_reader', label: '通道识别器' },
                { key: 'base_station', label: '主基站' },
                { key: 'camera', label: '摄像头' },
              ] as const
            ).map((opt) => {
              const active = deviceSubLayer === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setDeviceSubLayer(opt.key)}
                  className={`w-full px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#123656] border border-cyan-400/75 text-cyan-200 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ===================== 顶部居中：简洁三维视角切换控制条 ===================== */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 px-2 py-1 rounded-full bg-[#091b2e]/92 border border-cyan-500/35 shadow-xl text-[11px]">
        <button
          type="button"
          onClick={() => triggerPreset('reset')}
          className={`px-2.5 py-1 rounded-full flex items-center gap-1 cursor-pointer transition-colors ${
            activePresetId === 'reset'
              ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/60 font-semibold'
              : 'text-slate-300 hover:text-white border border-transparent'
          }`}
        >
          <Compass className="w-3 h-3" />
          <span>全景航拍</span>
        </button>
        <button
          type="button"
          onClick={() => triggerPreset('topdown')}
          className={`px-2.5 py-1 rounded-full flex items-center gap-1 cursor-pointer transition-colors ${
            activePresetId === 'topdown'
              ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/60 font-semibold'
              : 'text-slate-300 hover:text-white border border-transparent'
          }`}
        >
          <Maximize className="w-3 h-3" />
          <span>正射俯瞰</span>
        </button>
        <button
          type="button"
          onClick={() => triggerPreset('mountain')}
          className={`px-2.5 py-1 rounded-full flex items-center gap-1 cursor-pointer transition-colors ${
            activePresetId === 'mountain'
              ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/60 font-semibold'
              : 'text-slate-300 hover:text-white border border-transparent'
          }`}
        >
          <Mountain className="w-3 h-3" />
          <span>后山牧区</span>
        </button>
      </div>
    </div>
  );
};
