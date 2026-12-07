import React, { useMemo, useState } from 'react';
import {
  DeerRecord,
  TransferRecord,
  HouseInfo,
  HouseArchiveDeerAction,
  DeviceInfo,
  BaseStationZone,
} from '../../types/deer';
import {
  Plus,
  Search,
  ArrowRightLeft,
  Check,
  FileSpreadsheet,
  Building2,
  Pencil,
  Link2,
  RotateCcw,
  Archive,
  ArchiveRestore,
  AlertTriangle,
  CheckCircle2,
  Users,
  X,
  Eye,
  Radio,
  Video,
  Thermometer,
} from 'lucide-react';

interface BasicInfoManagerProps {
  subTab: 'entry' | 'transfer' | 'house';
  deers: DeerRecord[];
  houses: HouseInfo[];
  devices: DeviceInfo[];
  baseStations?: BaseStationZone[];
  transfers: TransferRecord[];
  onAddDeer: (deer: Partial<DeerRecord>) => void;
  onBatchAddDeers: (count: number, breed: '梅花鹿' | '马鹿' | '白鹿', houseId: string) => void;
  onUpdateDeer: (deerId: string, updates: Partial<DeerRecord>) => void;
  onBindEarTag: (deerId: string, earTagId: string) => void;
  onRecycleEarTag: (deerId: string) => void;
  onAddTransfer: (transfer: Omit<TransferRecord, 'id'>) => void;
  onSelectDeer: (deer: DeerRecord) => void;
  onSaveHouse?: (house: HouseInfo, isNew: boolean) => void;
  onArchiveHouse?: (
    houseId: string,
    options: {
      reason: string;
      operator: string;
      deerAction: HouseArchiveDeerAction;
      targetHouseId?: string;
      transferType?: TransferRecord['transferType'];
    }
  ) => void;
  onRestoreHouse?: (houseId: string) => void;
}

const formatDateTimeSeconds = (date: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

export const BasicInfoManager: React.FC<BasicInfoManagerProps> = ({
  subTab,
  deers,
  houses,
  devices,
  baseStations = [],
  transfers,
  onAddDeer,
  onBatchAddDeers,
  onUpdateDeer,
  onBindEarTag,
  onRecycleEarTag,
  onAddTransfer,
  onSelectDeer,
  onSaveHouse,
  onArchiveHouse,
  onRestoreHouse,
}) => {
  const activeHouses = useMemo(() => houses.filter((h) => !h.archived), [houses]);
  const archivedHouses = useMemo(() => houses.filter((h) => Boolean(h.archived)), [houses]);
  const archivedHouseIdSet = useMemo(
    () => new Set(archivedHouses.map((h) => h.id)),
    [archivedHouses]
  );

  // 单个录入弹窗状态
  const [showSingleModal, setShowSingleModal] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [editingDeer, setEditingDeer] = useState<DeerRecord | null>(null);
  const [bindingDeer, setBindingDeer] = useState<DeerRecord | null>(null);
  const [bindTagInput, setBindTagInput] = useState('');
  const [bindError, setBindError] = useState('');
  const [recyclingDeer, setRecyclingDeer] = useState<DeerRecord | null>(null);

  // 鹿舍管理状态（新增、编辑、归档、恢复、查看关联鹿只）
  const [houseSearch, setHouseSearch] = useState('');
  const [houseTypeFilter, setHouseTypeFilter] = useState<'ALL' | HouseInfo['type']>('ALL');
  const [houseArchiveFilter, setHouseArchiveFilter] = useState<'all' | 'active' | 'archived'>('all');
  const [houseNotice, setHouseNotice] = useState<string | null>(null);
  const [showHouseModal, setShowHouseModal] = useState(false);
  const [editingHouse, setEditingHouse] = useState<HouseInfo | null>(null);
  const [houseFormError, setHouseFormError] = useState('');
  const [houseForm, setHouseForm] = useState<{
    id: string;
    name: string;
    type: HouseInfo['type'];
    capacity: number;
    penCount: number;
    manager: string;
    hostId: string;
    tempSensorId: string;
    cameraIdsText: string;
    status: HouseInfo['status'];
    note: string;
  }>({
    id: '',
    name: '',
    type: '公鹿舍',
    capacity: 50,
    penCount: 10,
    manager: '张班长',
    hostId: 'BS-H05',
    tempSensorId: 'ENV-BOX-05',
    cameraIdsText: '',
    status: 'normal',
    note: '',
  });
  const [archivingHouse, setArchivingHouse] = useState<HouseInfo | null>(null);
  const [archiveError, setArchiveError] = useState('');
  const [archiveForm, setArchiveForm] = useState<{
    deerAction: HouseArchiveDeerAction;
    targetHouseId: string;
    transferType: TransferRecord['transferType'];
    reason: string;
    operator: string;
  }>({
    deerAction: 'transfer_target',
    targetHouseId: '',
    transferType: '常规调群',
    reason: '圈舍改造升级，暂停使用',
    operator: '张工',
  });
  const [viewingHouse, setViewingHouse] = useState<HouseInfo | null>(null);
  const [restoringHouse, setRestoringHouse] = useState<HouseInfo | null>(null);

  // 搜索与过滤
  const [nameSearch, setNameSearch] = useState('');
  const [earTagSearch, setEarTagSearch] = useState('');
  const [selectedHouseFilter, setSelectedHouseFilter] = useState('ALL');
  const [selectedBreedFilter, setSelectedBreedFilter] = useState('ALL');

  // 编辑鹿只表单
  const [editForm, setEditForm] = useState({
    name: '',
    earTagId: '',
    breed: '梅花鹿' as '梅花鹿' | '马鹿' | '白鹿',
    gender: '公' as '公' | '母',
    ageMonths: 18,
    weightKg: 95,
    houseId: 'H-01',
    temperature: 38.6,
    creator: '',
    healthNote: '',
  });

  // 新增单个鹿只表单
  const [newDeerForm, setNewDeerForm] = useState({
    name: '梅花鹿-新入库-001',
    breed: '梅花鹿' as '梅花鹿' | '马鹿' | '白鹿',
    gender: '公' as '公' | '母',
    ageMonths: 18,
    weightKg: 95,
    houseId: 'H-01',
    earTagId: `E501-R1-${String(deers.length + 1).padStart(4, '0')}`,
    rfidUid: `RFID-900M-${(deers.length + 1).toString(16).toUpperCase().padStart(8, '0')}`,
    batchNo: 'B202609-NEW',
  });

  // 批量入库表单
  const [batchForm, setBatchForm] = useState({
    count: 10,
    breed: '梅花鹿' as '梅花鹿' | '马鹿' | '白鹿',
    houseId: 'H-01',
  });

  // 转舍调群表单
  const [transferForm, setTransferForm] = useState({
    tagId: deers.find((d) => d.earTagId && d.earTagId !== '未绑定')?.earTagId || '',
    toHouse: 'H-04',
    transferType: '病患隔离' as TransferRecord['transferType'],
    operator: '李兽医 (驻场)',
    reason: '体温高于警戒线，安排特护隔离舍观察',
  });

  const showHouseFeedback = (msg: string) => {
    setHouseNotice(msg);
    setTimeout(() => {
      setHouseNotice((prev) => (prev === msg ? null : prev));
    }, 5000);
  };

  const getNextHouseCode = () => {
    const maxNum = houses.reduce((max, h) => {
      const match = h.id.match(/(\d+)$/);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);
    return `H-${String(maxNum + 1).padStart(2, '0')}`;
  };

  const openCreateHouseModal = () => {
    const nextCode = getNextHouseCode();
    const seq = nextCode.replace('H-', '');
    setEditingHouse(null);
    setHouseFormError('');
    setHouseForm({
      id: nextCode,
      name: `${Number(seq)}号新建鹿舍`,
      type: '综合鹿舍',
      capacity: 50,
      penCount: 10,
      manager: '张班长',
      hostId: `BS-H${seq}`,
      tempSensorId: `ENV-BOX-${seq}`,
      cameraIdsText: '',
      status: 'normal',
      note: '',
    });
    setShowHouseModal(true);
  };

  const openEditHouseModal = (house: HouseInfo) => {
    setEditingHouse(house);
    setHouseFormError('');
    setHouseForm({
      id: house.id,
      name: house.name,
      type: house.type,
      capacity: house.capacity,
      penCount: house.penCount ?? 10,
      manager: house.manager || '',
      hostId: house.hostId,
      tempSensorId: house.tempSensorId,
      cameraIdsText: house.cameraIds.join(', '),
      status: house.status,
      note: house.note || '',
    });
    setShowHouseModal(true);
  };

  const handleHouseFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = houseForm.id.trim().toUpperCase();
    const cleanName = houseForm.name.trim();
    if (!cleanId) {
      setHouseFormError('请输入鹿舍编号（如 H-05）');
      return;
    }
    if (!cleanName) {
      setHouseFormError('请输入鹿舍名称');
      return;
    }
    if (!editingHouse && houses.some((h) => h.id.toUpperCase() === cleanId)) {
      setHouseFormError(`鹿舍编号 ${cleanId} 已存在，请更换其他编号`);
      return;
    }
    if (houses.some((h) => h.name === cleanName && h.id !== editingHouse?.id)) {
      setHouseFormError(`鹿舍名称「${cleanName}」已存在，请使用唯一名称`);
      return;
    }
    if (Number(houseForm.capacity) < 1) {
      setHouseFormError('核定容量至少为 1 头');
      return;
    }

    const parsedCameras = houseForm.cameraIdsText
      .split(/[,，\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: HouseInfo = editingHouse
      ? {
          ...editingHouse,
          name: cleanName,
          type: houseForm.type,
          capacity: Number(houseForm.capacity),
          penCount: Number(houseForm.penCount) || undefined,
          manager: houseForm.manager.trim() || undefined,
          hostId: houseForm.hostId.trim() || editingHouse.hostId,
          tempSensorId: houseForm.tempSensorId.trim() || editingHouse.tempSensorId,
          cameraIds: parsedCameras,
          status: houseForm.status,
          note: houseForm.note.trim() || undefined,
        }
      : {
          id: cleanId,
          name: cleanName,
          type: houseForm.type,
          capacity: Number(houseForm.capacity),
          currentCount: 0,
          penCount: Number(houseForm.penCount) || 10,
          manager: houseForm.manager.trim() || '张班长',
          hostId: houseForm.hostId.trim() || `BS-${cleanId}`,
          tempSensorId: houseForm.tempSensorId.trim() || `ENV-${cleanId}`,
          cameraIds: parsedCameras,
          temperature: 19.5,
          humidity: 58,
          nh3: 7.5,
          h2s: 1.0,
          co2: 640,
          pm25: 20,
          status: houseForm.status,
          note: houseForm.note.trim() || undefined,
          archived: false,
        };

    onSaveHouse?.(payload, !editingHouse);
    setShowHouseModal(false);
    if (editingHouse) {
      const nameChanged = editingHouse.name !== cleanName;
      showHouseFeedback(
        nameChanged
          ? `已保存【${cleanName}】信息修改，并同步更新关联鹿只与设备的鹿舍名称。`
          : `已更新鹿舍【${cleanName}】(${cleanId}) 配置信息。`
      );
    } else {
      showHouseFeedback(`已新增鹿舍【${cleanName}】(${cleanId})，核定容量 ${payload.capacity} 头。`);
    }
  };

  const openArchiveHouseModal = (house: HouseInfo) => {
    const linkedCount = deers.filter((d) => d.houseId === house.id).length;
    const otherActives = activeHouses.filter((h) => h.id !== house.id);
    setArchivingHouse(house);
    setArchiveError('');
    setArchiveForm({
      deerAction:
        linkedCount > 0
          ? otherActives.length > 0
            ? 'transfer_target'
            : 'unassign'
          : 'keep_readonly',
      targetHouseId: otherActives[0]?.id || '',
      transferType: '常规调群',
      reason: '圈舍消杀休整与设施维护',
      operator: '张工',
    });
  };

  const handleArchiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!archivingHouse) return;
    const linkedDeers = deers.filter((d) => d.houseId === archivingHouse.id);
    if (linkedDeers.length > 0 && archiveForm.deerAction === 'transfer_target') {
      if (!archiveForm.targetHouseId) {
        setArchiveError('请选择接收迁移鹿只的目标在用鹿舍');
        return;
      }
    }
    if (!archiveForm.reason.trim()) {
      setArchiveError('请填写归档原因');
      return;
    }

    const targetHouse = houses.find((h) => h.id === archiveForm.targetHouseId);
    onArchiveHouse?.(archivingHouse.id, {
      reason: archiveForm.reason.trim(),
      operator: archiveForm.operator.trim() || '张工',
      deerAction: archiveForm.deerAction,
      targetHouseId: archiveForm.targetHouseId || undefined,
      transferType: archiveForm.transferType,
    });

    const houseName = archivingHouse.name;
    setArchivingHouse(null);

    if (linkedDeers.length === 0) {
      showHouseFeedback(`已归档空置鹿舍【${houseName}】。`);
    } else if (archiveForm.deerAction === 'transfer_target' && targetHouse) {
      showHouseFeedback(
        `已归档【${houseName}】，原在栏 ${linkedDeers.length} 头鹿只已整群迁入【${targetHouse.name}】并写入转舍履历。`
      );
    } else if (archiveForm.deerAction === 'unassign') {
      showHouseFeedback(
        `已归档【${houseName}】，原在栏 ${linkedDeers.length} 头鹿只已移出并置为「待分群/已出栏暂存」状态。`
      );
    } else {
      showHouseFeedback(
        `已归档【${houseName}】，原关联的 ${linkedDeers.length} 头鹿只保留历史只读记录。`
      );
    }
  };

  const handleConfirmRestore = () => {
    if (!restoringHouse) return;
    const name = restoringHouse.name;
    onRestoreHouse?.(restoringHouse.id);
    setRestoringHouse(null);
    showHouseFeedback(`已恢复启用鹿舍【${name}】，现在可正常接收新入库及调群鹿只。`);
  };

  const filteredHouses = useMemo(() => {
    const kw = houseSearch.trim().toLowerCase();
    return houses.filter((h) => {
      const matchKw =
        !kw ||
        h.id.toLowerCase().includes(kw) ||
        h.name.toLowerCase().includes(kw) ||
        h.hostId.toLowerCase().includes(kw) ||
        (h.manager || '').toLowerCase().includes(kw);
      const matchType = houseTypeFilter === 'ALL' || h.type === houseTypeFilter;
      const matchArchive =
        houseArchiveFilter === 'all' ||
        (houseArchiveFilter === 'active' && !h.archived) ||
        (houseArchiveFilter === 'archived' && Boolean(h.archived));
      return matchKw && matchType && matchArchive;
    });
  }, [houses, houseSearch, houseTypeFilter, houseArchiveFilter]);

  const filteredDeers = deers.filter((d) => {
    const matchName = !nameSearch.trim() || d.name.includes(nameSearch.trim());
    const matchEarTag =
      !earTagSearch.trim() ||
      d.earTagId.includes(earTagSearch.trim()) ||
      d.rfidUid.includes(earTagSearch.trim());
    const matchHouse = selectedHouseFilter === 'ALL' || d.houseId === selectedHouseFilter;
    const matchBreed = selectedBreedFilter === 'ALL' || d.breed === selectedBreedFilter;
    return matchName && matchEarTag && matchHouse && matchBreed;
  });

  const availableEarTags = useMemo(() => {
    const boundCodes = new Set(
      deers.map((d) => d.earTagId).filter((code) => Boolean(code && code !== '未绑定'))
    );
    return devices.filter(
      (dev) =>
        dev.category === '耳标设备' &&
        !boundCodes.has(dev.code) &&
        !dev.extraData?.boundDeerId
    );
  }, [devices, deers]);

  const openBindModal = (deer: DeerRecord) => {
    setBindingDeer(deer);
    setBindTagInput(availableEarTags[0]?.code || '');
    setBindError('');
  };

  const handleBindSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bindingDeer) return;
    const cleanTag = bindTagInput.trim();
    if (!cleanTag) {
      setBindError('请选择或输入要绑定的耳标编码');
      return;
    }
    const conflictDeer = deers.find((d) => d.id !== bindingDeer.id && d.earTagId === cleanTag);
    if (conflictDeer) {
      setBindError(`耳标 ${cleanTag} 已绑定鹿只「${conflictDeer.name}」，请先回收后再绑定`);
      return;
    }
    onBindEarTag(bindingDeer.id, cleanTag);
    setBindingDeer(null);
    setBindTagInput('');
    setBindError('');
  };

  const handleRecycleConfirm = () => {
    if (!recyclingDeer) return;
    onRecycleEarTag(recyclingDeer.id);
    setRecyclingDeer(null);
  };

  const openEditModal = (deer: DeerRecord) => {
    setEditingDeer(deer);
    setEditForm({
      name: deer.name,
      earTagId: deer.earTagId === '未绑定' ? '' : deer.earTagId,
      breed: deer.breed,
      gender: deer.gender,
      ageMonths: deer.ageMonths,
      weightKg: deer.weightKg,
      houseId: deer.houseId,
      temperature: deer.temperature,
      creator: deer.creator || '',
      healthNote: deer.healthNote || '',
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDeer) return;
    const house = houses.find((h) => h.id === editForm.houseId);
    onUpdateDeer(editingDeer.id, {
      name: editForm.name.trim() || editingDeer.name,
      earTagId: editForm.earTagId.trim() || '未绑定',
      breed: editForm.breed,
      gender: editForm.gender,
      ageMonths: Number(editForm.ageMonths),
      weightKg: Number(editForm.weightKg),
      houseId: editForm.houseId,
      houseName: house ? house.name : editingDeer.houseName,
      temperature: Number(editForm.temperature),
      creator: editForm.creator.trim() || editingDeer.creator,
      healthNote: editForm.healthNote.trim(),
    });
    setEditingDeer(null);
  };

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const house = activeHouses.find((h) => h.id === newDeerForm.houseId) || activeHouses[0];
    if (!house) return;
    onAddDeer({
      ...newDeerForm,
      houseId: house.id,
      houseName: house.name,
      status: 'healthy',
      temperature: 38.6,
      dailySteps: 5400,
      activeHours: 8.2,
      batteryLevel: 100,
      signalDbm: -52,
      lastReportTime: '刚刚',
      posX: 25 + Math.random() * 20,
      posY: 25 + Math.random() * 20,
      inSafeZone: true,
      entryDate: formatDateTimeSeconds(new Date()),
      estrusScore: 10,
    });
    setShowSingleModal(false);
  };

  const handleBatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const house = activeHouses.find((h) => h.id === batchForm.houseId) || activeHouses[0];
    if (!house) return;
    onBatchAddDeers(batchForm.count, batchForm.breed, house.id);
    setNameSearch('');
    setEarTagSearch('');
    setSelectedHouseFilter('ALL');
    setSelectedBreedFilter('ALL');
    setShowBatchModal(false);
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetDeer = deers.find((d) => d.earTagId === transferForm.tagId);
    const targetHouse = activeHouses.find((h) => h.id === transferForm.toHouse) || activeHouses[0];
    if (!targetHouse) return;

    onAddTransfer({
      tagId: transferForm.tagId,
      deerName: targetDeer ? targetDeer.name : '未知鹿只',
      fromHouse: targetDeer ? targetDeer.houseName : '原圈舍',
      toHouse: targetHouse ? targetHouse.name : '目标圈舍',
      transferTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
      transferType: transferForm.transferType,
      operator: transferForm.operator,
      reason: transferForm.reason,
      status: '已生效',
    });
    setShowTransferModal(false);
  };

  return (
    <div className="space-y-4">
      {/* 1. 鹿只入库管理 */}
      {subTab === 'entry' && (
        <div className="space-y-3.5">
          {/* ===================== 顶部搜索与多维筛选卡片 (生态畜牧养殖主题) ===================== */}
          <div className="bg-white rounded-xl shadow-xs border border-[#d6e4db] p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-center">
              {/* 字段 1: 鹿只名称 */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  鹿只名称
                </label>
                <input
                  type="text"
                  placeholder="搜索鹿只名称..."
                  value={nameSearch}
                  onChange={(e) => setNameSearch(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-800 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors"
                />
              </div>

              {/* 字段 2: 耳标编码 */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  耳标编码
                </label>
                <input
                  type="text"
                  placeholder="如: E501-R1-0001"
                  value={earTagSearch}
                  onChange={(e) => setEarTagSearch(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-800 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors font-mono"
                />
              </div>

              {/* 字段 3: 鹿只品种 */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  品种类型
                </label>
                <select
                  value={selectedBreedFilter}
                  onChange={(e) => setSelectedBreedFilter(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-700 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors cursor-pointer"
                >
                  <option value="ALL">全部品种类型</option>
                  <option value="梅花鹿">双阳梅花鹿 (吉林原种)</option>
                  <option value="马鹿">东北马鹿 (高产型)</option>
                  <option value="白鹿">特异白鹿 (珍稀品系)</option>
                </select>
              </div>

              {/* 字段 4: 圈舍区域 */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  养殖圈舍区域
                </label>
                <select
                  value={selectedHouseFilter}
                  onChange={(e) => setSelectedHouseFilter(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-700 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors cursor-pointer"
                >
                  <option value="ALL">全部圈舍区域</option>
                  {houses.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}{h.archived ? ' (已归档)' : ''}
                    </option>
                  ))}
                  {deers.some((d) => d.houseId === 'UNASSIGNED') && (
                    <option value="UNASSIGNED">待分群/已出栏暂存</option>
                  )}
                </select>
              </div>

              {/* 按钮组: 查询与重置 */}
              <div className="flex items-end space-x-2 pt-4 sm:pt-0">
                <button
                  onClick={() => {}}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>查询</span>
                </button>
                <button
                  onClick={() => {
                    setNameSearch('');
                    setEarTagSearch('');
                    setSelectedHouseFilter('ALL');
                    setSelectedBreedFilter('ALL');
                  }}
                  className="px-3.5 py-2 border border-[#d6e4db] hover:bg-[#f2f7f4] text-slate-600 rounded-lg text-xs font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <span>重置</span>
                </button>
              </div>
            </div>
          </div>

          {/* ===================== 主数据台账卡片 (生态畜牧风格) ===================== */}
          <div className="bg-white rounded-xl shadow-xs border border-[#d6e4db] overflow-hidden">
            {/* 卡片顶栏操作区 */}
            <div className="p-4 border-b border-[#e8f1eb] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-slate-900">鹿只个体档案台账</span>
                <span className="text-xs text-slate-500">
                  共查询到 <strong className="text-emerald-700 font-mono font-bold">{filteredDeers.length}</strong> / {deers.length} 头鹿只
                </span>
              </div>

              <div className="flex items-center space-x-2.5">
                <button
                  id="batch-entry-btn"
                  onClick={() => {
                    if (!activeHouses.some((h) => h.id === batchForm.houseId) && activeHouses[0]) {
                      setBatchForm((prev) => ({ ...prev, houseId: activeHouses[0].id }));
                    }
                    setShowBatchModal(true);
                  }}
                  className="px-3.5 py-1.5 bg-[#f0f6f2] hover:bg-[#e2ede6] text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-[#d6e4db]"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                  <span>批量快速入库</span>
                </button>

                <button
                  id="single-entry-btn"
                  onClick={() => {
                    if (!activeHouses.some((h) => h.id === newDeerForm.houseId) && activeHouses[0]) {
                      setNewDeerForm((prev) => ({ ...prev, houseId: activeHouses[0].id }));
                    }
                    setShowSingleModal(true);
                  }}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>新建鹿只档案</span>
                </button>
              </div>
            </div>

            {/* 表格区 */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700 border-collapse">
                <thead className="bg-[#f6faf7] text-[11px] text-slate-500 font-semibold border-b border-[#e8f1eb]">
                  <tr>
                    <th className="px-4 py-3">耳标编码</th>
                    <th className="px-4 py-3">鹿只名称</th>
                    <th className="px-4 py-3">品种类型</th>
                    <th className="px-4 py-3">当前体征</th>
                    <th className="px-4 py-3">养殖所在圈舍区域</th>
                    <th className="px-4 py-3">建档人</th>
                    <th className="px-4 py-3">建档时间</th>
                    <th className="px-4 py-3 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef4f0] font-sans">
                  {filteredDeers.map((deer, idx) => {
                    const hasBoundEarTag = Boolean(deer.earTagId && deer.earTagId !== '未绑定');
                    return (
                      <tr key={deer.id} className="hover:bg-[#f6faf7] transition-colors">
                        {/* 耳标编码 (生态翡翠绿框胶囊) */}
                        <td className="px-4 py-3.5">
                          {hasBoundEarTag ? (
                            <span className="inline-block px-2.5 py-1 bg-emerald-50/90 border border-emerald-200/90 text-emerald-800 font-mono font-bold rounded-lg text-xs shadow-2xs">
                              {deer.earTagId}
                            </span>
                          ) : (
                            <span className="inline-block px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-500 rounded-lg text-xs">
                              未绑定
                            </span>
                          )}
                        </td>

                        {/* 鹿只名称 */}
                        <td className="px-4 py-3.5">
                          <div className="font-extrabold text-slate-900 text-xs tracking-tight">
                            {deer.name}
                          </div>
                        </td>

                        {/* 品种类型 */}
                        <td className="px-4 py-3.5">
                          <div className="text-slate-800 font-medium">{deer.breed} ({deer.gender})</div>
                        </td>

                        {/* 当前体征 */}
                        <td className="px-4 py-3.5">
                          <span className="font-mono text-xs font-bold text-slate-700">
                            {deer.temperature}℃
                          </span>
                        </td>

                        {/* 养殖所在圈舍区域 (暖草木微胶囊) */}
                        <td className="px-4 py-3.5">
                          {deer.houseId === 'UNASSIGNED' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                              <span>待分群/已出栏暂存</span>
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                                archivedHouseIdSet.has(deer.houseId)
                                  ? 'bg-slate-100 text-slate-600 border-slate-200'
                                  : 'bg-amber-50/80 text-amber-800 border-amber-200/80'
                              }`}
                            >
                              <span>📍</span>
                              <span>{deer.houseName}</span>
                              {archivedHouseIdSet.has(deer.houseId) && (
                                <span className="text-[10px] px-1 py-0.2 rounded bg-slate-200 text-slate-600">
                                  已归档
                                </span>
                              )}
                            </span>
                          )}
                        </td>

                        {/* 建档人 */}
                        <td className="px-4 py-3.5 text-xs text-slate-700">
                          {deer.creator || (idx % 2 === 0 ? '王建国' : '李海波')}
                        </td>

                        {/* 建档时间 */}
                        <td className="px-4 py-3.5 text-[11px] font-mono text-slate-500 whitespace-nowrap">
                          {deer.entryDate || '2026-03-01 09:00:00'}
                        </td>

                        {/* 操作 */}
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center space-x-1">
                            <button
                              onClick={() => onSelectDeer(deer)}
                              className="px-2 py-1 rounded-md text-[11px] text-emerald-700 hover:bg-emerald-50 border border-emerald-200 transition-colors cursor-pointer"
                            >
                              详情
                            </button>
                            <button
                              onClick={() => openEditModal(deer)}
                              className="px-2 py-1 rounded-md text-[11px] text-sky-700 hover:bg-sky-50 border border-sky-200 transition-colors cursor-pointer"
                            >
                              编辑
                            </button>
                            {hasBoundEarTag ? (
                              <button
                                onClick={() => setRecyclingDeer(deer)}
                                className="px-2 py-1 rounded-md text-[11px] text-rose-700 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                              >
                                回收
                              </button>
                            ) : (
                              <button
                                onClick={() => openBindModal(deer)}
                                className="px-2 py-1 rounded-md text-[11px] text-teal-700 hover:bg-teal-50 border border-teal-200 transition-colors cursor-pointer"
                              >
                                绑定
                              </button>
                            )}
                            <button
                              disabled={!hasBoundEarTag}
                              title={hasBoundEarTag ? '登记调群 / 转舍' : '请先绑定耳标后再调群'}
                              onClick={() => {
                                const fallbackTo = activeHouses.find((h) => h.id !== deer.houseId)?.id || activeHouses[0]?.id || '';
                                setTransferForm((prev) => ({
                                  ...prev,
                                  tagId: deer.earTagId,
                                  toHouse: activeHouses.some((h) => h.id === prev.toHouse) ? prev.toHouse : fallbackTo,
                                }));
                                setShowTransferModal(true);
                              }}
                              className={`px-2 py-1 rounded-md text-[11px] border transition-colors ${
                                hasBoundEarTag
                                  ? 'text-amber-600 hover:bg-amber-50 border-amber-200 cursor-pointer'
                                  : 'text-slate-400 bg-slate-50 border-slate-200 cursor-not-allowed'
                              }`}
                            >
                              调群
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. 转舍 / 调群管理 */}
      {subTab === 'transfer' && (
        <div className="space-y-3.5">
          <div className="bg-white p-4 rounded-xl border border-[#d6e4db] shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">转舍调群记录与通道自动更新</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                配合 900张/秒通道识读器 (RFID-PASS-4CH)，鹿只过门自动更新位置信息并生成履历。
              </p>
            </div>
            <button
              id="new-transfer-btn"
              onClick={() => {
                if (!activeHouses.some((h) => h.id === transferForm.toHouse) && activeHouses[0]) {
                  setTransferForm((prev) => ({ ...prev, toHouse: activeHouses[0].id }));
                }
                setShowTransferModal(true);
              }}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>登记调群 / 转舍</span>
            </button>
          </div>

          <div className="bg-white rounded-xl border border-[#d6e4db] shadow-xs overflow-hidden">
            <div className="p-3.5 border-b border-[#e8f1eb] flex justify-between items-center text-xs">
              <span className="font-bold text-slate-800">鹿只流转履历台账 (共 {transfers.length} 条记录)</span>
              <span className="text-[11px] text-emerald-700 font-medium">所有转舍数据即时同步至云端与PDA终端</span>
            </div>

            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50/80 text-[11px] text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5">流转单号</th>
                  <th className="px-4 py-2.5">耳标编号 (RFID)</th>
                  <th className="px-4 py-2.5">鹿只名称</th>
                  <th className="px-4 py-2.5">调出圈舍</th>
                  <th className="px-4 py-2.5">调入目标圈舍</th>
                  <th className="px-4 py-2.5">转群类型</th>
                  <th className="px-4 py-2.5">转舍原因</th>
                  <th className="px-4 py-2.5">经办人</th>
                  <th className="px-4 py-2.5">操作时间</th>
                  <th className="px-4 py-2.5">状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {transfers.map((tr) => (
                  <tr key={tr.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-2 text-emerald-700">{tr.id}</td>
                    <td className="px-4 py-2 font-bold text-slate-900">{tr.tagId}</td>
                    <td className="px-4 py-2 font-sans font-medium">{tr.deerName}</td>
                    <td className="px-4 py-2 font-sans text-slate-600">{tr.fromHouse}</td>
                    <td className="px-4 py-2 font-sans text-emerald-700 font-semibold">{tr.toHouse}</td>
                    <td className="px-4 py-2 font-sans">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] text-slate-700">
                        {tr.transferType}
                      </span>
                    </td>
                    <td className="px-4 py-2 font-sans text-slate-600">{tr.reason}</td>
                    <td className="px-4 py-2 font-sans text-slate-500">{tr.operator}</td>
                    <td className="px-4 py-2 text-slate-500">{tr.transferTime}</td>
                    <td className="px-4 py-2 font-sans">
                      <span className="text-emerald-700 flex items-center gap-1 font-bold text-[11px]">
                        <Check className="w-3.5 h-3.5" /> {tr.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. 鹿舍管理 */}
      {subTab === 'house' && (
        <div className="space-y-4">
          {/* 顶部页面标题与操作栏 */}
          <div className="bg-white p-4 rounded-xl border border-[#d6e4db] shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-700 shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">鹿舍管理</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  维护各鹿舍基础信息、核定容量与栏位规模、关联物联网测温基站与摄像头；归档鹿舍时可一键规划关联鹿只迁移或暂存方案。
                </p>
              </div>
            </div>
            <button
              id="add-house-btn"
              onClick={openCreateHouseModal}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>新增鹿舍</span>
            </button>
          </div>

          {/* 操作回执提示 */}
          {houseNotice && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs flex items-center justify-between gap-2 shadow-2xs">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{houseNotice}</span>
              </div>
              <button
                onClick={() => setHouseNotice(null)}
                className="text-emerald-600 hover:text-emerald-900 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 统计概览条 */}
          {(() => {
            const totalActiveCapacity = activeHouses.reduce((s, h) => s + h.capacity, 0);
            const totalActiveCount = activeHouses.reduce(
              (s, h) => s + deers.filter((d) => d.houseId === h.id).length,
              0
            );
            const activeAlertCount = activeHouses.filter(
              (h) => h.status === 'warning' || h.status === 'danger'
            ).length;
            const overallRate =
              totalActiveCapacity > 0
                ? Math.round((totalActiveCount / totalActiveCapacity) * 100)
                : 0;
            return (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white rounded-xl border border-[#d6e4db] p-3.5 shadow-xs">
                  <div className="text-[11px] text-slate-500">在用鹿舍 / 总数</div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-xl font-extrabold font-mono text-emerald-700">
                      {activeHouses.length}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">/ {houses.length} 栋</span>
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-[#d6e4db] p-3.5 shadow-xs">
                  <div className="text-[11px] text-slate-500">在用舍在栏 / 核定容量</div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-xl font-extrabold font-mono text-slate-900">
                      {totalActiveCount}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      / {totalActiveCapacity} 头 ({overallRate}%)
                    </span>
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-[#d6e4db] p-3.5 shadow-xs">
                  <div className="text-[11px] text-slate-500">环境预警鹿舍</div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span
                      className={`text-xl font-extrabold font-mono ${
                        activeAlertCount > 0 ? 'text-amber-600' : 'text-emerald-700'
                      }`}
                    >
                      {activeAlertCount}
                    </span>
                    <span className="text-xs text-slate-400">栋需关注</span>
                  </div>
                </div>
                <div
                  onClick={() =>
                    setHouseArchiveFilter((prev) => (prev === 'archived' ? 'all' : 'archived'))
                  }
                  className="bg-white rounded-xl border border-[#d6e4db] p-3.5 shadow-xs cursor-pointer hover:border-emerald-400 transition-colors"
                >
                  <div className="text-[11px] text-slate-500 flex items-center justify-between">
                    <span>已归档鹿舍</span>
                    <span className="text-[10px] text-emerald-700">点击筛选</span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-xl font-extrabold font-mono text-slate-700">
                      {archivedHouses.length}
                    </span>
                    <span className="text-xs text-slate-400">栋封存</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 搜索与状态筛选栏 */}
          <div className="bg-white rounded-xl border border-[#d6e4db] p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="搜索鹿舍编号、名称、基站或负责人..."
                  value={houseSearch}
                  onChange={(e) => setHouseSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-[#f6faf7] border border-[#d6e4db] rounded-lg text-xs text-slate-800 focus:bg-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <select
                value={houseTypeFilter}
                onChange={(e) => setHouseTypeFilter(e.target.value as any)}
                className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-emerald-600 focus:outline-none cursor-pointer"
              >
                <option value="ALL">全部鹿舍类型</option>
                <option value="公鹿舍">公鹿舍</option>
                <option value="母鹿舍">母鹿舍</option>
                <option value="育成鹿舍">育成鹿舍</option>
                <option value="隔离/产房">隔离/产房</option>
                <option value="综合鹿舍">综合鹿舍</option>
              </select>
            </div>

            <div className="inline-flex rounded-lg bg-[#f3f7f4] p-0.5 border border-[#d6e4db] text-xs">
              {(
                [
                  { key: 'all', label: `全部 (${houses.length})` },
                  { key: 'active', label: `在用中 (${activeHouses.length})` },
                  { key: 'archived', label: `已归档 (${archivedHouses.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setHouseArchiveFilter(tab.key)}
                  className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    houseArchiveFilter === tab.key
                      ? 'bg-white text-emerald-800 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* 鹿舍卡片列表 */}
          {filteredHouses.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#d6e4db] p-10 text-center text-xs text-slate-500">
              未找到符合筛选条件的鹿舍记录，可调整筛选条件或点击右上角「新增鹿舍」。
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
              {filteredHouses.map((house) => {
                const linkedCount = deers.filter((d) => d.houseId === house.id).length;
                const occupancy =
                  house.capacity > 0 ? Math.round((linkedCount / house.capacity) * 100) : 0;
                const isArchived = Boolean(house.archived);
                const isWarn = !isArchived && (house.status === 'warning' || house.status === 'danger');

                return (
                  <div
                    key={house.id}
                    className={`rounded-2xl border shadow-xs p-4 flex flex-col justify-between space-y-3 transition-all ${
                      isArchived
                        ? 'bg-slate-50/90 border-slate-200/90 text-slate-600'
                        : isWarn
                        ? 'bg-white border-amber-300/90'
                        : 'bg-white border-[#d6e4db] hover:border-emerald-400'
                    }`}
                  >
                    <div className="space-y-3">
                      {/* 顶部编号与状态 */}
                      <div className="flex justify-between items-start gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                                isArchived
                                  ? 'bg-slate-200 text-slate-600'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {house.id}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                              {house.type}
                            </span>
                          </div>
                          <h4
                            className={`text-sm font-bold mt-1.5 truncate ${
                              isArchived ? 'text-slate-600' : 'text-slate-900'
                            }`}
                            title={house.name}
                          >
                            {house.name}
                          </h4>
                          <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                            <span>负责人: {house.manager || '未指定'}</span>
                            <span>·</span>
                            <span>{house.penCount ?? 12} 个栏位</span>
                          </div>
                        </div>

                        {isArchived ? (
                          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200/80 text-slate-700">
                            <Archive className="w-3 h-3" /> 已归档
                          </span>
                        ) : house.status === 'danger' ? (
                          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                            告警中
                          </span>
                        ) : house.status === 'warning' ? (
                          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            环境预警
                          </span>
                        ) : (
                          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            在用正常
                          </span>
                        )}
                      </div>

                      {/* 在栏容量进度 */}
                      <div className="space-y-1 text-xs text-slate-600">
                        <div className="flex justify-between">
                          <span>在栏 / 容量:</span>
                          <strong className="font-mono text-slate-900">
                            {linkedCount} / {house.capacity} 只 ({occupancy}%)
                          </strong>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isArchived
                                ? 'bg-slate-400'
                                : occupancy >= 95
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, occupancy)}%` }}
                          />
                        </div>
                      </div>

                      {/* 关联物联设备与环境指标 */}
                      <div className="pt-2 border-t border-slate-100 text-[11px] space-y-1 text-slate-500 font-mono">
                        <div className="flex justify-between">
                          <span className="flex items-center gap-1 font-sans">
                            <Radio className="w-3 h-3 text-emerald-600" /> 定位基站:
                          </span>
                          <span className="text-emerald-700 font-bold">{house.hostId}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="flex items-center gap-1 font-sans">
                            <Thermometer className="w-3 h-3 text-sky-600" /> 环境采集箱:
                          </span>
                          <span className="text-slate-700">{house.tempSensorId}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="flex items-center gap-1 font-sans">
                            <Video className="w-3 h-3 text-indigo-600" /> AI球机:
                          </span>
                          <span className="text-slate-800">{house.cameraIds.length} 路 4MP</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-sans">舍温 / 湿度 / NH₃:</span>
                          <span className={house.nh3 > 15 ? 'text-rose-600 font-bold' : 'text-slate-800'}>
                            {house.temperature}℃ / {house.humidity}% / {house.nh3}ppm
                          </span>
                        </div>
                      </div>

                      {/* 归档说明与关联鹿只处置方案 */}
                      {isArchived && (
                        <div className="bg-slate-100/90 border border-slate-200 rounded-xl p-2.5 text-[11px] space-y-1 text-slate-600">
                          <div className="font-bold text-slate-700 flex items-center justify-between">
                            <span>归档档案记录</span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {house.archivedAt?.slice(0, 10)}
                            </span>
                          </div>
                          <div>原因：{house.archiveReason || '常规归档'}</div>
                          <div className="text-emerald-800 font-medium">
                            鹿只处置：
                            {house.archiveDeerAction === 'transfer_target'
                              ? `已整群迁入【${house.archiveTargetHouseName}】(${house.archiveHandledCount ?? 0}头)`
                              : house.archiveDeerAction === 'unassign'
                              ? `已转为待分群暂存 (${house.archiveHandledCount ?? 0}头)`
                              : house.archiveDeerAction === 'keep_readonly'
                              ? `保留原鹿舍历史关联 (${house.archiveHandledCount ?? 0}头)`
                              : '空舍直接归档'}
                          </div>
                        </div>
                      )}

                      {!isArchived && house.note && (
                        <p className="text-[11px] text-slate-400 line-clamp-1" title={house.note}>
                          备注：{house.note}
                        </p>
                      )}
                    </div>

                    {/* 底部操作按钮组 */}
                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-1.5 text-[11px]">
                      <button
                        onClick={() => setViewingHouse(house)}
                        className="px-2.5 py-1 rounded-lg border border-[#d6e4db] text-slate-700 hover:bg-[#f3f7f4] font-medium flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Eye className="w-3 h-3 text-emerald-700" />
                        <span>鹿只 ({linkedCount})</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openEditHouseModal(house)}
                          className="px-2.5 py-1 rounded-lg border border-sky-200 text-sky-700 hover:bg-sky-50 font-medium flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>编辑</span>
                        </button>

                        {!isArchived ? (
                          <button
                            onClick={() => openArchiveHouseModal(house)}
                            className="px-2.5 py-1 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50 font-medium flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Archive className="w-3 h-3" />
                            <span>归档</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => setRestoringHouse(house)}
                            className="px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <ArchiveRestore className="w-3 h-3" />
                            <span>恢复启用</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 单个录入建档弹窗 */}
      {showSingleModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl max-w-lg w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-600" /> 单个鹿只入库与耳标绑定
              </h3>
              <button onClick={() => setShowSingleModal(false)} className="text-slate-400 hover:text-slate-700">
                ✕
              </button>
            </div>

            <form onSubmit={handleSingleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">鹿只名称/编号</label>
                  <input
                    type="text"
                    required
                    value={newDeerForm.name}
                    onChange={(e) => setNewDeerForm({ ...newDeerForm, name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">测温计步耳标ID (E501-R1)</label>
                  <input
                    type="text"
                    required
                    value={newDeerForm.earTagId}
                    onChange={(e) => setNewDeerForm({ ...newDeerForm, earTagId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-emerald-700 font-mono focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">品种</label>
                  <select
                    value={newDeerForm.breed}
                    onChange={(e) => setNewDeerForm({ ...newDeerForm, breed: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  >
                    <option value="梅花鹿">双阳梅花鹿</option>
                    <option value="马鹿">东北马鹿</option>
                    <option value="白鹿">特异白鹿</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">性别</label>
                  <select
                    value={newDeerForm.gender}
                    onChange={(e) => setNewDeerForm({ ...newDeerForm, gender: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  >
                    <option value="公">公 (雄性)</option>
                    <option value="母">母 (雌性)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">月龄</label>
                  <input
                    type="number"
                    value={newDeerForm.ageMonths}
                    onChange={(e) => setNewDeerForm({ ...newDeerForm, ageMonths: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">分配初始圈舍</label>
                  <select
                    value={newDeerForm.houseId}
                    onChange={(e) => setNewDeerForm({ ...newDeerForm, houseId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  >
                    {activeHouses.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} (在栏 {h.currentCount}/{h.capacity})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">体重 (kg)</label>
                  <input
                    type="number"
                    value={newDeerForm.weightKg}
                    onChange={(e) => setNewDeerForm({ ...newDeerForm, weightKg: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  />
                </div>
              </div>

              <div className="bg-emerald-50 p-2.5 rounded-xl border border-emerald-200/80 text-[11px] text-emerald-800">
                ✓ 自动生成RFID电子档案与唯一档案号，数据毫秒级同步至边缘测温主机与PDA终端。
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowSingleModal(false)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm"
                >
                  确认录入建档
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 批量快速入库弹窗 */}
      {showBatchModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl max-w-md w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> 批量快速入库生成
              </h3>
              <button onClick={() => setShowBatchModal(false)} className="text-slate-400 hover:text-slate-700">
                ✕
              </button>
            </div>

            <form onSubmit={handleBatchSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 mb-1">批量入库数量 (只)</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={batchForm.count}
                  onChange={(e) => setBatchForm({ ...batchForm, count: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-600 mb-1">品种</label>
                <select
                  value={batchForm.breed}
                  onChange={(e) => setBatchForm({ ...batchForm, breed: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                >
                  <option value="梅花鹿">双阳梅花鹿</option>
                  <option value="马鹿">东北马鹿</option>
                  <option value="白鹿">特异白鹿</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 mb-1">目标圈舍</label>
                <select
                  value={batchForm.houseId}
                  onChange={(e) => setBatchForm({ ...batchForm, houseId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                >
                  {activeHouses.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} (在栏 {h.currentCount}/{h.capacity})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowBatchModal(false)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm"
                >
                  立即批量入库
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 登记转舍调群弹窗 */}
      {showTransferModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl max-w-lg w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-emerald-600" /> 登记鹿只调群 / 转舍
              </h3>
              <button onClick={() => setShowTransferModal(false)} className="text-slate-400 hover:text-slate-700">
                ✕
              </button>
            </div>

            <form onSubmit={handleTransferSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 mb-1">选择调出鹿只 (耳标号)</label>
                <select
                  value={transferForm.tagId}
                  onChange={(e) => setTransferForm({ ...transferForm, tagId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 font-mono font-bold"
                >
                  {deers
                    .filter((d) => d.earTagId && d.earTagId !== '未绑定')
                    .map((d) => (
                      <option key={d.id} value={d.earTagId}>
                        {d.earTagId} - {d.name} ({d.houseName})
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">目标调入圈舍</label>
                  <select
                    value={transferForm.toHouse}
                    onChange={(e) => setTransferForm({ ...transferForm, toHouse: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  >
                    {activeHouses.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} (在栏 {h.currentCount}/{h.capacity})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 mb-1">转群类型</label>
                  <select
                    value={transferForm.transferType}
                    onChange={(e) => setTransferForm({ ...transferForm, transferType: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  >
                    <option value="发情配种">发情配种转舍</option>
                    <option value="病患隔离">病患隔离特护</option>
                    <option value="断奶分栏">育成断奶分栏</option>
                    <option value="常规调配">常规舍位调配</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 mb-1">经办人</label>
                <input
                  type="text"
                  value={transferForm.operator}
                  onChange={(e) => setTransferForm({ ...transferForm, operator: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                />
              </div>

              <div>
                <label className="block text-slate-600 mb-1">转舍原因说明</label>
                <textarea
                  rows={2}
                  value={transferForm.reason}
                  onChange={(e) => setTransferForm({ ...transferForm, reason: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm"
                >
                  立即生效流转
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 编辑鹿只信息弹窗 */}
      {editingDeer && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl max-w-lg w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-sky-600" /> 编辑鹿只档案信息
              </h3>
              <button
                onClick={() => setEditingDeer(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">鹿只名称</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">耳标编码</label>
                  <input
                    type="text"
                    placeholder="留空则保持未绑定"
                    value={editForm.earTagId}
                    onChange={(e) => setEditForm({ ...editForm, earTagId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-emerald-700 font-mono focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">品种类型</label>
                  <select
                    value={editForm.breed}
                    onChange={(e) => setEditForm({ ...editForm, breed: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  >
                    <option value="梅花鹿">双阳梅花鹿</option>
                    <option value="马鹿">东北马鹿</option>
                    <option value="白鹿">特异白鹿</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">性别</label>
                  <select
                    value={editForm.gender}
                    onChange={(e) => setEditForm({ ...editForm, gender: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  >
                    <option value="公">公</option>
                    <option value="母">母</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">当前体征 (℃)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={editForm.temperature}
                    onChange={(e) => setEditForm({ ...editForm, temperature: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">养殖所在圈舍区域</label>
                  <select
                    value={editForm.houseId}
                    onChange={(e) => setEditForm({ ...editForm, houseId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  >
                    {!activeHouses.some((h) => h.id === editForm.houseId) && (
                      <option value={editForm.houseId} disabled>
                        {editingDeer.houseName} ({editForm.houseId === 'UNASSIGNED' ? '待分群' : '已归档'})
                      </option>
                    )}
                    {activeHouses.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">月龄</label>
                  <input
                    type="number"
                    value={editForm.ageMonths}
                    onChange={(e) => setEditForm({ ...editForm, ageMonths: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">体重 (kg)</label>
                  <input
                    type="number"
                    value={editForm.weightKg}
                    onChange={(e) => setEditForm({ ...editForm, weightKg: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">建档人</label>
                  <input
                    type="text"
                    value={editForm.creator}
                    onChange={(e) => setEditForm({ ...editForm, creator: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">健康与巡检备注</label>
                  <input
                    type="text"
                    value={editForm.healthNote}
                    onChange={(e) => setEditForm({ ...editForm, healthNote: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingDeer(null)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                >
                  保存修改
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 绑定耳标弹窗 */}
      {bindingDeer && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl max-w-md w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Link2 className="w-4 h-4 text-teal-600" /> 绑定测温耳标
              </h3>
              <button
                onClick={() => setBindingDeer(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleBindSubmit} className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1">
                <div>
                  <span className="text-slate-400">绑定鹿只：</span>
                  <strong className="text-slate-900">{bindingDeer.name}</strong>
                </div>
                <div>
                  <span className="text-slate-400">所属圈舍：</span>
                  <span className="text-slate-700">{bindingDeer.houseName}</span>
                </div>
              </div>

              {availableEarTags.length > 0 && (
                <div>
                  <label className="block text-slate-600 mb-1">选择待领用/已回收耳标</label>
                  <select
                    value={availableEarTags.some((t) => t.code === bindTagInput) ? bindTagInput : ''}
                    onChange={(e) => {
                      setBindTagInput(e.target.value);
                      setBindError('');
                    }}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 font-mono"
                  >
                    <option value="">-- 请选择空闲耳标或下方手动输入 --</option>
                    {availableEarTags.map((tag) => (
                      <option key={tag.id} value={tag.code}>
                        {tag.code} · {tag.name} ({tag.lastActive})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-slate-600 mb-1">耳标编码</label>
                <input
                  type="text"
                  required
                  placeholder="请输入或确认耳标编码，如 E501-R1-0201"
                  value={bindTagInput}
                  onChange={(e) => {
                    setBindTagInput(e.target.value);
                    setBindError('');
                  }}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-emerald-700 font-mono font-bold focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>

              {bindError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 rounded-xl text-[11px]">
                  {bindError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setBindingDeer(null)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                >
                  确认绑定
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 回收耳标确认弹窗 */}
      {recyclingDeer && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl max-w-md w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-rose-600" /> 确认回收耳标
              </h3>
              <button
                onClick={() => setRecyclingDeer(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-rose-50/70 border border-rose-200/80 p-3 rounded-xl space-y-1.5">
                <div>
                  <span className="text-slate-500">目标鹿只：</span>
                  <strong className="text-slate-900">{recyclingDeer.name}</strong>
                </div>
                <div>
                  <span className="text-slate-500">当前绑定耳标：</span>
                  <strong className="font-mono text-rose-700">{recyclingDeer.earTagId}</strong>
                </div>
              </div>

              <p className="text-slate-600 leading-relaxed">
                回收后，该鹿只耳标状态将变更为「未绑定」，原耳标将释放为空闲状态并可重新绑定给其他鹿只使用。
              </p>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setRecyclingDeer(null)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleRecycleConfirm}
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                >
                  确认回收
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 新增 / 编辑鹿舍弹窗 */}
      {showHouseModal && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200"
          onClick={() => setShowHouseModal(false)}
        >
          <div
            className="bg-white border border-slate-200/80 rounded-2xl max-w-xl w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  {editingHouse ? `编辑鹿舍信息 · ${editingHouse.id}` : '新增鹿舍档案'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {editingHouse
                    ? '修改鹿舍名称时，系统将自动同步更新关联鹿只与物联设备的鹿舍名称。'
                    : '配置鹿舍基本属性、栏位容量及绑定的定位基站与环境采集箱。'}
                </p>
              </div>
              <button
                onClick={() => setShowHouseModal(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleHouseFormSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">鹿舍编号 *</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingHouse)}
                    value={houseForm.id}
                    onChange={(e) => {
                      setHouseForm({ ...houseForm, id: e.target.value });
                      setHouseFormError('');
                    }}
                    placeholder="如 H-05"
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-mono text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">鹿舍名称 *</label>
                  <input
                    type="text"
                    required
                    value={houseForm.name}
                    onChange={(e) => {
                      setHouseForm({ ...houseForm, name: e.target.value });
                      setHouseFormError('');
                    }}
                    placeholder="如 5号生态繁育鹿舍"
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">鹿舍类型</label>
                  <select
                    value={houseForm.type}
                    onChange={(e) =>
                      setHouseForm({ ...houseForm, type: e.target.value as HouseInfo['type'] })
                    }
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  >
                    <option value="公鹿舍">公鹿舍</option>
                    <option value="母鹿舍">母鹿舍</option>
                    <option value="育成鹿舍">育成鹿舍</option>
                    <option value="隔离/产房">隔离/产房</option>
                    <option value="综合鹿舍">综合鹿舍</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">核定容量 (头) *</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={houseForm.capacity}
                    onChange={(e) => setHouseForm({ ...houseForm, capacity: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-mono text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">栏位数量 (个)</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={houseForm.penCount}
                    onChange={(e) => setHouseForm({ ...houseForm, penCount: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-mono text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">责任饲养员 / 管理员</label>
                  <input
                    type="text"
                    value={houseForm.manager}
                    onChange={(e) => setHouseForm({ ...houseForm, manager: e.target.value })}
                    placeholder="如 张班长"
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">运行 / 环控状态</label>
                  <select
                    value={houseForm.status}
                    onChange={(e) =>
                      setHouseForm({ ...houseForm, status: e.target.value as HouseInfo['status'] })
                    }
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  >
                    <option value="normal">正常 (Normal)</option>
                    <option value="warning">环境预警 (Warning)</option>
                    <option value="danger">告警处置中 (Danger)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">关联定位基站 ID</label>
                  <input
                    type="text"
                    list="house-base-station-options"
                    value={houseForm.hostId}
                    onChange={(e) => setHouseForm({ ...houseForm, hostId: e.target.value })}
                    placeholder="如 BS-H05"
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-mono text-slate-800"
                  />
                  <datalist id="house-base-station-options">
                    {baseStations
                      .filter((bs) => bs.zoneType === 'house')
                      .map((bs) => (
                        <option key={bs.id} value={bs.id}>
                          {bs.id} · {bs.name}
                        </option>
                      ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">环境采集箱编号</label>
                  <input
                    type="text"
                    value={houseForm.tempSensorId}
                    onChange={(e) => setHouseForm({ ...houseForm, tempSensorId: e.target.value })}
                    placeholder="如 ENV-BOX-05"
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-mono text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  关联 AI 摄像机点位 (多个请用英文逗号分隔)
                </label>
                <input
                  type="text"
                  value={houseForm.cameraIdsText}
                  onChange={(e) => setHouseForm({ ...houseForm, cameraIdsText: e.target.value })}
                  placeholder="如 CAM-01, CAM-02"
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-mono text-slate-800"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">鹿舍功能与管理备注</label>
                <textarea
                  rows={2}
                  value={houseForm.note}
                  onChange={(e) => setHouseForm({ ...houseForm, note: e.target.value })}
                  placeholder="记录该鹿舍的饲养定位、通风消毒规范或特殊设施说明..."
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                />
              </div>

              {editingHouse &&
                Number(houseForm.capacity) <
                  deers.filter((d) => d.houseId === editingHouse.id).length && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-xl text-[11px] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      提示：当前在栏鹿只为{' '}
                      {deers.filter((d) => d.houseId === editingHouse.id).length} 头，低于您设置的核定容量{' '}
                      {houseForm.capacity} 头，保存后该鹿舍将显示超容状态。
                    </span>
                  </div>
                )}

              {houseFormError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 rounded-xl text-[11px]">
                  {houseFormError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowHouseModal(false)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                >
                  {editingHouse ? '保存鹿舍修改' : '确认新增鹿舍'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 鹿舍归档与关联鹿只处置弹窗 */}
      {archivingHouse && (() => {
        const linkedDeers = deers.filter((d) => d.houseId === archivingHouse.id);
        const targetCandidates = activeHouses.filter((h) => h.id !== archivingHouse.id);
        const selectedTarget = targetCandidates.find((h) => h.id === archiveForm.targetHouseId);
        const targetLinkedCount = selectedTarget
          ? deers.filter((d) => d.houseId === selectedTarget.id).length
          : 0;
        const targetRemaining = selectedTarget ? selectedTarget.capacity - targetLinkedCount : 0;

        return (
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200"
            onClick={() => setArchivingHouse(null)}
          >
            <div
              className="bg-white border border-slate-200/80 rounded-2xl max-w-xl w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Archive className="w-4 h-4 text-amber-600" /> 归档鹿舍与关联鹿只处理方案
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    归档后该鹿舍将停止接收新入库和转入鹿只，并按选定方案妥善处置在栏鹿只。
                  </p>
                </div>
                <button
                  onClick={() => setArchivingHouse(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleArchiveSubmit} className="space-y-4 text-xs">
                {/* 拟归档鹿舍摘要 */}
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                        {archivingHouse.id}
                      </span>
                      <strong className="text-slate-900 text-sm">{archivingHouse.name}</strong>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      类型：{archivingHouse.type} · 核定容量：{archivingHouse.capacity} 头 · 负责人：
                      {archivingHouse.manager || '未指定'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-slate-500">当前关联在栏鹿只</div>
                    <div
                      className={`text-lg font-extrabold font-mono ${
                        linkedDeers.length > 0 ? 'text-amber-600' : 'text-emerald-700'
                      }`}
                    >
                      {linkedDeers.length} 头
                    </div>
                  </div>
                </div>

                {/* 关联鹿只处理方案 */}
                {linkedDeers.length > 0 ? (
                  <div className="space-y-2.5">
                    <div className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-amber-600" />
                      <span>检测到该鹿舍仍有 {linkedDeers.length} 头关联鹿只，请选择处理方案：</span>
                    </div>

                    {/* 方案 1：整群迁入其他在用鹿舍 */}
                    <label
                      className={`block rounded-xl border p-3 transition-colors cursor-pointer ${
                        archiveForm.deerAction === 'transfer_target'
                          ? 'border-emerald-500 bg-emerald-50/50'
                          : 'border-slate-200 hover:border-slate-300'
                      } ${targetCandidates.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="deerAction"
                          disabled={targetCandidates.length === 0}
                          checked={archiveForm.deerAction === 'transfer_target'}
                          onChange={() => {
                            setArchiveForm({ ...archiveForm, deerAction: 'transfer_target' });
                            setArchiveError('');
                          }}
                          className="mt-0.5 accent-emerald-600"
                        />
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900">
                              方案一：整群一键迁移至其他在用鹿舍
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                              推荐
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600">
                            自动将 {linkedDeers.length} 头鹿只档案划转至目标鹿舍，同步更新在栏计数并批量生成「转舍记录」。
                          </p>

                          {targetCandidates.length === 0 ? (
                            <div className="text-[11px] text-rose-600">
                              当前无其他在用鹿舍可供迁入，请选择下方其他方案。
                            </div>
                          ) : (
                            archiveForm.deerAction === 'transfer_target' && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                <div>
                                  <label className="block text-[11px] text-slate-600 mb-1">
                                    目标接收鹿舍 *
                                  </label>
                                  <select
                                    value={archiveForm.targetHouseId}
                                    onChange={(e) => {
                                      setArchiveForm({
                                        ...archiveForm,
                                        targetHouseId: e.target.value,
                                      });
                                      setArchiveError('');
                                    }}
                                    className="w-full bg-white border border-emerald-200 px-2.5 py-1.5 rounded-lg text-slate-800"
                                  >
                                    {targetCandidates.map((h) => {
                                      const hCount = deers.filter((d) => d.houseId === h.id).length;
                                      return (
                                        <option key={h.id} value={h.id}>
                                          {h.name} (余位 {h.capacity - hCount} / {h.capacity})
                                        </option>
                                      );
                                    })}
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-[11px] text-slate-600 mb-1">
                                    调群类型
                                  </label>
                                  <select
                                    value={archiveForm.transferType}
                                    onChange={(e) =>
                                      setArchiveForm({
                                        ...archiveForm,
                                        transferType: e.target.value as TransferRecord['transferType'],
                                      })
                                    }
                                    className="w-full bg-white border border-emerald-200 px-2.5 py-1.5 rounded-lg text-slate-800"
                                  >
                                    <option value="常规调群">常规调群</option>
                                    <option value="断奶分群">断奶分群</option>
                                    <option value="病患隔离">病患隔离</option>
                                    <option value="发情配种">发情配种</option>
                                  </select>
                                </div>
                                {selectedTarget && linkedDeers.length > targetRemaining && (
                                  <div className="sm:col-span-2 bg-amber-50 border border-amber-200 text-amber-800 px-2.5 py-1.5 rounded-lg text-[11px]">
                                    容量提示：【{selectedTarget.name}】当前剩余容量{' '}
                                    {Math.max(0, targetRemaining)} 头，迁入 {linkedDeers.length}{' '}
                                    头后将超出核定容量，请后续及时分栏。
                                  </div>
                                )}
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    </label>

                    {/* 方案 2：移出圈舍，转为待分群状态 */}
                    <label
                      className={`block rounded-xl border p-3 transition-colors cursor-pointer ${
                        archiveForm.deerAction === 'unassign'
                          ? 'border-emerald-500 bg-emerald-50/50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="deerAction"
                          checked={archiveForm.deerAction === 'unassign'}
                          onChange={() => {
                            setArchiveForm({ ...archiveForm, deerAction: 'unassign' });
                            setArchiveError('');
                          }}
                          className="mt-0.5 accent-emerald-600"
                        />
                        <div className="flex-1">
                          <div className="font-bold text-slate-900">
                            方案二：移出当前圈舍（转为「待分群/已出栏暂存」状态）
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            清空该舍在栏计数并将这 {linkedDeers.length} 头鹿只置为待分群状态，可在「鹿只建档」中逐一重新分配新鹿舍。
                          </p>
                        </div>
                      </div>
                    </label>

                    {/* 方案 3：保留原鹿舍关联（只读历史记录） */}
                    <label
                      className={`block rounded-xl border p-3 transition-colors cursor-pointer ${
                        archiveForm.deerAction === 'keep_readonly'
                          ? 'border-emerald-500 bg-emerald-50/50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="deerAction"
                          checked={archiveForm.deerAction === 'keep_readonly'}
                          onChange={() => {
                            setArchiveForm({ ...archiveForm, deerAction: 'keep_readonly' });
                            setArchiveError('');
                          }}
                          className="mt-0.5 accent-emerald-600"
                        />
                        <div className="flex-1">
                          <div className="font-bold text-slate-900">
                            方案三：保留原鹿舍关联（历史档案只读封存）
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            适用于季节性休舍或历史盘点封存；鹿只档案继续保留原鹿舍归属标识并标记为「已归档」，后续不可向该舍新增或转入鹿只。
                          </p>
                        </div>
                      </div>
                    </label>
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-200/80 text-emerald-800 px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>该鹿舍当前无关联在栏鹿只，可直接安全归档封存。</span>
                  </div>
                )}

                {/* 归档原因与经办人 */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-slate-600 font-semibold mb-1">归档原因 *</label>
                    <input
                      type="text"
                      required
                      value={archiveForm.reason}
                      onChange={(e) => {
                        setArchiveForm({ ...archiveForm, reason: e.target.value });
                        setArchiveError('');
                      }}
                      placeholder="如 圈舍消杀休整 / 设施改造 / 合并停用"
                      className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {['圈舍消杀休整', '设施升级改造', '季节性合并停用', '设备检修维护'].map(
                        (preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setArchiveForm({ ...archiveForm, reason: preset })}
                            className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 cursor-pointer transition-colors"
                          >
                            {preset}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">归档经办人</label>
                    <input
                      type="text"
                      value={archiveForm.operator}
                      onChange={(e) => setArchiveForm({ ...archiveForm, operator: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                    />
                  </div>
                </div>

                {archiveError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 rounded-xl text-[11px]">
                    {archiveError}
                  </div>
                )}

                <div className="pt-2 flex justify-end space-x-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setArchivingHouse(null)}
                    className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer flex items-center gap-1.5"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>
                      {linkedDeers.length > 0 ? '确认归档并执行鹿只处理' : '确认归档鹿舍'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* 查看鹿舍详情与关联鹿只弹窗 */}
      {viewingHouse && (() => {
        const houseDeers = deers.filter((d) => d.houseId === viewingHouse.id);
        return (
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200"
            onClick={() => setViewingHouse(null)}
          >
            <div
              className="bg-white border border-slate-200/80 rounded-2xl max-w-2xl w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95 max-h-[85vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-3 shrink-0">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-emerald-600" />
                    {viewingHouse.name} ({viewingHouse.id}) · 关联鹿只台账
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    类型：{viewingHouse.type} · 在栏 {houseDeers.length} / {viewingHouse.capacity} 头 · 定位基站 {viewingHouse.hostId}
                    {viewingHouse.archived ? ' · 【已归档】' : ''}
                  </p>
                </div>
                <button
                  onClick={() => setViewingHouse(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto border border-slate-100 rounded-xl">
                {houseDeers.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    该鹿舍当前暂无关联在栏鹿只。
                  </div>
                ) : (
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-[#f6faf7] text-[11px] text-slate-500 font-semibold border-b border-slate-100 sticky top-0">
                      <tr>
                        <th className="px-3 py-2">耳标编码</th>
                        <th className="px-3 py-2">鹿只名称</th>
                        <th className="px-3 py-2">品种/性别</th>
                        <th className="px-3 py-2">栏位</th>
                        <th className="px-3 py-2">体温</th>
                        <th className="px-3 py-2 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {houseDeers.map((d) => (
                        <tr key={d.id} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-mono text-emerald-700 font-bold">
                            {d.earTagId}
                          </td>
                          <td className="px-3 py-2 font-semibold text-slate-900">{d.name}</td>
                          <td className="px-3 py-2">
                            {d.breed} ({d.gender})
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-500">{d.penNo}</td>
                          <td className="px-3 py-2 font-mono">{d.temperature}℃</td>
                          <td className="px-3 py-2 text-right">
                            <button
                              onClick={() => {
                                setViewingHouse(null);
                                onSelectDeer(d);
                              }}
                              className="text-emerald-700 hover:underline font-medium cursor-pointer"
                            >
                              档案详情
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="pt-3 mt-3 border-t border-slate-100 flex justify-between items-center text-xs shrink-0">
                <span className="text-slate-500">共 {houseDeers.length} 条关联鹿只记录</span>
                <button
                  onClick={() => setViewingHouse(null)}
                  className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold cursor-pointer"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 恢复启用鹿舍确认弹窗 */}
      {restoringHouse && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200"
          onClick={() => setRestoringHouse(null)}
        >
          <div
            className="bg-white border border-slate-200/80 rounded-2xl max-w-md w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ArchiveRestore className="w-4 h-4 text-emerald-600" /> 确认恢复启用鹿舍
              </h3>
              <button
                onClick={() => setRestoringHouse(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-emerald-50/70 border border-emerald-200/80 p-3 rounded-xl space-y-1">
                <div>
                  <span className="text-slate-500">目标鹿舍：</span>
                  <strong className="text-slate-900">
                    {restoringHouse.name} ({restoringHouse.id})
                  </strong>
                </div>
                {restoringHouse.archiveReason && (
                  <div>
                    <span className="text-slate-500">原归档原因：</span>
                    <span className="text-slate-700">{restoringHouse.archiveReason}</span>
                  </div>
                )}
              </div>

              <p className="text-slate-600 leading-relaxed">
                恢复启用后，该鹿舍状态将变更为「在用中」，可重新用于鹿只入库建档、批量入库及转舍调群分配。
              </p>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setRestoringHouse(null)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleConfirmRestore}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                >
                  确认恢复启用
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
