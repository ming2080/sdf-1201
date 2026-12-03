import React, { useState, useMemo } from 'react';
import {
  DeviceInfo,
  CameraPoint,
  QuadVideoConfig,
  QuadCorner,
  PassageTimeConfig,
  PassageReadRecord,
  BaseStationZone,
} from '../../types/deer';
import { computePassageStats } from '../../utils/passageStats';
import {
  Search,
  Radio,
  CheckCircle2,
  RefreshCw,
  Grid2x2,
  Clock,
  ArrowRightLeft,
  Monitor,
  Check,
  PlusCircle,
  CopyCheck,
} from 'lucide-react';

interface IotDeviceManagerProps {
  subTab: 'env' | 'video' | 'pda' | 'tag' | 'other';
  devices: DeviceInfo[];
  cameras: CameraPoint[];
  quadConfig: QuadVideoConfig;
  passageConfig: PassageTimeConfig;
  passageLogs: PassageReadRecord[];
  baseStations: BaseStationZone[];
  onUpdateQuadConfig: (next: QuadVideoConfig) => void;
  onUpdatePassageConfig: (next: PassageTimeConfig) => void;
  onSimulatePassageRead: (period: 'morning' | 'evening', duplicate?: boolean) => void;
  onGoToCockpit: () => void;
}

export const IotDeviceManager: React.FC<IotDeviceManagerProps> = ({
  subTab,
  devices,
  cameras,
  quadConfig,
  passageConfig,
  passageLogs,
  baseStations,
  onUpdateQuadConfig,
  onUpdatePassageConfig,
  onSimulatePassageRead,
  onGoToCockpit,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // 本地暂存通道时段表单
  const [draftPassage, setDraftPassage] = useState<PassageTimeConfig>(passageConfig);

  const showSavedNotice = (msg: string) => {
    setSavedBanner(msg);
    setTimeout(() => setSavedBanner(null), 2600);
  };

  const categoryMap = {
    env: '环境设备' as const,
    video: '可视化设备' as const,
    pda: 'PDA设备' as const,
    tag: '耳标设备' as const,
    other: '其他设备' as const,
  };

  const currentCategory = categoryMap[subTab];
  const filteredDevices = devices.filter((d) => {
    const matchCat = d.category === currentCategory;
    const matchSearch =
      d.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.name.includes(searchTerm) ||
      d.houseName.includes(searchTerm);
    return matchCat && matchSearch;
  });

  const passageStats = useMemo(
    () => computePassageStats(passageLogs, passageConfig),
    [passageLogs, passageConfig]
  );

  const handleQuadSlotChange = (slotIdx: 0 | 1 | 2 | 3, camId: string) => {
    const nextIds: [string, string, string, string] = [...quadConfig.cameraIds];
    nextIds[slotIdx] = camId;
    onUpdateQuadConfig({ ...quadConfig, cameraIds: nextIds });
    showSavedNotice(`已更新大屏四宫格「画面 ${slotIdx + 1}」为 ${camId}`);
  };

  const handleCornerSelect = (corner: QuadCorner) => {
    onUpdateQuadConfig({ ...quadConfig, corner });
    showSavedNotice('已更新四宫格在驾驶舱大屏的停靠角落');
  };

  const handleSavePassageConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdatePassageConfig(draftPassage);
    showSavedNotice(
      `时段已保存生效：上午 ${draftPassage.morningStart}-${draftPassage.morningEnd} / 傍晚 ${draftPassage.eveningStart}-${draftPassage.eveningEnd}`
    );
  };

  return (
    <div className="space-y-4">
      {/* 操作反馈横幅 */}
      {savedBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            {savedBanner}
          </span>
          <button
            onClick={onGoToCockpit}
            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5" />
            前往大屏查看效果
          </button>
        </div>
      )}

      {/* ===================== 专项配置 A：视频设备 — 大屏四宫格摄像机后台配置 ===================== */}
      {subTab === 'video' && (
        <div className="bg-white rounded-xl border border-[#d6e4db] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Grid2x2 className="w-4 h-4 text-emerald-700" />
                驾驶舱大屏「四宫格实时视频」后台配置
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                自由指定大屏四宫格显示的 4 路摄像机点位及四角停靠位置，修改后实时同步至指挥驾驶舱大屏。
              </p>
            </div>
            <button
              onClick={onGoToCockpit}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>立即前往驾驶舱预览四宫格</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* 左侧：4个画面的下拉配置 + 四角停靠位置 */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {([0, 1, 2, 3] as const).map((slotIdx) => (
                  <div key={slotIdx} className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      四宫格 · 画面 {slotIdx + 1}
                    </label>
                    <select
                      value={quadConfig.cameraIds[slotIdx]}
                      onChange={(e) => handleQuadSlotChange(slotIdx, e.target.value)}
                      className="w-full bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 px-3 py-2 rounded-lg focus:border-emerald-600 focus:bg-white focus:outline-none cursor-pointer"
                    >
                      {cameras.map((cam) => (
                        <option key={cam.id} value={cam.id}>
                          {cam.id} · {cam.name} ({cam.zone})
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              {/* 大屏四角停靠位置选择 */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-700">大屏四角显示位置</div>
                  <div className="text-[11px] text-slate-500">四宫格支持在大屏四个角任意一个角落停靠展示</div>
                </div>
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
                  {(
                    [
                      { key: 'top-left', label: '左上角' },
                      { key: 'top-right', label: '右上角' },
                      { key: 'bottom-left', label: '左下角' },
                      { key: 'bottom-right', label: '右下角' },
                    ] as const
                  ).map((c) => (
                    <button
                      key={c.key}
                      onClick={() => handleCornerSelect(c.key)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        quadConfig.corner === c.key
                          ? 'bg-emerald-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 右侧：四宫格实时效果预览缩略图 */}
            <div className="lg:col-span-5 bg-slate-900 rounded-xl p-2.5 border border-slate-700">
              <div className="flex items-center justify-between text-[11px] text-slate-300 mb-2 px-1">
                <span className="font-semibold">四宫格实时布局预览</span>
                <span className="font-mono text-emerald-400">
                  停靠：{quadConfig.corner === 'top-left' ? '左上角' : quadConfig.corner === 'top-right' ? '右上角' : quadConfig.corner === 'bottom-left' ? '左下角' : '右下角'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {quadConfig.cameraIds.map((camId, idx) => {
                  const cam = cameras.find((c) => c.id === camId) || cameras[0];
                  return (
                    <div
                      key={`${camId}-${idx}`}
                      className="relative aspect-video rounded-lg overflow-hidden bg-slate-950 border border-slate-700"
                    >
                      <img
                        src={cam.snapshotImage}
                        alt={cam.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 px-2 py-1 bg-gradient-to-t from-black/85 to-transparent text-[10px] text-white truncate">
                        <span className="font-mono text-cyan-300 mr-1">格{idx + 1}</span>
                        {cam.id} · {cam.zone}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== 专项配置 B：其他设备 — 通道识别器时段修改与去重规则配置 ===================== */}
      {subTab === 'other' && (
        <div className="bg-white rounded-xl border border-[#d6e4db] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-emerald-700" />
                通道识别器 · 外出 / 回栏统计时间段与去重配置
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                配置走道 RFID 通道识别读卡器的上午外出时段与傍晚回栏时段，系统自动按耳标 ID 去重，实时更新指挥大屏数据。
              </p>
            </div>
            <button
              onClick={onGoToCockpit}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>前往大屏核验统计</span>
            </button>
          </div>

          <form onSubmit={handleSavePassageConfig} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* A: 上午外出时段配置 */}
            <div className="lg:col-span-4 bg-[#f6faf7] border border-[#d6e4db] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-cyan-700" />
                  A. 早上外出统计时段
                </span>
                <span className="text-[11px] font-mono text-cyan-700">默认 08:00 - 09:00</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-600 mb-1">开始时间</label>
                  <input
                    type="time"
                    value={draftPassage.morningStart}
                    onChange={(e) => setDraftPassage({ ...draftPassage, morningStart: e.target.value })}
                    className="w-full bg-white border border-[#d6e4db] rounded-lg px-2.5 py-1.5 font-mono text-slate-800 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">结束时间</label>
                  <input
                    type="time"
                    value={draftPassage.morningEnd}
                    onChange={(e) => setDraftPassage({ ...draftPassage, morningEnd: e.target.value })}
                    className="w-full bg-white border border-[#d6e4db] rounded-lg px-2.5 py-1.5 font-mono text-slate-800 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[#e2ede6] flex items-center justify-between text-xs">
                <span className="text-slate-600">
                  原始读卡 <strong className="font-mono text-slate-900">{passageStats.morningRawCount}</strong> 次
                </span>
                <span className="text-cyan-800 font-semibold">
                  去重外出 <strong className="font-mono text-base tabular-nums">{passageStats.morningUniqueCount}</strong> 头
                </span>
              </div>
            </div>

            {/* B: 傍晚回栏时段配置 */}
            <div className="lg:col-span-4 bg-[#f6faf7] border border-[#d6e4db] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-700" />
                  B. 傍晚回栏统计时段
                </span>
                <span className="text-[11px] font-mono text-emerald-700">默认 17:00 - 18:00</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-600 mb-1">开始时间</label>
                  <input
                    type="time"
                    value={draftPassage.eveningStart}
                    onChange={(e) => setDraftPassage({ ...draftPassage, eveningStart: e.target.value })}
                    className="w-full bg-white border border-[#d6e4db] rounded-lg px-2.5 py-1.5 font-mono text-slate-800 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">结束时间</label>
                  <input
                    type="time"
                    value={draftPassage.eveningEnd}
                    onChange={(e) => setDraftPassage({ ...draftPassage, eveningEnd: e.target.value })}
                    className="w-full bg-white border border-[#d6e4db] rounded-lg px-2.5 py-1.5 font-mono text-slate-800 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[#e2ede6] flex items-center justify-between text-xs">
                <span className="text-slate-600">
                  原始读卡 <strong className="font-mono text-slate-900">{passageStats.eveningRawCount}</strong> 次
                </span>
                <span className="text-emerald-800 font-semibold">
                  去重回栏 <strong className="font-mono text-base tabular-nums">{passageStats.eveningUniqueCount}</strong> 头
                </span>
              </div>
            </div>

            {/* 右侧：保存按钮 + 模拟过鹿与去重验证 */}
            <div className="lg:col-span-4 flex flex-col justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-800">现场读卡与去重实时测试</div>
                <p className="text-[11px] text-slate-500">
                  模拟同一耳标反复经过走道时，原始流水增加但去重后的外出/回栏头数保持精准不重复。
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSimulatePassageRead('morning', false);
                      showSavedNotice('模拟新鹿只于上午时段通过走道：去重外出数 +1');
                    }}
                    className="px-2.5 py-1.5 bg-white hover:bg-cyan-50 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5 text-cyan-600" />
                    新鹿外出
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSimulatePassageRead('morning', true);
                      showSavedNotice('模拟已外出耳标重复刷卡：原始流水 +1，去重头数不变');
                    }}
                    className="px-2.5 py-1.5 bg-white hover:bg-amber-50 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <CopyCheck className="w-3.5 h-3.5 text-amber-600" />
                    重复刷卡去重
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors"
              >
                保存时间段配置并同步大屏
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 顶部过滤与统计栏 */}
      <div className="bg-white p-4 rounded-xl border border-[#d6e4db] flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={`搜索${currentCategory}编号/圈舍/机位号...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 pl-9 pr-3 py-1.5 rounded-lg w-72 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors"
            />
          </div>
          <span className="text-xs text-slate-500">
            在网设备: <strong className="text-emerald-700 font-mono font-bold tabular-nums">{filteredDevices.length}</strong> 台套
          </span>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <button
            onClick={() => showSavedNotice('已完成当前分类全部物联设备心跳巡检，通信状态均正常')}
            className="px-3 py-1.5 bg-[#f6faf7] hover:bg-[#ebf3ee] text-slate-700 rounded-lg flex items-center gap-1.5 border border-[#d6e4db] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-emerald-700" />
            <span>实时自检与心跳轮询</span>
          </button>
        </div>
      </div>

      {/* 设备数据列表 */}
      <div className="bg-white rounded-xl border border-[#d6e4db] overflow-hidden shadow-xs">
        {subTab === 'env' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">序号</th>
                  <th className="px-4 py-3">基地名称</th>
                  <th className="px-4 py-3">圈舍名称</th>
                  <th className="px-4 py-3">设备编号</th>
                  <th className="px-4 py-3">传感器名称</th>
                  <th className="px-4 py-3">设备类型</th>
                  <th className="px-4 py-3">机位号</th>
                  <th className="px-4 py-3">通信状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {filteredDevices.map((dev, idx) => (
                  <tr key={dev.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-400 font-sans">{idx + 1}</td>
                    <td className="px-4 py-3 font-sans text-slate-600">{dev.baseName}</td>
                    <td className="px-4 py-3 font-sans text-slate-900 font-medium">{dev.houseName}</td>
                    <td className="px-4 py-3 font-bold text-blue-700">{dev.code}</td>
                    <td className="px-4 py-3 font-sans text-slate-800">{dev.name}</td>
                    <td className="px-4 py-3 font-sans text-slate-600">{dev.type}</td>
                    <td className="px-4 py-3 text-amber-700">{dev.slotNo || '-'}</td>
                    <td className="px-4 py-3 font-sans">
                      <span className={dev.status === 'online' ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                        {dev.status === 'online' ? '正常在线' : '浓度告警'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'video' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">点位ID</th>
                  <th className="px-4 py-3">安装区域</th>
                  <th className="px-4 py-3">摄像机名称与安装位置</th>
                  <th className="px-4 py-3">设备编号</th>
                  <th className="px-4 py-3">IP地址</th>
                  <th className="px-4 py-3">大屏四宫格归属</th>
                  <th className="px-4 py-3 text-right">快捷指派四宫格</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {cameras
                  .filter(
                    (c) =>
                      c.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      c.name.includes(searchTerm) ||
                      c.zone.includes(searchTerm)
                  )
                  .map((cam) => {
                    const slotIdx = quadConfig.cameraIds.indexOf(cam.id);
                    return (
                      <tr key={cam.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 font-bold text-indigo-700">{cam.id}</td>
                        <td className="px-4 py-3 font-sans text-slate-900 font-medium">{cam.zone}</td>
                        <td className="px-4 py-3 font-sans">
                          <div className="text-slate-800 font-medium">{cam.name}</div>
                          <div className="text-[11px] text-slate-500">{cam.locationDesc}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{cam.code}</td>
                        <td className="px-4 py-3 text-slate-500">{cam.ip}</td>
                        <td className="px-4 py-3 font-sans">
                          {slotIdx !== -1 ? (
                            <span className="text-emerald-700 font-semibold">
                              已绑定 · 画面 {slotIdx + 1}
                            </span>
                          ) : (
                            <span className="text-slate-400">未加入四宫格</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-sans">
                          <div className="inline-flex items-center gap-1">
                            {([0, 1, 2, 3] as const).map((idx) => (
                              <button
                                key={idx}
                                onClick={() => handleQuadSlotChange(idx, cam.id)}
                                className={`px-2 py-1 rounded text-[11px] border transition-colors cursor-pointer ${
                                  quadConfig.cameraIds[idx] === cam.id
                                    ? 'bg-emerald-700 text-white border-emerald-700 font-semibold'
                                    : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-500 hover:text-emerald-700'
                                }`}
                              >
                                格{idx + 1}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'pda' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">PDA 编号</th>
                  <th className="px-4 py-3">所属基地名称</th>
                  <th className="px-4 py-3">所属圈舍区域</th>
                  <th className="px-4 py-3">设备类型</th>
                  <th className="px-4 py-3">电池电量</th>
                  <th className="px-4 py-3">状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {filteredDevices.map((dev) => (
                  <tr key={dev.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-bold text-amber-700">{dev.code}</td>
                    <td className="px-4 py-3 font-sans text-slate-600">{dev.baseName}</td>
                    <td className="px-4 py-3 font-sans text-slate-900 font-medium">{dev.houseName}</td>
                    <td className="px-4 py-3 font-sans text-slate-600">{dev.type}</td>
                    <td className="px-4 py-3 text-emerald-700 font-bold">{dev.battery}% (4000mAh)</td>
                    <td className="px-4 py-3 font-sans">
                      <span className="text-emerald-700 flex items-center gap-1 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> 巡检作业中
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'tag' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">耳标编号 (RFID)</th>
                  <th className="px-4 py-3">基地名称</th>
                  <th className="px-4 py-3">圈舍名称</th>
                  <th className="px-4 py-3">设备类型</th>
                  <th className="px-4 py-3">测温精度</th>
                  <th className="px-4 py-3">通信状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {filteredDevices.map((dev) => (
                  <tr key={dev.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-bold text-blue-700">{dev.code}</td>
                    <td className="px-4 py-3 font-sans text-slate-600">{dev.baseName}</td>
                    <td className="px-4 py-3 font-sans text-slate-900 font-medium">{dev.houseName}</td>
                    <td className="px-4 py-3 font-sans text-slate-600">{dev.type}</td>
                    <td className="px-4 py-3 text-emerald-700">±0.1℃</td>
                    <td className="px-4 py-3 font-sans">
                      <span className="text-emerald-700 flex items-center gap-1 font-medium">
                        <Radio className="w-3.5 h-3.5 text-blue-600" /> 正常上报
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'other' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">设备编号</th>
                  <th className="px-4 py-3">设备名称</th>
                  <th className="px-4 py-3">部署位置</th>
                  <th className="px-4 py-3">设备类型</th>
                  <th className="px-4 py-3">本小时感知/运行状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {filteredDevices.map((dev) => {
                  const matchedStation = baseStations.find((bs) => bs.code === dev.code);
                  return (
                    <tr key={dev.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-blue-700">{dev.code}</td>
                      <td className="px-4 py-3 font-sans text-slate-900 font-medium">{dev.name}</td>
                      <td className="px-4 py-3 font-sans text-slate-600">{dev.houseName}</td>
                      <td className="px-4 py-3 font-sans text-slate-600">{dev.type}</td>
                      <td className="px-4 py-3 font-sans">
                        {matchedStation ? (
                          <span className="text-emerald-700 font-medium">
                            整点 {matchedStation.lastSyncHour} 感知 {matchedStation.perceivedCount} 头
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-medium">{dev.lastActive}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
