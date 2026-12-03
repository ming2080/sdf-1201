import React, { useState, useMemo } from 'react';
import {
  SensorDataRecord,
  CameraPoint,
  PassageTimeConfig,
  PassageReadRecord,
  BaseStationZone,
  PdaModificationRecord,
} from '../../types/deer';
import { computePassageStats, timeToSeconds } from '../../utils/passageStats';
import { Search, Download, Video, PlusCircle } from 'lucide-react';

interface IotDataManagerProps {
  subTab: 'env' | 'video' | 'pda' | 'tag' | 'other';
  sensorData: {
    env: SensorDataRecord[];
    video: SensorDataRecord[];
    pda: SensorDataRecord[];
    tag: SensorDataRecord[];
    other: SensorDataRecord[];
  };
  cameras: CameraPoint[];
  passageConfig: PassageTimeConfig;
  passageLogs: PassageReadRecord[];
  baseStations: BaseStationZone[];
  pdaModifications: PdaModificationRecord[];
  onSimulatePassageRead: (period: 'morning' | 'evening', duplicate?: boolean) => void;
}

export const IotDataManager: React.FC<IotDataManagerProps> = ({
  subTab,
  sensorData,
  cameras,
  passageConfig,
  passageLogs,
  baseStations,
  pdaModifications,
  onSimulatePassageRead,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCamera, setSelectedCamera] = useState<CameraPoint>(cameras[0]);
  const [passagePeriodFilter, setPassagePeriodFilter] = useState<'all' | 'morning' | 'evening'>('all');

  const currentDataList = sensorData[subTab] || [];
  const filteredData = currentDataList.filter((item) => {
    const term = searchTerm.toLowerCase();
    return (
      item.houseName.toLowerCase().includes(term) ||
      item.deviceCode.toLowerCase().includes(term) ||
      item.deviceName.toLowerCase().includes(term) ||
      (item.pdaModifyCode && item.pdaModifyCode.toLowerCase().includes(term))
    );
  });

  const passageStats = useMemo(
    () => computePassageStats(passageLogs, passageConfig),
    [passageLogs, passageConfig]
  );

  // 为通道读卡流水打标（归属上午/傍晚/非统计时段 + 是否为去重重复记录）
  const annotatedPassageLogs = useMemo(() => {
    const amStart = timeToSeconds(passageConfig.morningStart);
    const amEnd = timeToSeconds(passageConfig.morningEnd) + 59;
    const pmStart = timeToSeconds(passageConfig.eveningStart);
    const pmEnd = timeToSeconds(passageConfig.eveningEnd) + 59;

    const seenMorning = new Set<string>();
    const seenEvening = new Set<string>();

    // 按时间正序判定首次 vs 重复，然后倒序展示最新在前
    const chronological = [...passageLogs].sort((a, b) => a.readTime.localeCompare(b.readTime));
    const result = chronological.map((log) => {
      const sec = timeToSeconds(log.readTime);
      let period: 'morning' | 'evening' | 'outside' = 'outside';
      let isDuplicate = false;

      if (sec >= amStart && sec <= amEnd) {
        period = 'morning';
        if (seenMorning.has(log.earTagId)) isDuplicate = true;
        else seenMorning.add(log.earTagId);
      } else if (sec >= pmStart && sec <= pmEnd) {
        period = 'evening';
        if (seenEvening.has(log.earTagId)) isDuplicate = true;
        else seenEvening.add(log.earTagId);
      }
      return { ...log, period, isDuplicate };
    });

    return result
      .reverse()
      .filter((r) => {
        const matchPeriod =
          passagePeriodFilter === 'all' ? true : r.period === passagePeriodFilter;
        const matchSearch =
          !searchTerm ||
          r.earTagId.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.deerName.includes(searchTerm);
        return matchPeriod && matchSearch;
      });
  }, [passageLogs, passageConfig, passagePeriodFilter, searchTerm]);

  return (
    <div className="space-y-4">
      {/* 顶部工具栏 */}
      <div className="bg-white p-4 rounded-xl border border-[#d6e4db] flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="搜索圈舍/耳标号/设备编号/修改编号..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 pl-9 pr-3 py-1.5 rounded-lg w-72 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors"
            />
          </div>
          <span className="text-xs text-slate-500">
            当前列表记录:{' '}
            <strong className="text-emerald-700 font-mono font-bold tabular-nums">
              {subTab === 'other' ? annotatedPassageLogs.length : filteredData.length}
            </strong>{' '}
            条
          </span>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          {subTab === 'other' && (
            <button
              onClick={() => onSimulatePassageRead('evening', false)}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 font-medium cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>模拟傍晚过门读卡</span>
            </button>
          )}
          <button
            onClick={() => {
              const csvHeader = 'ID,Device,Location,Timestamp\n';
              const rows = filteredData
                .map((r) => `${r.id},${r.deviceCode},${r.houseName},${r.timestamp}`)
                .join('\n');
              const blob = new Blob([csvHeader + rows], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = `tingchun_iot_${subTab}.csv`;
              link.click();
              URL.revokeObjectURL(url);
            }}
            className="px-3 py-1.5 bg-[#f6faf7] hover:bg-[#ebf3ee] text-slate-700 rounded-lg flex items-center gap-1.5 border border-[#d6e4db] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-700" />
            <span>导出时序遥测CSV</span>
          </button>
        </div>
      </div>

      {/* 1. 环境数据管理 */}
      {subTab === 'env' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">序号</th>
                  <th className="px-4 py-3">基地名称</th>
                  <th className="px-4 py-3">圈舍名称</th>
                  <th className="px-4 py-3">设备编号</th>
                  <th className="px-4 py-3">温度 (℃)</th>
                  <th className="px-4 py-3">湿度 (%)</th>
                  <th className="px-4 py-3">氨气 (ppm)</th>
                  <th className="px-4 py-3">硫化氢 (ppm)</th>
                  <th className="px-4 py-3">二氧化碳 (ppm)</th>
                  <th className="px-4 py-3">采集时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {filteredData.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-400 font-sans">{row.seq}</td>
                    <td className="px-4 py-3 font-sans text-slate-600">{row.baseName}</td>
                    <td className="px-4 py-3 font-sans font-medium text-slate-900">{row.houseName}</td>
                    <td className="px-4 py-3 font-bold text-blue-700">{row.deviceCode}</td>
                    <td className="px-4 py-3 text-emerald-700 font-bold">{row.temp} ℃</td>
                    <td className="px-4 py-3 text-blue-700">{row.humidity} %</td>
                    <td className="px-4 py-3">
                      <span className={`font-bold ${(row.nh3 || 0) > 15 ? 'text-rose-600' : 'text-slate-800'}`}>
                        {row.nh3}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{row.h2s}</td>
                    <td className="px-4 py-3 text-slate-600">{row.co2}</td>
                    <td className="px-4 py-3 text-slate-400">{row.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. 可视化数据管理（真实画面预览） */}
      {subTab === 'video' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="p-3 border-b border-slate-100 flex justify-between items-center text-xs">
              <span className="font-bold text-slate-800">全场网络摄像机视频流清单 ({cameras.length}路)</span>
              <span className="text-[11px] text-emerald-700">点击任意行在右侧播放实时画面</span>
            </div>
            <div className="overflow-x-auto max-h-[460px]">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-3 py-2.5">点位ID</th>
                    <th className="px-3 py-2.5">安装区域</th>
                    <th className="px-3 py-2.5">摄像机名称</th>
                    <th className="px-3 py-2.5">AI任务</th>
                    <th className="px-3 py-2.5">视频流地址</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {cameras.map((cam) => (
                    <tr
                      key={cam.id}
                      onClick={() => setSelectedCamera(cam)}
                      className={`cursor-pointer transition-colors ${
                        selectedCamera.id === cam.id ? 'bg-emerald-50/90 font-medium' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-3 py-2.5 text-indigo-700 font-bold">{cam.id}</td>
                      <td className="px-3 py-2.5 font-sans text-slate-900">{cam.zone}</td>
                      <td className="px-3 py-2.5 font-sans">{cam.name}</td>
                      <td className="px-3 py-2.5 font-sans text-[11px] text-slate-500">{cam.aiTag}</td>
                      <td className="px-3 py-2.5 text-blue-600 truncate max-w-[160px]">{cam.streamUrl}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center pb-2.5 mb-2.5 border-b border-slate-100 text-xs">
                <div className="flex items-center space-x-2 min-w-0">
                  <Video className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-bold text-slate-900 truncate">{selectedCamera.name}</span>
                </div>
                <span className="text-[11px] font-mono text-slate-500 shrink-0">
                  {selectedCamera.resolution} @{selectedCamera.fps}fps
                </span>
              </div>

              <div className="relative aspect-video w-full bg-slate-900 rounded-lg overflow-hidden">
                <img
                  src={selectedCamera.snapshotImage}
                  alt={selectedCamera.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 top-0 px-3 py-2 bg-gradient-to-b from-black/80 to-transparent flex justify-between text-[11px] font-mono text-white">
                  <span>{selectedCamera.id} · {selectedCamera.zone}</span>
                  <span>H.265 LIVE</span>
                </div>
                <div className="absolute inset-x-0 bottom-0 px-3 py-2 bg-gradient-to-t from-black/80 to-transparent text-[11px] text-slate-200">
                  {selectedCamera.locationDesc} · {selectedCamera.aiTag}
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between items-center font-mono">
              <span>IP: {selectedCamera.ip}</span>
              <span className="text-emerald-700 font-sans font-medium">流媒体状态正常</span>
            </div>
          </div>
        </div>
      )}

      {/* 3. PDA 数据管理（含后台修改编号与字段变更详情） */}
      {subTab === 'pda' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-3.5 border-b border-slate-100 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">PDA 现场耳标扫描与档案修改同步台账</span>
            <span className="text-slate-500">每次在 PDA 液晶屏提交修改后自动生成唯一后台修改编号</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">后台修改编号</th>
                  <th className="px-4 py-3">耳标编号</th>
                  <th className="px-4 py-3">鹿只名称</th>
                  <th className="px-4 py-3">操作经办人</th>
                  <th className="px-4 py-3">字段变更明细</th>
                  <th className="px-4 py-3">同步时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {pdaModifications.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-bold text-emerald-700">{rec.modifyCode}</td>
                    <td className="px-4 py-3 font-bold text-blue-700">{rec.earTagId}</td>
                    <td className="px-4 py-3 font-sans font-medium text-slate-900">{rec.deerName}</td>
                    <td className="px-4 py-3 font-sans text-slate-700">{rec.operator}</td>
                    <td className="px-4 py-3 font-sans text-slate-800">
                      <div className="space-y-0.5">
                        {rec.changes.map((c, idx) => (
                          <div key={idx} className="text-[11px]">
                            <span className="text-slate-500">{c.field}:</span>{' '}
                            <span className="line-through text-slate-400">{c.before}</span> →{' '}
                            <strong className="text-emerald-700">{c.after}</strong>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-400 tabular-nums">{rec.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. 耳标数据管理 */}
      {subTab === 'tag' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">序号</th>
                  <th className="px-4 py-3">圈舍/位置</th>
                  <th className="px-4 py-3">耳标编号</th>
                  <th className="px-4 py-3">皮下测温</th>
                  <th className="px-4 py-3">今日计步</th>
                  <th className="px-4 py-3">最近感知基站</th>
                  <th className="px-4 py-3">上报时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {filteredData.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-400 font-sans">{row.seq}</td>
                    <td className="px-4 py-3 font-sans font-medium text-slate-900">{row.houseName}</td>
                    <td className="px-4 py-3 font-bold text-blue-700">{row.deviceCode}</td>
                    <td className="px-4 py-3">
                      <span className={`font-bold ${(row.earTagTemp || 0) >= 39.8 ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {row.earTagTemp} ℃
                      </span>
                    </td>
                    <td className="px-4 py-3 text-blue-700 font-bold">{(row.earTagSteps ?? 0).toLocaleString()} 步</td>
                    <td className="px-4 py-3 font-sans text-slate-600">{row.earTagLocation}</td>
                    <td className="px-4 py-3 text-slate-400">{row.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. 配套系统遥测：通道识别器去重流水 + 定位基站整点统计 */}
      {subTab === 'other' && (
        <div className="space-y-4">
          {/* 汇总指标栏 */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="bg-white rounded-xl border border-[#d6e4db] p-4">
              <div className="text-xs text-slate-500">上午外出（去重后）</div>
              <div className="text-2xl font-bold font-mono text-cyan-700 tabular-nums mt-1">
                {passageStats.morningUniqueCount} 头
              </div>
              <div className="text-[11px] text-slate-400 mt-1 font-mono">
                时段 {passageConfig.morningStart}-{passageConfig.morningEnd} · 原始 {passageStats.morningRawCount}次
              </div>
            </div>
            <div className="bg-white rounded-xl border border-[#d6e4db] p-4">
              <div className="text-xs text-slate-500">傍晚回栏（去重后）</div>
              <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums mt-1">
                {passageStats.eveningUniqueCount} 头
              </div>
              <div className="text-[11px] text-slate-400 mt-1 font-mono">
                时段 {passageConfig.eveningStart}-{passageConfig.eveningEnd} · 原始 {passageStats.eveningRawCount}次
              </div>
            </div>
            <div className="bg-white rounded-xl border border-[#d6e4db] p-4">
              <div className="text-xs text-slate-500">鹿舍定位基站整点感知</div>
              <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                {baseStations
                  .filter((b) => b.zoneType === 'house')
                  .reduce((s, b) => s + b.perceivedCount, 0)}{' '}
                头
              </div>
              <div className="text-[11px] text-slate-400 mt-1">4栋鹿舍独立基站每小时上报</div>
            </div>
            <div className="bg-white rounded-xl border border-[#d6e4db] p-4">
              <div className="text-xs text-slate-500">后山外围基站整点感知</div>
              <div className="text-2xl font-bold font-mono text-amber-700 tabular-nums mt-1">
                {baseStations
                  .filter((b) => b.zoneType === 'mountain')
                  .reduce((s, b) => s + b.perceivedCount, 0)}{' '}
                头
              </div>
              <div className="text-[11px] text-slate-400 mt-1">后山环山 6 台基站每小时上报</div>
            </div>
          </div>

          {/* 通道识别器去重流水表 */}
          <div className="bg-white rounded-xl border border-[#d6e4db] overflow-hidden shadow-xs">
            <div className="p-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-800">走道通道识别读卡器 · 原始读卡与去重判定明细</span>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                {(
                  [
                    { key: 'all', label: '全部流水' },
                    { key: 'morning', label: `上午外出 (${passageConfig.morningStart}-${passageConfig.morningEnd})` },
                    { key: 'evening', label: `傍晚回栏 (${passageConfig.eveningStart}-${passageConfig.eveningEnd})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setPassagePeriodFilter(t.key)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                      passagePeriodFilter === t.key
                        ? 'bg-white text-emerald-700 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto max-h-[380px]">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-4 py-2.5">读卡时间</th>
                    <th className="px-4 py-2.5">耳标编号</th>
                    <th className="px-4 py-2.5">关联鹿只</th>
                    <th className="px-4 py-2.5">归属时段</th>
                    <th className="px-4 py-2.5">去重判定结果</th>
                    <th className="px-4 py-2.5">天线端口 / 信号</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {annotatedPassageLogs.slice(0, 60).map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-slate-700">{row.date} {row.readTime}</td>
                      <td className="px-4 py-2.5 font-bold text-blue-700">{row.earTagId}</td>
                      <td className="px-4 py-2.5 font-sans text-slate-900">{row.deerName}</td>
                      <td className="px-4 py-2.5 font-sans">
                        {row.period === 'morning' ? (
                          <span className="text-cyan-700 font-medium">上午外出时段</span>
                        ) : row.period === 'evening' ? (
                          <span className="text-emerald-700 font-medium">傍晚回栏时段</span>
                        ) : (
                          <span className="text-slate-400">非统计时段</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-sans">
                        {row.period === 'outside' ? (
                          <span className="text-slate-400">不计入外出/回栏</span>
                        ) : row.isDuplicate ? (
                          <span className="text-amber-700">同时间段重复读卡 · 已去重忽略</span>
                        ) : (
                          <span className="text-emerald-700 font-semibold">首次有效读卡 · 已计入</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">
                        ANT-{row.antennaPort} · {row.rssi} dBm
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
