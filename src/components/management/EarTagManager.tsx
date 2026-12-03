import React, { useMemo, useState } from 'react';
import { DeerRecord, DeviceInfo, HouseInfo } from '../../types/deer';
import {
  Tag,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  Radio,
  Battery,
  Link2,
} from 'lucide-react';

interface EarTagManagerProps {
  devices: DeviceInfo[];
  deers: DeerRecord[];
  houses: HouseInfo[];
  onSaveDevice: (device: DeviceInfo, isNew: boolean) => void;
  onDeleteDevice: (deviceId: string) => void;
  onSelectDeer: (deer: DeerRecord) => void;
}

interface EarTagFormState {
  id: string;
  code: string;
  name: string;
  model: string;
  type: string;
  houseName: string;
  boundDeerId: string;
  rfBand: string;
  tempAccuracy: string;
  reportIntervalMin: number;
  battery: number;
  signalStrength: number;
  firmwareVersion: string;
  status: 'online' | 'offline' | 'alert';
}

export const EarTagManager: React.FC<EarTagManagerProps> = ({
  devices,
  deers,
  houses,
  onSaveDevice,
  onDeleteDevice,
  onSelectDeer,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'alert' | 'offline'>('all');
  const [notice, setNotice] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<EarTagFormState>({
    id: '',
    code: '',
    name: '',
    model: 'E501-R1',
    type: '皮下测温RFID定位耳标 (±0.1℃)',
    houseName: houses[0]?.name || '1号特级种公鹿舍',
    boundDeerId: '',
    rfBand: '840-960MHz UHF + BLE 5.2',
    tempAccuracy: '±0.1℃',
    reportIntervalMin: 5,
    battery: 100,
    signalStrength: -54,
    firmwareVersion: 'v1.2-BLE',
    status: 'online',
  });

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2600);
  };

  const earTagDevices = useMemo(
    () => devices.filter((d) => d.category === '耳标设备'),
    [devices]
  );

  // 通过耳标编号或 extraData.boundDeerId 关联鹿只档案
  const getBoundDeer = (dev: DeviceInfo): DeerRecord | undefined => {
    if (dev.extraData?.boundDeerId) {
      return deers.find((d) => d.id === dev.extraData?.boundDeerId);
    }
    return deers.find((d) => d.earTagId === dev.code);
  };

  const filteredTags = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return earTagDevices.filter((dev) => {
      const matchStatus = statusFilter === 'all' ? true : dev.status === statusFilter;
      const boundDeer = getBoundDeer(dev);
      const matchQuery =
        !q ||
        dev.code.toLowerCase().includes(q) ||
        dev.name.toLowerCase().includes(q) ||
        dev.houseName.toLowerCase().includes(q) ||
        (boundDeer && boundDeer.name.toLowerCase().includes(q));
      return matchStatus && matchQuery;
    });
  }, [earTagDevices, statusFilter, searchTerm, deers]);

  const stats = useMemo(() => {
    const total = earTagDevices.length;
    const online = earTagDevices.filter((d) => d.status === 'online').length;
    const alert = earTagDevices.filter((d) => d.status === 'alert' || (d.battery ?? 100) < 35).length;
    const bound = earTagDevices.filter((d) => Boolean(getBoundDeer(d))).length;
    return { total, online, alert, bound };
  }, [earTagDevices, deers]);

  const openCreateModal = () => {
    const nextSeq = String(earTagDevices.length + 1).padStart(4, '0');
    setEditingId(null);
    setFormState({
      id: `TAG-DEV-${Date.now()}`,
      code: `E501-R1-${nextSeq}`,
      name: `定位测温耳标#${earTagDevices.length + 1}`,
      model: 'E501-R1',
      type: '皮下测温RFID定位耳标 (±0.1℃)',
      houseName: houses[0]?.name || '1号特级种公鹿舍',
      boundDeerId: '',
      rfBand: '840-960MHz UHF + BLE 5.2',
      tempAccuracy: '±0.1℃',
      reportIntervalMin: 5,
      battery: 100,
      signalStrength: -54,
      firmwareVersion: 'v1.2-BLE',
      status: 'online',
    });
    setModalOpen(true);
  };

  const openEditModal = (dev: DeviceInfo) => {
    const boundDeer = getBoundDeer(dev);
    setEditingId(dev.id);
    setFormState({
      id: dev.id,
      code: dev.code,
      name: dev.name,
      model: dev.model || 'E501-R1',
      type: dev.type || '皮下测温RFID定位耳标 (±0.1℃)',
      houseName: dev.houseName,
      boundDeerId: boundDeer?.id || '',
      rfBand: (dev.extraData?.rfBand as string) || '840-960MHz UHF + BLE 5.2',
      tempAccuracy: (dev.extraData?.tempAccuracy as string) || '±0.1℃',
      reportIntervalMin: Number(dev.extraData?.reportIntervalMin) || 5,
      battery: dev.battery ?? 90,
      signalStrength: dev.signalStrength ?? -58,
      firmwareVersion: dev.firmwareVersion || 'v1.2-BLE',
      status: dev.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.code.trim() || !formState.name.trim()) return;

    const selectedDeer = deers.find((d) => d.id === formState.boundDeerId);
    const payload: DeviceInfo = {
      id: editingId || formState.id,
      code: formState.code.trim(),
      name: formState.name.trim(),
      category: '耳标设备',
      baseName: '南平庭春鹿业',
      houseName: selectedDeer ? selectedDeer.houseName : formState.houseName,
      type: formState.type,
      model: formState.model,
      status: formState.status,
      battery: Number(formState.battery),
      signalStrength: Number(formState.signalStrength),
      firmwareVersion: formState.firmwareVersion,
      lastActive: editingId ? '刚刚更新' : '刚刚入库',
      extraData: {
        boundDeerId: formState.boundDeerId || undefined,
        rfBand: formState.rfBand,
        tempAccuracy: formState.tempAccuracy,
        reportIntervalMin: Number(formState.reportIntervalMin),
      },
    };

    onSaveDevice(payload, !editingId);
    setModalOpen(false);
    showNotice(editingId ? `已更新定位耳标「${payload.code}」档案信息` : `已新增定位耳标「${payload.code}」`);
  };

  const handleDelete = (dev: DeviceInfo) => {
    onDeleteDevice(dev.id);
    showNotice(`已移除定位耳标「${dev.code}」`);
  };

  return (
    <div className="space-y-4">
      {/* 顶部标题与核心汇总指标条 */}
      <div className="bg-white rounded-xl border border-[#d6e4db] shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e8f1eb] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Tag className="w-4 h-4 text-emerald-700" />
              定位耳标独立管理台账
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              独立维护全场景 UHF/BLE 定位测温耳标的入库建档、鹿只绑定关系、电量健康度与心跳上报周期配置。
            </p>
          </div>
          <button
            onClick={openCreateModal}
            className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>新增定位耳标</span>
          </button>
        </div>

        {/* 4列紧凑汇总条 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#e8f1eb] bg-[#f8fbf9]">
          <div className="px-5 py-3">
            <div className="text-[11px] text-slate-500">在册定位耳标</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
              {stats.total} <span className="text-xs font-sans font-normal text-slate-400">枚</span>
            </div>
          </div>
          <div className="px-5 py-3">
            <div className="text-[11px] text-slate-500">已绑定鹿只</div>
            <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
              {stats.bound} <span className="text-xs font-sans font-normal text-slate-400">头</span>
            </div>
          </div>
          <div className="px-5 py-3">
            <div className="text-[11px] text-slate-500">通信正常上报</div>
            <div className="text-xl font-bold font-mono tabular-nums text-blue-700 mt-0.5">
              {stats.online} <span className="text-xs font-sans font-normal text-slate-400">枚</span>
            </div>
          </div>
          <div className="px-5 py-3">
            <div className="text-[11px] text-slate-500">告警 / 低电关注</div>
            <div className="text-xl font-bold font-mono tabular-nums text-amber-700 mt-0.5">
              {stats.alert} <span className="text-xs font-sans font-normal text-slate-400">枚</span>
            </div>
          </div>
        </div>
      </div>

      {/* 操作反馈提示 */}
      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* 检索过滤 + 耳标数据表格 */}
      <div className="bg-white rounded-xl border border-[#d6e4db] shadow-xs overflow-hidden">
        <div className="p-3.5 border-b border-[#e8f1eb] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="搜索耳标编号 / 绑定鹿只 / 所属鹿舍..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 pl-9 pr-3 py-1.5 rounded-lg w-72 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#f3f7f4] rounded-lg border border-[#e0ebe3]">
              {(
                [
                  { key: 'all', label: '全部状态' },
                  { key: 'online', label: '正常上报' },
                  { key: 'alert', label: '告警关注' },
                  { key: 'offline', label: '离线' },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  onClick={() => setStatusFilter(item.key)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === item.key
                      ? 'bg-white text-emerald-800 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <span className="text-xs text-slate-500">
            匹配结果 <strong className="font-mono tabular-nums text-emerald-700">{filteredTags.length}</strong> 枚
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">耳标编号 (RFID)</th>
                <th className="px-4 py-3">耳标名称与型号</th>
                <th className="px-4 py-3">关联绑定鹿只</th>
                <th className="px-4 py-3">所属圈舍</th>
                <th className="px-4 py-3">通信频段 / 测温精度</th>
                <th className="px-4 py-3">上报周期</th>
                <th className="px-4 py-3 text-right">电池电量</th>
                <th className="px-4 py-3 text-right">信号强度</th>
                <th className="px-4 py-3">通信状态</th>
                <th className="px-4 py-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {filteredTags.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center font-sans text-slate-500">
                    暂无匹配的定位耳标记录，请调整筛选条件或点击右上角「新增定位耳标」建档。
                  </td>
                </tr>
              ) : (
                filteredTags.map((dev) => {
                  const boundDeer = getBoundDeer(dev);
                  const battery = dev.battery ?? 90;
                  const rssi = dev.signalStrength ?? -58;
                  const rfBand = (dev.extraData?.rfBand as string) || '840-960MHz UHF + BLE 5.2';
                  const tempAccuracy = (dev.extraData?.tempAccuracy as string) || '±0.1℃';
                  const intervalMin = Number(dev.extraData?.reportIntervalMin) || 5;

                  return (
                    <tr key={dev.id} className="hover:bg-slate-50/90 transition-colors">
                      <td className="px-4 py-3 font-bold text-blue-700 whitespace-nowrap">{dev.code}</td>
                      <td className="px-4 py-3 font-sans">
                        <div className="text-slate-900 font-medium">{dev.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{dev.model} · {dev.firmwareVersion}</div>
                      </td>
                      <td className="px-4 py-3 font-sans">
                        {boundDeer ? (
                          <button
                            onClick={() => onSelectDeer(boundDeer)}
                            className="text-emerald-700 hover:text-emerald-900 font-medium inline-flex items-center gap-1 cursor-pointer underline-offset-2 hover:underline"
                          >
                            <Link2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{boundDeer.name}</span>
                          </button>
                        ) : (
                          <span className="text-slate-400">未绑定待领用</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-sans text-slate-700">{dev.houseName}</td>
                      <td className="px-4 py-3 font-sans">
                        <div className="text-slate-700">{rfBand}</div>
                        <div className="text-[11px] text-emerald-700 font-mono">测温精度 {tempAccuracy}</div>
                      </td>
                      <td className="px-4 py-3 font-sans text-slate-600 tabular-nums">
                        每 {intervalMin} 分钟
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <span
                          className={`inline-flex items-center justify-end gap-1 font-semibold ${
                            battery < 35 ? 'text-rose-600' : battery < 60 ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          <Battery className="w-3.5 h-3.5" />
                          {battery}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600 tabular-nums">{rssi} dBm</td>
                      <td className="px-4 py-3 font-sans">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            dev.status === 'online'
                              ? 'text-emerald-700'
                              : dev.status === 'alert'
                              ? 'text-amber-700'
                              : 'text-rose-600'
                          }`}
                        >
                          <Radio className="w-3.5 h-3.5" />
                          {dev.status === 'online'
                            ? '正常上报'
                            : dev.status === 'alert'
                            ? '告警关注'
                            : '离线'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-sans whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEditModal(dev)}
                            className="px-2.5 py-1 rounded-md text-[11px] text-slate-700 hover:text-emerald-800 hover:bg-emerald-50 border border-slate-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            编辑
                          </button>
                          <button
                            onClick={() => handleDelete(dev)}
                            className="px-2 py-1 rounded-md text-[11px] text-rose-600 hover:bg-rose-50 border border-rose-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                            title="删除该耳标"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 定位耳标独立表单弹窗 */}
      {modalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-[#d6e4db] shadow-2xl w-full max-w-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {editingId ? '编辑定位耳标档案' : '新增定位耳标入库'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  配置耳标 RFID 编号、鹿只绑定关系、测温精度与定位心跳上报参数
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">耳标编号 (RFID) *</label>
                  <input
                    type="text"
                    required
                    value={formState.code}
                    onChange={(e) => setFormState({ ...formState, code: e.target.value })}
                    placeholder="如 E501-R1-0201"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">耳标名称 *</label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    placeholder="如 皮下测温定位耳标#201"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">硬件型号</label>
                  <select
                    value={formState.model}
                    onChange={(e) => setFormState({ ...formState, model: e.target.value })}
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="E501-R1">E501-R1 (皮下测温+计步+UHF/BLE双模)</option>
                    <option value="E501-R2">E501-R2 (轻量化定位计步耳标)</option>
                    <option value="E502-PRO">E502-PRO (后山广域长续航定位耳标)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">通信频段协议</label>
                  <select
                    value={formState.rfBand}
                    onChange={(e) => setFormState({ ...formState, rfBand: e.target.value })}
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="840-960MHz UHF + BLE 5.2">840-960MHz UHF + BLE 5.2</option>
                    <option value="902-928MHz UHF 无源">902-928MHz UHF 无源</option>
                    <option value="2.4GHz BLE 5.2 有源定位">2.4GHz BLE 5.2 有源定位</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">绑定鹿只档案</label>
                  <select
                    value={formState.boundDeerId}
                    onChange={(e) => {
                      const deer = deers.find((d) => d.id === e.target.value);
                      setFormState({
                        ...formState,
                        boundDeerId: e.target.value,
                        houseName: deer ? deer.houseName : formState.houseName,
                      });
                    }}
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="">暂不绑定（库存待领用）</option>
                    {deers.slice(0, 60).map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.earTagId} · {d.name} ({d.houseName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">所属圈舍区域</label>
                  <select
                    value={formState.houseName}
                    onChange={(e) => setFormState({ ...formState, houseName: e.target.value })}
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    {houses.map((h) => (
                      <option key={h.id} value={h.name}>
                        {h.name}
                      </option>
                    ))}
                    <option value="后山放牧外围区">后山放牧外围区</option>
                    <option value="库房备用耳标箱">库房备用耳标箱</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">测温精度 / 上报心跳周期</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={formState.tempAccuracy}
                      onChange={(e) => setFormState({ ...formState, tempAccuracy: e.target.value })}
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="±0.1℃">±0.1℃ 医用级</option>
                      <option value="±0.2℃">±0.2℃ 标准级</option>
                    </select>
                    <select
                      value={formState.reportIntervalMin}
                      onChange={(e) =>
                        setFormState({ ...formState, reportIntervalMin: Number(e.target.value) })
                      }
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value={5}>每 5 分钟</option>
                      <option value={15}>每 15 分钟</option>
                      <option value={60}>每 60 分钟整点</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">电量 (%) / 通信状态</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={formState.battery}
                      onChange={(e) => setFormState({ ...formState, battery: Number(e.target.value) })}
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                    <select
                      value={formState.status}
                      onChange={(e) =>
                        setFormState({
                          ...formState,
                          status: e.target.value as 'online' | 'offline' | 'alert',
                        })
                      }
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="online">正常上报</option>
                      <option value="alert">告警关注</option>
                      <option value="offline">离线</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer"
                >
                  {editingId ? '保存修改' : '确认入库'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
