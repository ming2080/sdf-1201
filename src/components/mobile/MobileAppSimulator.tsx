import React, { useState, useEffect } from 'react';
import {
  DeerRecord,
  AlarmItem,
  HouseInfo,
  PdaModificationRecord,
  DeerStatus,
} from '../../types/deer';
import {
  Smartphone,
  Bell,
  QrCode,
  ArrowRightLeft,
  CheckCircle,
  Radio,
  Search,
  Edit3,
  Save,
  X,
  Check,
  FileCheck2,
  ClipboardList,
} from 'lucide-react';

interface MobileAppSimulatorProps {
  deers: DeerRecord[];
  alarms: AlarmItem[];
  houses: HouseInfo[];
  pdaModifications: PdaModificationRecord[];
  onResolveAlarm: (alarmId: string, handler: string, action: string, result: string) => void;
  onInitiateTransfer: (deer: DeerRecord) => void;
  onUpdateDeerFromPda: (
    deerId: string,
    updates: Partial<DeerRecord>,
    operator: string
  ) => PdaModificationRecord | null;
  onGoToPdaLogs: () => void;
  onGoToDeerArchive: () => void;
}

const STATUS_LABELS: Record<DeerStatus, string> = {
  healthy: '健康在栏',
  warning: '亚健康观察',
  sick: '发热/隔离治疗',
  estrus: '发情活跃期',
  quarantine: '检疫隔离',
};

export const MobileAppSimulator: React.FC<MobileAppSimulatorProps> = ({
  deers,
  alarms,
  houses,
  pdaModifications,
  onResolveAlarm,
  onInitiateTransfer,
  onUpdateDeerFromPda,
  onGoToPdaLogs,
  onGoToDeerArchive,
}) => {
  // 默认直接进入 PDA 超高频手持机扫描模式，贴合现场耳标读卡与修改场景
  const [activeDeviceMode, setActiveDeviceMode] = useState<'pda' | 'app'>('pda');
  const [mobileTab, setMobileTab] = useState<'scan' | 'home' | 'alarms' | 'inspect'>('scan');

  const [scannedDeerId, setScannedDeerId] = useState<string>(deers[0]?.id || '');
  const [tagInput, setTagInput] = useState('001');
  const [isScanning, setIsScanning] = useState(false);
  const [scanNotice, setScanNotice] = useState<string>(
    '已感应读取 001号耳标 (E501-R1-0001)，已自动加载后台关联鹿只档案'
  );
  const [inspectNotice, setInspectNotice] = useState<string | null>(null);

  // PDA 液晶屏内编辑状态
  const [isEditing, setIsEditing] = useState(false);
  const [operatorName, setOperatorName] = useState('张班长 (PDA-UHF-900)');
  const [editForm, setEditForm] = useState({
    name: '',
    weightKg: 0,
    ageMonths: 0,
    houseId: '',
    penNo: '',
    status: 'healthy' as DeerStatus,
    healthNote: '',
  });
  const [latestSyncReceipt, setLatestSyncReceipt] = useState<PdaModificationRecord | null>(null);

  const scannedDeer = deers.find((d) => d.id === scannedDeerId) || deers[0] || null;

  useEffect(() => {
    if (scannedDeer && !isEditing) {
      setEditForm({
        name: scannedDeer.name,
        weightKg: scannedDeer.weightKg,
        ageMonths: scannedDeer.ageMonths,
        houseId: scannedDeer.houseId,
        penNo: scannedDeer.penNo,
        status: scannedDeer.status,
        healthNote: scannedDeer.healthNote || '',
      });
    }
  }, [scannedDeer, isEditing]);

  // 模拟 PDA 靠近指定耳标或随机耳标读取
  const triggerProximityScan = (targetQuery?: string) => {
    setIsScanning(true);
    setIsEditing(false);
    setLatestSyncReceipt(null);

    const query = (targetQuery ?? tagInput).trim();
    setTimeout(() => {
      let matched: DeerRecord | undefined;
      if (query) {
        const padded = /^\d+$/.test(query) ? query.padStart(4, '0') : query;
        matched = deers.find(
          (d) =>
            d.earTagId.toLowerCase().includes(padded.toLowerCase()) ||
            d.earTagId.toLowerCase().includes(query.toLowerCase()) ||
            d.name.includes(query)
        );
      }
      if (!matched) {
        matched = deers[Math.floor(Math.random() * deers.length)];
      }

      if (matched) {
        setScannedDeerId(matched.id);
        const shortNum = matched.earTagId.slice(-3);
        setTagInput(shortNum);
        setScanNotice(
          `近场读取成功：${shortNum}号耳标 (${matched.earTagId})，已同步后台档案`
        );
      }
      setIsScanning(false);
    }, 450);
  };

  const handleStartEdit = () => {
    if (!scannedDeer) return;
    setEditForm({
      name: scannedDeer.name,
      weightKg: scannedDeer.weightKg,
      ageMonths: scannedDeer.ageMonths,
      houseId: scannedDeer.houseId,
      penNo: scannedDeer.penNo,
      status: scannedDeer.status,
      healthNote: scannedDeer.healthNote || '',
    });
    setIsEditing(true);
    setLatestSyncReceipt(null);
  };

  const handleSavePdaEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedDeer) return;

    const targetHouse = houses.find((h) => h.id === editForm.houseId);
    const receipt = onUpdateDeerFromPda(
      scannedDeer.id,
      {
        name: editForm.name,
        weightKg: Number(editForm.weightKg),
        ageMonths: Number(editForm.ageMonths),
        houseId: editForm.houseId,
        houseName: targetHouse ? targetHouse.name : scannedDeer.houseName,
        penNo: editForm.penNo,
        status: editForm.status,
        healthNote: editForm.healthNote,
      },
      operatorName
    );

    setIsEditing(false);
    if (receipt) {
      setLatestSyncReceipt(receipt);
      setScanNotice(`已回写后台档案，生成修改编号：${receipt.modifyCode}`);
    } else {
      setScanNotice('当前未检测到字段变更，无需生成新修改编号');
    }
  };

  const pendingAlarms = alarms.filter((a) => a.status !== 'resolved');

  return (
    <div className="p-2 md:p-4 max-w-[1440px] mx-auto text-slate-800">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 左侧：PDA 使用场景控制台与快速耳标感应触发区 (4列) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-[#d6e4db] rounded-xl p-4 shadow-xs space-y-4">
            <div className="flex items-center space-x-2.5 pb-3 border-b border-slate-100">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                <Radio className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">PDA 现场耳标读写与档案维护</h3>
                <p className="text-[11px] text-slate-500">靠近耳标读取 → 液晶屏查看修改 → 后台回传修改编号</p>
              </div>
            </div>

            {/* 终端模式切换 */}
            <div className="flex bg-slate-100 p-1 rounded-lg">
              <button
                onClick={() => {
                  setActiveDeviceMode('pda');
                  setMobileTab('scan');
                }}
                className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  activeDeviceMode === 'pda'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                PDA 超高频手持终端
              </button>
              <button
                onClick={() => {
                  setActiveDeviceMode('app');
                  setMobileTab('home');
                }}
                className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  activeDeviceMode === 'app'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                养殖员移动 APP
              </button>
            </div>

            {/* 模拟靠近耳标快速测试 */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-700">模拟 PDA 靠近耳标感应读取</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="输入耳标号，如 001 或 E501-R1-0001"
                  className="flex-1 bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-1.5 text-xs font-mono text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
                <button
                  onClick={() => {
                    setActiveDeviceMode('pda');
                    setMobileTab('scan');
                    triggerProximityScan(tagInput);
                  }}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>靠近读取</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { short: '001', label: '001号耳标 (种公鹿)' },
                  { short: '008', label: '008号耳标 (种公鹿)' },
                  { short: '038', label: '038号耳标 (发热)' },
                  { short: '060', label: '060号耳标 (发情)' },
                ].map((preset) => (
                  <button
                    key={preset.short}
                    onClick={() => {
                      setActiveDeviceMode('pda');
                      setMobileTab('scan');
                      setTagInput(preset.short);
                      triggerProximityScan(preset.short);
                    }}
                    className="px-2.5 py-2 rounded-lg bg-[#f6faf7] hover:bg-emerald-50 border border-[#d6e4db] hover:border-emerald-400 text-left text-[11px] font-medium text-slate-700 transition-colors cursor-pointer"
                  >
                    <div className="font-mono font-bold text-emerald-700">E501-R1-0{preset.short}</div>
                    <div className="text-slate-500">{preset.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 操作经办人设置 */}
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">当前持机巡检员</label>
              <select
                value={operatorName}
                onChange={(e) => setOperatorName(e.target.value)}
                className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none cursor-pointer"
              >
                <option value="张班长 (PDA-UHF-900)">张班长 (工号: 0802)</option>
                <option value="李兽医 (PDA-UHF-900)">李兽医 (工号: 0806)</option>
                <option value="王巡检 (PDA-UHF-900)">王巡检 (工号: 0811)</option>
              </select>
            </div>
          </div>

          {/* 后台同步修改编号回执流水 */}
          <div className="bg-white border border-[#d6e4db] rounded-xl p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 text-emerald-700" />
                后台已下发修改编号记录 ({pdaModifications.length})
              </span>
              <button
                onClick={onGoToPdaLogs}
                className="text-[11px] text-emerald-700 hover:underline cursor-pointer"
              >
                查看完整台账 &gt;
              </button>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
              {pdaModifications.slice(0, 5).map((rec) => (
                <div
                  key={rec.id}
                  className="p-2.5 rounded-lg bg-[#f6faf7] border border-[#e0ece4] text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-bold text-emerald-700">{rec.modifyCode}</span>
                    <span className="text-[10px] text-slate-400 tabular-nums">{rec.timestamp.slice(11)}</span>
                  </div>
                  <div className="text-[11px] text-slate-700 font-medium">
                    {rec.earTagId} · {rec.deerName}
                  </div>
                  <div className="space-y-0.5">
                    {rec.changes.map((c, idx) => (
                      <div key={idx} className="text-[10px] text-slate-600">
                        {c.field}: <span className="line-through text-slate-400">{c.before}</span> →{' '}
                        <strong className="text-emerald-700">{c.after}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={onGoToDeerArchive}
              className="w-full py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ClipboardList className="w-3.5 h-3.5 text-emerald-700" />
              <span>前往基础管理核验已更新档案</span>
            </button>
          </div>
        </div>

        {/* 右侧：真实工业级 PDA 液晶屏 / 移动终端模拟器 (8列) */}
        <div className="lg:col-span-8 flex justify-center">
          <div className="w-full max-w-[400px] min-h-[730px] bg-slate-900 rounded-[36px] border-[10px] border-slate-800 shadow-2xl flex flex-col overflow-hidden relative">
            {/* 顶部手持机扬声器与扫描感应灯 */}
            <div className="bg-slate-800 px-6 py-2 flex items-center justify-between text-[10px] font-mono text-slate-300">
              <span>UHF 840-960MHz</span>
              <div className="w-16 h-1.5 rounded-full bg-slate-950" />
              <span className="text-emerald-400">RFID READY</span>
            </div>

            {/* 液晶屏顶部状态栏 */}
            <div className="bg-emerald-800 text-white px-4 py-2.5 flex justify-between items-center text-[11px] font-mono">
              <span className="font-bold font-sans">
                {activeDeviceMode === 'pda' ? '庭春鹿业 · PDA 液晶作业屏' : '南平庭春鹿业掌上通'}
              </span>
              <div className="flex items-center space-x-2 tabular-nums">
                <span>5G</span>
                <span>88%</span>
              </div>
            </div>

            {/* 液晶屏主工作区域 */}
            <div className="flex-1 bg-slate-50 overflow-y-auto p-3.5 space-y-3 text-xs text-slate-800">
              {/* Tab: PDA RFID 靠近读卡与档案在线编辑 */}
              {mobileTab === 'scan' && (
                <div className="space-y-3">
                  {/* 顶部感应扫描面板 */}
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2.5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                          <Radio className={`w-5 h-5 ${isScanning ? 'animate-spin text-amber-600' : ''}`} />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-xs">耳标近场感应识读</div>
                          <div className="text-[10px] text-slate-500">靠近鹿只耳标自动调取后台档案</div>
                        </div>
                      </div>
                      <button
                        onClick={() => triggerProximityScan(tagInput)}
                        disabled={isScanning}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs cursor-pointer transition-colors"
                      >
                        {isScanning ? '读取中...' : '感应读取'}
                      </button>
                    </div>

                    {scanNotice && (
                      <div className="px-2.5 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] text-emerald-800">
                        {scanNotice}
                      </div>
                    )}
                  </div>

                  {/* 后台同步修改编号回执提示 */}
                  {latestSyncReceipt && (
                    <div className="bg-emerald-700 text-white p-3 rounded-xl space-y-1.5 shadow-sm">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="flex items-center gap-1.5">
                          <Check className="w-4 h-4" /> 后台数据同步成功
                        </span>
                        <span className="text-[10px] font-mono bg-emerald-900/60 px-2 py-0.5 rounded">
                          已入库
                        </span>
                      </div>
                      <div className="text-[11px] font-mono bg-emerald-950/45 px-2.5 py-1.5 rounded-lg flex justify-between items-center">
                        <span className="text-emerald-200 font-sans">后台修改编号</span>
                        <strong className="text-sm text-white tracking-wide">
                          {latestSyncReceipt.modifyCode}
                        </strong>
                      </div>
                      <div className="text-[10px] text-emerald-100">
                        修改项：{latestSyncReceipt.changes.map((c) => `${c.field}(${c.after})`).join('、')}
                      </div>
                    </div>
                  )}

                  {/* 液晶屏：后台关联鹿只档案展示 / 在线编辑表单 */}
                  {scannedDeer && !isEditing && (
                    <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-3 shadow-xs">
                      <div className="flex items-start justify-between pb-2.5 border-b border-slate-100">
                        <div>
                          <div className="text-[10px] font-mono text-emerald-700 font-bold">
                            耳标编号：{scannedDeer.earTagId}
                          </div>
                          <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                            {scannedDeer.name}
                          </div>
                        </div>
                        <button
                          onClick={handleStartEdit}
                          className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>修改档案</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                        <div className="bg-slate-50 p-2 rounded-lg">
                          <div className="text-slate-400">品种 / 性别</div>
                          <div className="font-bold text-slate-800 mt-0.5">
                            {scannedDeer.breed} · {scannedDeer.gender}
                          </div>
                        </div>
                        <div className="bg-slate-50 p-2 rounded-lg">
                          <div className="text-slate-400">月龄 / 体重</div>
                          <div className="font-bold font-mono text-slate-800 mt-0.5 tabular-nums">
                            {scannedDeer.ageMonths}个月 / {scannedDeer.weightKg} kg
                          </div>
                        </div>
                        <div className="bg-slate-50 p-2 rounded-lg">
                          <div className="text-slate-400">当前圈舍</div>
                          <div className="font-bold text-emerald-800 mt-0.5 truncate">
                            {scannedDeer.houseName}
                          </div>
                        </div>
                        <div className="bg-slate-50 p-2 rounded-lg">
                          <div className="text-slate-400">栏位号</div>
                          <div className="font-bold font-mono text-slate-800 mt-0.5">
                            {scannedDeer.penNo}
                          </div>
                        </div>
                        <div className="bg-slate-50 p-2 rounded-lg">
                          <div className="text-slate-400">皮下体温</div>
                          <div
                            className={`font-bold font-mono mt-0.5 tabular-nums ${
                              scannedDeer.temperature >= 39.8 ? 'text-rose-600' : 'text-emerald-700'
                            }`}
                          >
                            {scannedDeer.temperature} ℃
                          </div>
                        </div>
                        <div className="bg-slate-50 p-2 rounded-lg">
                          <div className="text-slate-400">健康状态</div>
                          <div className="font-bold text-slate-800 mt-0.5">
                            {STATUS_LABELS[scannedDeer.status]}
                          </div>
                        </div>
                      </div>

                      <div className="bg-slate-50 p-2.5 rounded-lg text-[11px] space-y-1">
                        <div className="text-slate-400">健康与现场巡检备注</div>
                        <div className="text-slate-800 leading-relaxed">
                          {scannedDeer.healthNote || '暂无备注'}
                        </div>
                      </div>

                      {scannedDeer.lastModifyCode && (
                        <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 font-mono">
                          <span className="text-slate-400 font-sans">最近后台修改编号:</span>
                          <span className="font-bold text-emerald-700">{scannedDeer.lastModifyCode}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          onClick={handleStartEdit}
                          className="py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> 编辑鹿只信息
                        </button>
                        <button
                          onClick={() => onInitiateTransfer(scannedDeer)}
                          className="py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" /> 发起调群转舍
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 液晶屏内嵌编辑表单 */}
                  {scannedDeer && isEditing && (
                    <form
                      onSubmit={handleSavePdaEdit}
                      className="bg-white p-3.5 rounded-xl border-2 border-emerald-500 space-y-2.5 shadow-sm"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <div>
                          <div className="text-xs font-bold text-emerald-800">编辑耳标关联鹿只档案</div>
                          <div className="text-[10px] font-mono text-slate-500">{scannedDeer.earTagId}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsEditing(false)}
                          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="space-y-2 text-[11px]">
                        <div>
                          <label className="block text-slate-600 mb-0.5">鹿只名称</label>
                          <input
                            type="text"
                            required
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-slate-600 mb-0.5">体重 (kg)</label>
                            <input
                              type="number"
                              required
                              value={editForm.weightKg}
                              onChange={(e) =>
                                setEditForm({ ...editForm, weightKg: Number(e.target.value) })
                              }
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-600 mb-0.5">月龄 (个月)</label>
                            <input
                              type="number"
                              required
                              value={editForm.ageMonths}
                              onChange={(e) =>
                                setEditForm({ ...editForm, ageMonths: Number(e.target.value) })
                              }
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-slate-600 mb-0.5">所在圈舍</label>
                            <select
                              value={editForm.houseId}
                              onChange={(e) => setEditForm({ ...editForm, houseId: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-slate-900 focus:border-emerald-600 focus:outline-none"
                            >
                              {houses.map((h) => (
                                <option key={h.id} value={h.id}>
                                  {h.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-slate-600 mb-0.5">栏位号</label>
                            <input
                              type="text"
                              value={editForm.penNo}
                              onChange={(e) => setEditForm({ ...editForm, penNo: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-slate-600 mb-0.5">健康状态</label>
                          <select
                            value={editForm.status}
                            onChange={(e) =>
                              setEditForm({ ...editForm, status: e.target.value as DeerStatus })
                            }
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-900 focus:border-emerald-600 focus:outline-none"
                          >
                            <option value="healthy">健康在栏</option>
                            <option value="estrus">发情活跃期</option>
                            <option value="warning">亚健康观察</option>
                            <option value="sick">发热/隔离治疗</option>
                            <option value="quarantine">检疫隔离</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-600 mb-0.5">现场巡检/用药备注</label>
                          <textarea
                            rows={2}
                            value={editForm.healthNote}
                            onChange={(e) => setEditForm({ ...editForm, healthNote: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setIsEditing(false)}
                          className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          取消
                        </button>
                        <button
                          type="submit"
                          className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" /> 保存并下发修改编号
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* Tab: 工作台首页 */}
              {mobileTab === 'home' && (
                <div className="space-y-3">
                  <div className="bg-emerald-700 text-white p-3.5 rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold">南平庭春鹿业</span>
                      <span className="text-[10px] font-mono text-emerald-100">数据实时在线</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center pt-1 font-mono tabular-nums">
                      <div className="bg-emerald-800/70 p-2 rounded-lg">
                        <div className="text-[10px] text-emerald-100 font-sans">在档总数</div>
                        <div className="text-base font-bold">{deers.length}</div>
                      </div>
                      <div className="bg-emerald-800/70 p-2 rounded-lg">
                        <div className="text-[10px] text-emerald-100 font-sans">发热预警</div>
                        <div className="text-base font-bold text-amber-200">
                          {deers.filter((d) => d.status === 'sick' || d.temperature >= 39.8).length}
                        </div>
                      </div>
                      <div className="bg-emerald-800/70 p-2 rounded-lg">
                        <div className="text-[10px] text-emerald-100 font-sans">PDA修改</div>
                        <div className="text-base font-bold text-cyan-200">{pdaModifications.length}</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2 shadow-xs">
                    <div className="flex justify-between items-center pb-1.5 border-b border-slate-100">
                      <span className="font-bold text-xs text-slate-900">待处置预警 ({pendingAlarms.length})</span>
                      <button
                        onClick={() => setMobileTab('alarms')}
                        className="text-[11px] text-emerald-700 cursor-pointer"
                      >
                        全部 &gt;
                      </button>
                    </div>
                    {pendingAlarms.slice(0, 3).map((alm) => (
                      <div key={alm.id} className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="font-bold text-rose-700 truncate max-w-[190px]">{alm.title}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{alm.occurredTime}</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-600">{alm.houseName}</span>
                          <button
                            onClick={() => setMobileTab('alarms')}
                            className="px-2 py-0.5 bg-rose-600 text-white rounded font-semibold cursor-pointer"
                          >
                            接单处置
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab: 预警中心 */}
              {mobileTab === 'alarms' && (
                <div className="space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900">现场预警工单</span>
                    <span className="text-[10px] text-slate-500">已同步 PDA</span>
                  </div>
                  {alarms.map((alm) => (
                    <div key={alm.id} className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="font-bold text-xs text-slate-900">{alm.title}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            {alm.houseName} · {alm.deerTagId || '环境传感器'}
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-semibold shrink-0 ${
                            alm.status === 'resolved' ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {alm.status === 'resolved' ? '已闭环' : '待处置'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">{alm.description}</p>
                      {alm.status !== 'resolved' && (
                        <button
                          onClick={() =>
                            onResolveAlarm(
                              alm.id,
                              operatorName,
                              '现场核查并完成处置用药',
                              '指标已恢复正常范围'
                            )
                          }
                          className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                        >
                          完成现场闭环处置
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Tab: 圈舍巡检 */}
              {mobileTab === 'inspect' && (
                <div className="space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900">圈舍日常巡检打卡</span>
                    <span className="text-[10px] text-slate-500">4 栋鹿舍</span>
                  </div>
                  {inspectNotice && (
                    <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] text-emerald-800">
                      {inspectNotice}
                    </div>
                  )}
                  {houses.map((h) => (
                    <div key={h.id} className="bg-white p-3 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-xs text-slate-900">{h.name}</span>
                        <span className="text-[10px] font-mono text-emerald-700">
                          在栏 {h.currentCount}/{h.capacity}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1 text-[10px] bg-slate-50 p-2 rounded font-mono">
                        <div>温度 {h.temperature}℃</div>
                        <div>湿度 {h.humidity}%</div>
                        <div>氨气 {h.nh3}ppm</div>
                      </div>
                      <button
                        onClick={() =>
                          setInspectNotice(`已登记【${h.name}】日常巡检打卡（${new Date().toLocaleTimeString()}）`)
                        }
                        className="w-full py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold cursor-pointer"
                      >
                        提交本舍巡检打卡
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 底部导航栏 */}
            <div className="bg-white border-t border-slate-200 px-4 py-2 flex justify-around items-center text-[10px] text-slate-500">
              <button
                onClick={() => setMobileTab('scan')}
                className={`flex flex-col items-center gap-0.5 cursor-pointer ${
                  mobileTab === 'scan' ? 'text-emerald-700 font-bold' : ''
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>PDA读卡</span>
              </button>
              <button
                onClick={() => setMobileTab('home')}
                className={`flex flex-col items-center gap-0.5 cursor-pointer ${
                  mobileTab === 'home' ? 'text-emerald-700 font-bold' : ''
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span>工作台</span>
              </button>
              <button
                onClick={() => setMobileTab('alarms')}
                className={`flex flex-col items-center gap-0.5 relative cursor-pointer ${
                  mobileTab === 'alarms' ? 'text-rose-600 font-bold' : ''
                }`}
              >
                <Bell className="w-4 h-4" />
                {pendingAlarms.length > 0 && (
                  <span className="absolute -top-1 -right-2 w-3.5 h-3.5 bg-rose-500 text-white rounded-full text-[8px] flex items-center justify-center font-mono">
                    {pendingAlarms.length}
                  </span>
                )}
                <span>预警</span>
              </button>
              <button
                onClick={() => setMobileTab('inspect')}
                className={`flex flex-col items-center gap-0.5 cursor-pointer ${
                  mobileTab === 'inspect' ? 'text-emerald-700 font-bold' : ''
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                <span>巡检</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
