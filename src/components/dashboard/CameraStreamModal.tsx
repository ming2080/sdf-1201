import React, { useState, useEffect } from 'react';
import { CameraPoint, QuadVideoConfig } from '../../types/deer';
import {
  X,
  Video,
  Camera,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Grid2x2,
  Check,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface CameraStreamModalProps {
  camera: CameraPoint | null;
  allCameras: CameraPoint[];
  quadConfig: QuadVideoConfig;
  onClose: () => void;
  onSelectCamera: (camera: CameraPoint) => void;
  onAssignToQuadSlot: (slotIndex: 0 | 1 | 2 | 3, cameraId: string) => void;
}

export const CameraStreamModal: React.FC<CameraStreamModalProps> = ({
  camera,
  allCameras,
  quadConfig,
  onClose,
  onSelectCamera,
  onAssignToQuadSlot,
}) => {
  const [liveTime, setLiveTime] = useState('');
  const [ptzZoom, setPtzZoom] = useState(1);
  const [ptzOffset, setPtzOffset] = useState({ x: 0, y: 0 });
  const [showAiOverlay, setShowAiOverlay] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setPtzZoom(1);
    setPtzOffset({ x: 0, y: 0 });
    setImgFailed(false);
  }, [camera?.id]);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      setLiveTime(
        `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
          now.getHours()
        )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
      );
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!camera) return null;

  const triggerToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(null), 2200);
  };

  const panStep = (dx: number, dy: number) => {
    setPtzOffset((prev) => ({
      x: Math.max(-14, Math.min(14, prev.x + dx)),
      y: Math.max(-10, Math.min(10, prev.y + dy)),
    }));
  };

  const currentQuadSlot = quadConfig.cameraIds.indexOf(camera.id);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-[#071620] border border-cyan-500/40 rounded-2xl shadow-2xl overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶栏 */}
        <div className="px-5 py-3.5 bg-[#091f2c] border-b border-cyan-500/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center shrink-0">
              <Video className="w-4.5 h-4.5 text-cyan-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white truncate">{camera.name}</h3>
                <span className="text-[11px] font-mono text-cyan-300 shrink-0">{camera.code}</span>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-2 truncate">
                <span>{camera.zone}</span>
                <span>·</span>
                <span>{camera.locationDesc}</span>
                <span>·</span>
                <span className="font-mono text-slate-300">{camera.ip}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowAiOverlay(!showAiOverlay)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                showAiOverlay
                  ? 'bg-cyan-600/25 border-cyan-400/60 text-cyan-200'
                  : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              AI目标框: {showAiOverlay ? '开启' : '关闭'}
            </button>
            <button
              onClick={() => triggerToast(`已抓拍高清现场图片并归档 (${camera.code})`)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5 text-cyan-400" />
              <span>抓拍留存</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
              title="关闭视频监控"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 主体区域：左侧高清视频流 + 右侧云台与点位切换 */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* 视频播放视口 (8列) */}
          <div className="lg:col-span-8 p-4 bg-[#040c12] flex flex-col justify-between">
            <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-950 border border-cyan-500/25">
              {!imgFailed ? (
                <img
                  src={camera.snapshotImage}
                  alt={camera.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover transition-transform duration-200 ease-out"
                  style={{
                    transform: `scale(${ptzZoom}) translate(${ptzOffset.x}%, ${ptzOffset.y}%)`,
                  }}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-cyan-950 text-slate-300 gap-2">
                  <Video className="w-10 h-10 text-cyan-400" />
                  <span className="text-sm font-medium">{camera.name}</span>
                  <span className="text-xs font-mono text-slate-400">{camera.streamUrl}</span>
                </div>
              )}

              {/* 顶部OSD信息叠加层 */}
              <div className="absolute inset-x-0 top-0 px-3.5 py-2.5 bg-gradient-to-b from-black/80 via-black/40 to-transparent flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2 text-white">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  <span className="font-bold">LIVE</span>
                  <span className="text-slate-300">{camera.id}</span>
                  <span className="text-cyan-300">{camera.zone}</span>
                </div>
                <div className="text-slate-100 tabular-nums">{liveTime}</div>
              </div>

              {/* AI 行为识别框叠加 */}
              {showAiOverlay && (
                <>
                  <div className="absolute left-[22%] top-[44%] w-32 h-24 border border-cyan-400/90 rounded-sm pointer-events-none">
                    <div className="bg-cyan-950/85 text-cyan-200 text-[10px] font-mono px-1.5 py-0.5 inline-block">
                      梅花鹿 #001 · 正常
                    </div>
                  </div>
                  <div className="absolute right-[24%] top-[48%] w-28 h-22 border border-emerald-400/90 rounded-sm pointer-events-none">
                    <div className="bg-emerald-950/85 text-emerald-200 text-[10px] font-mono px-1.5 py-0.5 inline-block">
                      目标置信 98.4%
                    </div>
                  </div>
                </>
              )}

              {/* 底部流媒体信息条 */}
              <div className="absolute inset-x-0 bottom-0 px-3.5 py-2 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-center justify-between text-[11px] font-mono text-slate-200">
                <div className="flex items-center gap-3">
                  <span>{camera.resolution}</span>
                  <span>{camera.fps} FPS</span>
                  <span>H.265</span>
                  <span className="text-cyan-300 font-sans">{camera.aiTag}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>变倍 {ptzZoom.toFixed(1)}x</span>
                  <button
                    onClick={() => setIsMuted(!isMuted)}
                    className="p-1 rounded hover:bg-white/15 cursor-pointer"
                    title={isMuted ? '开启现场拾音' : '静音'}
                  >
                    {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-300" />}
                  </button>
                </div>
              </div>

              {/* 操作反馈提示 */}
              {actionToast && (
                <div className="absolute top-12 left-1/2 -translate-x-1/2 bg-emerald-600/95 text-white px-3.5 py-1.5 rounded-lg text-xs font-medium shadow-xl flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  <span>{actionToast}</span>
                </div>
              )}
            </div>

            {/* 推流地址与健康态 */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
              <span className="truncate">RTSP: {camera.streamUrl}</span>
              <span className="text-emerald-400 font-sans flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                边缘网关低延迟拉流中
              </span>
            </div>
          </div>

          {/* 右侧控制栏：PTZ云台 + 四宫格快速指派 + 全场摄像机切换列表 (4列) */}
          <div className="lg:col-span-4 bg-[#081a24] border-l border-cyan-500/20 p-4 flex flex-col justify-between gap-4">
            {/* 云台 PTZ 控制 */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-300">云台 PTZ 远程调焦</span>
                <button
                  onClick={() => {
                    setPtzZoom(1);
                    setPtzOffset({ x: 0, y: 0 });
                  }}
                  className="text-[11px] text-slate-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> 复位
                </button>
              </div>
              <div className="flex items-center justify-between gap-3 bg-[#06131c] p-3 rounded-xl border border-cyan-500/20">
                <div className="grid grid-cols-3 gap-1 w-28">
                  <div />
                  <button
                    onClick={() => panStep(0, 4)}
                    className="h-8 rounded bg-slate-800 hover:bg-cyan-700 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <div />
                  <button
                    onClick={() => panStep(5, 0)}
                    className="h-8 rounded bg-slate-800 hover:bg-cyan-700 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setPtzOffset({ x: 0, y: 0 })}
                    className="h-8 rounded bg-slate-900 border border-cyan-500/30 text-[10px] font-mono text-cyan-300 cursor-pointer"
                  >
                    归中
                  </button>
                  <button
                    onClick={() => panStep(-5, 0)}
                    className="h-8 rounded bg-slate-800 hover:bg-cyan-700 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <div />
                  <button
                    onClick={() => panStep(0, -4)}
                    className="h-8 rounded bg-slate-800 hover:bg-cyan-700 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <div />
                </div>

                <div className="flex-1 space-y-2">
                  <button
                    onClick={() => setPtzZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(1))))}
                    className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-cyan-700 text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" /> 放大变倍
                  </button>
                  <button
                    onClick={() => setPtzZoom((z) => Math.max(1, Number((z - 0.2).toFixed(1))))}
                    className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-cyan-700 text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" /> 缩小视角
                  </button>
                </div>
              </div>
            </div>

            {/* 指派到大屏四宫格窗口 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                  <Grid2x2 className="w-3.5 h-3.5" /> 投放至大屏四宫格
                </span>
                {currentQuadSlot !== -1 && (
                  <span className="text-[11px] text-emerald-400">当前在 画面 {currentQuadSlot + 1}</span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {([0, 1, 2, 3] as const).map((slotIdx) => {
                  const isAssigned = quadConfig.cameraIds[slotIdx] === camera.id;
                  return (
                    <button
                      key={slotIdx}
                      onClick={() => {
                        onAssignToQuadSlot(slotIdx, camera.id);
                        triggerToast(`已将 ${camera.id} 设为大屏四宫格画面 ${slotIdx + 1}`);
                      }}
                      className={`py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        isAssigned
                          ? 'bg-cyan-600 border-cyan-400 text-white'
                          : 'bg-[#06131c] border-cyan-500/25 text-slate-300 hover:border-cyan-400'
                      }`}
                    >
                      画面 {slotIdx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 快速切换全场其他摄像机 */}
            <div className="space-y-2 flex-1 min-h-0 flex flex-col">
              <span className="text-xs font-bold text-cyan-300">全场监控点位切换 ({allCameras.length} 路)</span>
              <div className="overflow-y-auto max-h-44 space-y-1 pr-1">
                {allCameras.map((c) => {
                  const active = c.id === camera.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => onSelectCamera(c)}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'bg-cyan-600/30 border border-cyan-400/60 text-white font-semibold'
                          : 'bg-[#06131c] border border-transparent hover:border-cyan-500/30 text-slate-300'
                      }`}
                    >
                      <span className="truncate pr-2">
                        <span className="font-mono text-cyan-400 mr-1.5">{c.id}</span>
                        {c.name}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">{c.zone.slice(0, 4)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
