import React, { useState, useMemo } from 'react';
import {
  DeviceInfo,
  HouseInfo,
  CameraPoint,
  QuadVideoConfig,
  QuadCorner,
  PassageTimeConfig,
  PassageReadRecord,
  BaseStationZone,
  SensorDataRecord,
} from '../../types/deer';
import { CAMERA_FEED_IMAGES } from '../../data/mockDeerData';
import { computePassageStats, timeToSeconds } from '../../utils/passageStats';
import {
  Search,
  Radio,
  RefreshCw,
  Grid2x2,
  Clock,
  ArrowRightLeft,
  Monitor,
  Check,
  PlusCircle,
  CopyCheck,
  Activity,
  Video,
  Plus,
  Pencil,
  Trash2,
  X,
  ScanLine,
  Download,
  Database,
  Layers,
} from 'lucide-react';

export type DeviceManagerTabKey = 'base_station' | 'passage_reader' | 'env' | 'video';

interface IotDeviceManagerProps {
  activeTab: DeviceManagerTabKey;
  onChangeTab: (tab: DeviceManagerTabKey) => void;
  devices: DeviceInfo[];
  houses: HouseInfo[];
  cameras: CameraPoint[];
  quadConfig: QuadVideoConfig;
  passageConfig: PassageTimeConfig;
  passageLogs: PassageReadRecord[];
  baseStations: BaseStationZone[];
  sensorData: {
    env: SensorDataRecord[];
    video: SensorDataRecord[];
    other: SensorDataRecord[];
  };
  onSaveBaseStation: (station: BaseStationZone, isNew: boolean) => void;
  onDeleteBaseStation: (stationId: string) => void;
  onSaveDevice: (device: DeviceInfo, isNew: boolean) => void;
  onDeleteDevice: (deviceId: string) => void;
  onSaveCamera: (camera: CameraPoint, isNew: boolean) => void;
  onDeleteCamera: (cameraId: string) => void;
  onUpdateQuadConfig: (next: QuadVideoConfig) => void;
  onUpdatePassageConfig: (next: PassageTimeConfig) => void;
  onSimulatePassageRead: (period: 'morning' | 'evening', duplicate?: boolean) => void;
  onGoToCockpit: () => void;
}

const ENV_METRIC_OPTIONS = ['温度', '湿度', '氨气(NH3)', '硫化氢(H2S)', '二氧化碳(CO2)', 'PM2.5'];

const CAMERA_SCENE_OPTIONS = [
  { label: '1号种公鹿舍实景', value: CAMERA_FEED_IMAGES.house1 },
  { label: '2号繁育母鹿舍实景', value: CAMERA_FEED_IMAGES.house2 },
  { label: '主走道通道识别门禁实景', value: CAMERA_FEED_IMAGES.passage },
  { label: '后山生态放牧区实景', value: CAMERA_FEED_IMAGES.mountain },
];

export const IotDeviceManager: React.FC<IotDeviceManagerProps> = ({
  activeTab,
  onChangeTab,
  devices,
  houses,
  cameras,
  quadConfig,
  passageConfig,
  passageLogs,
  baseStations,
  sensorData,
  onSaveBaseStation,
  onDeleteBaseStation,
  onSaveDevice,
  onDeleteDevice,
  onSaveCamera,
  onDeleteCamera,
  onUpdateQuadConfig,
  onUpdatePassageConfig,
  onSimulatePassageRead,
  onGoToCockpit,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [draftPassage, setDraftPassage] = useState<PassageTimeConfig>(passageConfig);
  const [subViewByTab, setSubViewByTab] = useState<Record<DeviceManagerTabKey, 'devices' | 'data'>>({
    base_station: 'devices',
    passage_reader: 'devices',
    env: 'devices',
    video: 'devices',
  });
  const [passagePeriodFilter, setPassagePeriodFilter] = useState<'all' | 'morning' | 'evening'>('all');
  const [selectedCameraId, setSelectedCameraId] = useState<string>(cameras[0]?.id || '');

  // 4类设备各自独立的弹窗表单状态
  const [activeModal, setActiveModal] = useState<DeviceManagerTabKey | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // 1. 定位基站独立表单状态
  const [bsForm, setBsForm] = useState<BaseStationZone>({
    id: '',
    code: '',
    name: '',
    shortLabel: '',
    zoneType: 'house',
    houseId: houses[0]?.id || 'H-01',
    x: 45,
    y: 40,
    perceivedCount: 0,
    capacity: 60,
    statusColor: 'emerald',
    lastSyncHour: '10:00',
    sampleTagIds: [],
    model: 'E500-HOST-4G',
    coverageRadiusM: 120,
    powerSupply: '市电220V',
    commMode: '4G CAT.1',
    syncIntervalMin: 60,
    status: 'online',
  });

  // 2. 通道读卡器独立表单状态
  const [readerForm, setReaderForm] = useState({
    id: '',
    code: '',
    name: '',
    houseName: '鹿舍-后山主走道通道口',
    model: 'UHF-Reader-33dBm',
    antennaCount: '4路SMA外接天线',
    rfPower: '33dBm',
    distance: '>20m',
    dedupWindowSec: 60,
    ip: '192.168.10.88',
    firmwareVersion: 'v5.2.0',
    status: 'online' as 'online' | 'offline' | 'alert',
  });

  // 3. 环境监控设备独立表单状态
  const [envForm, setEnvForm] = useState({
    id: '',
    code: '',
    name: '',
    houseName: houses[0]?.name || '1号特级种公鹿舍',
    slotNo: 'A1-机位-01',
    type: '多参数气体温湿度箱',
    model: 'ENV-ST-8PRO',
    metrics: ['温度', '湿度', '氨气(NH3)', '硫化氢(H2S)', '二氧化碳(CO2)'] as string[],
    sampleIntervalSec: 60,
    nh3ThresholdPpm: 15,
    ip: '192.168.10.25',
    firmwareVersion: 'v2.4.1',
    status: 'online' as 'online' | 'offline' | 'alert',
  });

  // 4. 视频摄像头独立表单状态
  const [camForm, setCamForm] = useState<CameraPoint>({
    id: '',
    code: '',
    name: '',
    zone: houses[0]?.name || '1号特级种公鹿舍',
    locationDesc: '',
    x: 48,
    y: 38,
    status: 'online',
    streamUrl: 'rtsp://192.168.20.113/live/cam_13.h265',
    snapshotImage: CAMERA_FEED_IMAGES.house1,
    fps: 30,
    resolution: '2560×1440',
    aiTag: '鹿群采食/行为AI识别',
    ip: '192.168.20.113',
    cameraType: '高清球机(PTZ)',
    ptzSupported: true,
  });

  const showSavedNotice = (msg: string) => {
    setSavedBanner(msg);
    setTimeout(() => setSavedBanner(null), 2800);
  };

  // 按四类硬件分别归类数据
  const passageReaderDevices = useMemo(
    () =>
      devices.filter(
        (d) =>
          d.category === '其他设备' &&
          (d.id.startsWith('CHANNEL') || d.type.includes('通道') || d.name.includes('通道'))
      ),
    [devices]
  );

  const envDevices = useMemo(
    () => devices.filter((d) => d.category === '环境设备'),
    [devices]
  );

  const tabs: Array<{
    key: DeviceManagerTabKey;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
    createLabel: string;
  }> = [
    {
      key: 'base_station',
      label: '定位基站',
      count: baseStations.length,
      icon: Radio,
      createLabel: '新增定位基站',
    },
    {
      key: 'passage_reader',
      label: '通道读卡器',
      count: passageReaderDevices.length,
      icon: ScanLine,
      createLabel: '新增通道读卡器',
    },
    {
      key: 'env',
      label: '环境监控设备',
      count: envDevices.length,
      icon: Activity,
      createLabel: '新增环境监控设备',
    },
    {
      key: 'video',
      label: '视频摄像头',
      count: cameras.length,
      icon: Video,
      createLabel: '新增视频摄像头',
    },
  ];

  const activeTabMeta = tabs.find((t) => t.key === activeTab) || tabs[0];

  const q = searchTerm.trim().toLowerCase();

  const filteredBaseStations = useMemo(
    () =>
      baseStations.filter(
        (bs) =>
          !q ||
          bs.code.toLowerCase().includes(q) ||
          bs.name.toLowerCase().includes(q) ||
          bs.shortLabel.toLowerCase().includes(q)
      ),
    [baseStations, q]
  );

  const filteredReaders = useMemo(
    () =>
      passageReaderDevices.filter(
        (d) =>
          !q ||
          d.code.toLowerCase().includes(q) ||
          d.name.toLowerCase().includes(q) ||
          d.houseName.toLowerCase().includes(q)
      ),
    [passageReaderDevices, q]
  );

  const filteredEnvDevices = useMemo(
    () =>
      envDevices.filter(
        (d) =>
          !q ||
          d.code.toLowerCase().includes(q) ||
          d.name.toLowerCase().includes(q) ||
          d.houseName.toLowerCase().includes(q) ||
          (d.slotNo || '').toLowerCase().includes(q)
      ),
    [envDevices, q]
  );

  const filteredCameras = useMemo(
    () =>
      cameras.filter(
        (c) =>
          !q ||
          c.id.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.zone.toLowerCase().includes(q)
      ),
    [cameras, q]
  );

  const currentFilteredCount =
    activeTab === 'base_station'
      ? filteredBaseStations.length
      : activeTab === 'passage_reader'
      ? filteredReaders.length
      : activeTab === 'env'
      ? filteredEnvDevices.length
      : filteredCameras.length;

  const passageStats = useMemo(
    () => computePassageStats(passageLogs, passageConfig),
    [passageLogs, passageConfig]
  );

  const currentSubView = activeTab === 'base_station' ? 'devices' : subViewByTab[activeTab];
  const setCurrentSubView = (view: 'devices' | 'data') => {
    setSubViewByTab((prev) => ({ ...prev, [activeTab]: view }));
    setSearchTerm('');
  };

  // 环境监测时序数据检索
  const filteredEnvSensorData = useMemo(() => {
    const list = sensorData.env || [];
    if (!q) return list;
    return list.filter(
      (item) =>
        item.houseName.toLowerCase().includes(q) ||
        item.deviceCode.toLowerCase().includes(q) ||
        item.deviceName.toLowerCase().includes(q) ||
        item.baseName.toLowerCase().includes(q)
    );
  }, [sensorData.env, q]);

  // 通道读卡流水打标（归属上午/傍晚/非统计时段 + 是否为去重重复记录）
  const annotatedPassageLogs = useMemo(() => {
    const amStart = timeToSeconds(passageConfig.morningStart);
    const amEnd = timeToSeconds(passageConfig.morningEnd) + 59;
    const pmStart = timeToSeconds(passageConfig.eveningStart);
    const pmEnd = timeToSeconds(passageConfig.eveningEnd) + 59;

    const seenMorning = new Set<string>();
    const seenEvening = new Set<string>();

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

    return result.reverse().filter((r) => {
      const matchPeriod = passagePeriodFilter === 'all' ? true : r.period === passagePeriodFilter;
      const matchSearch =
        !q ||
        r.earTagId.toLowerCase().includes(q) ||
        r.deerName.toLowerCase().includes(q);
      return matchPeriod && matchSearch;
    });
  }, [passageLogs, passageConfig, passagePeriodFilter, q]);

  const selectedCamera = useMemo(
    () => cameras.find((c) => c.id === selectedCameraId) || cameras[0],
    [cameras, selectedCameraId]
  );

  const exportCsvFile = (filename: string, header: string, rows: string[]) => {
    const blob = new Blob([`\uFEFF${header}\n${rows.join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  // ==================== 四宫格与通道时段操作 ====================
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
      `通道统计时段已保存生效：上午 ${draftPassage.morningStart}-${draftPassage.morningEnd} / 傍晚 ${draftPassage.eveningStart}-${draftPassage.eveningEnd}`
    );
  };

  // ==================== 打开各自独立的新增/编辑表单 ====================
  const openCreateModal = () => {
    setIsEditing(false);
    if (activeTab === 'base_station') {
      const nextNum = String(baseStations.length + 1).padStart(2, '0');
      setBsForm({
        id: `BS-M${nextNum}`,
        code: `HOST-4G-BT52-${nextNum}`,
        name: `后山补盲定位基站#${nextNum}`,
        shortLabel: `后山点位${nextNum}`,
        zoneType: 'mountain',
        houseId: undefined,
        x: 32,
        y: 22,
        perceivedCount: 2,
        capacity: undefined,
        statusColor: 'emerald',
        lastSyncHour: '10:00',
        sampleTagIds: [],
        model: 'E500-HOST-4G',
        coverageRadiusM: 120,
        powerSupply: '太阳能+锂电',
        commMode: '4G CAT.1',
        syncIntervalMin: 60,
        status: 'online',
      });
    } else if (activeTab === 'passage_reader') {
      const nextNum = String(passageReaderDevices.length + 1).padStart(2, '0');
      setReaderForm({
        id: `CHANNEL-${Date.now()}`,
        code: `RFID-PASS-${nextNum}CH`,
        name: `备用放牧通道识别读卡器#${nextNum}`,
        houseName: '西侧后山放牧备用通道口',
        model: 'UHF-Reader-33dBm',
        antennaCount: '4路SMA外接天线',
        rfPower: '33dBm',
        distance: '>20m',
        dedupWindowSec: 60,
        ip: `192.168.10.${88 + passageReaderDevices.length}`,
        firmwareVersion: 'v5.2.0',
        status: 'online',
      });
    } else if (activeTab === 'env') {
      const nextNum = String(envDevices.length + 1).padStart(2, '0');
      setEnvForm({
        id: `ENV-${Date.now()}`,
        code: `ENV-BOX-${nextNum}`,
        name: `${nextNum}号环境中央综合采集箱`,
        houseName: houses[0]?.name || '1号特级种公鹿舍',
        slotNo: `E1-机位-${nextNum}`,
        type: '多参数气体温湿度箱',
        model: 'ENV-ST-8PRO',
        metrics: ['温度', '湿度', '氨气(NH3)', '硫化氢(H2S)', '二氧化碳(CO2)'],
        sampleIntervalSec: 60,
        nh3ThresholdPpm: 15,
        ip: `192.168.10.${21 + envDevices.length}`,
        firmwareVersion: 'v2.4.1',
        status: 'online',
      });
    } else {
      const nextNum = String(cameras.length + 1).padStart(2, '0');
      const nextIp = `192.168.20.${101 + cameras.length}`;
      setCamForm({
        id: `CAM-${nextNum}`,
        code: `IPC-AI-4K-0${nextNum}`,
        name: `新增监控点位球机#${nextNum}`,
        zone: houses[0]?.name || '1号特级种公鹿舍',
        locationDesc: '东侧屋梁高位 3.8m',
        x: 48,
        y: 36,
        status: 'online',
        streamUrl: `rtsp://${nextIp}/live/cam_${nextNum}.h265`,
        snapshotImage: CAMERA_FEED_IMAGES.house1,
        fps: 30,
        resolution: '2560×1440',
        aiTag: '鹿群采食/活动行为AI识别',
        ip: nextIp,
        cameraType: '高清球机(PTZ)',
        ptzSupported: true,
      });
    }
    setActiveModal(activeTab);
  };

  const openEditBaseStation = (bs: BaseStationZone) => {
    setIsEditing(true);
    setBsForm({
      ...bs,
      model: bs.model || 'E500-HOST-4G',
      coverageRadiusM: bs.coverageRadiusM ?? 120,
      powerSupply: bs.powerSupply || (bs.zoneType === 'mountain' ? '太阳能+锂电' : '市电220V'),
      commMode: bs.commMode || '4G CAT.1',
      syncIntervalMin: bs.syncIntervalMin ?? 60,
      status: bs.status || 'online',
    });
    setActiveModal('base_station');
  };

  const openEditReader = (dev: DeviceInfo) => {
    setIsEditing(true);
    setReaderForm({
      id: dev.id,
      code: dev.code,
      name: dev.name,
      houseName: dev.houseName,
      model: dev.model || 'UHF-Reader-33dBm',
      antennaCount: (dev.extraData?.antennaCount as string) || dev.type || '4路SMA外接天线',
      rfPower: (dev.extraData?.rfPower as string) || '33dBm',
      distance: (dev.extraData?.distance as string) || '>20m',
      dedupWindowSec: Number(dev.extraData?.dedupWindowSec) || 60,
      ip: dev.ip || '192.168.10.88',
      firmwareVersion: dev.firmwareVersion || 'v5.2.0',
      status: dev.status,
    });
    setActiveModal('passage_reader');
  };

  const openEditEnv = (dev: DeviceInfo) => {
    setIsEditing(true);
    setEnvForm({
      id: dev.id,
      code: dev.code,
      name: dev.name,
      houseName: dev.houseName,
      slotNo: dev.slotNo || 'A1-机位-01',
      type: dev.type || '多参数气体温湿度箱',
      model: dev.model || 'ENV-ST-8PRO',
      metrics: (dev.extraData?.metrics as string[]) || ['温度', '湿度', '氨气(NH3)', '硫化氢(H2S)', '二氧化碳(CO2)'],
      sampleIntervalSec: Number(dev.extraData?.sampleIntervalSec) || 60,
      nh3ThresholdPpm: Number(dev.extraData?.nh3ThresholdPpm) || 15,
      ip: dev.ip || '192.168.10.21',
      firmwareVersion: dev.firmwareVersion || 'v2.4.1',
      status: dev.status,
    });
    setActiveModal('env');
  };

  const openEditCamera = (cam: CameraPoint) => {
    setIsEditing(true);
    setCamForm({
      ...cam,
      cameraType: cam.cameraType || (cam.name.includes('枪机') ? '固定枪机' : '高清球机(PTZ)'),
      ptzSupported: cam.ptzSupported ?? !cam.name.includes('枪机'),
    });
    setActiveModal('video');
  };

  // ==================== 4类设备独立提交处理 ====================
  const handleSubmitBaseStation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bsForm.code.trim() || !bsForm.name.trim()) return;
    onSaveBaseStation(
      {
        ...bsForm,
        code: bsForm.code.trim(),
        name: bsForm.name.trim(),
        shortLabel: bsForm.shortLabel.trim() || bsForm.name.trim().slice(0, 6),
      },
      !isEditing
    );
    setActiveModal(null);
    showSavedNotice(
      isEditing
        ? `已更新定位基站「${bsForm.code}」配置并同步大屏`
        : `已新增定位基站「${bsForm.code}」并部署至大屏地图`
    );
  };

  const handleSubmitReader = (e: React.FormEvent) => {
    e.preventDefault();
    if (!readerForm.code.trim() || !readerForm.name.trim()) return;
    const payload: DeviceInfo = {
      id: readerForm.id,
      code: readerForm.code.trim(),
      name: readerForm.name.trim(),
      category: '其他设备',
      baseName: '南平庭春鹿业',
      houseName: readerForm.houseName.trim(),
      type: `${readerForm.antennaCount}通道识读器`,
      model: readerForm.model,
      status: readerForm.status,
      signalStrength: -38,
      ip: readerForm.ip.trim(),
      firmwareVersion: readerForm.firmwareVersion,
      lastActive: '实时去重统计中',
      extraData: {
        antennaCount: readerForm.antennaCount,
        rfPower: readerForm.rfPower,
        distance: readerForm.distance,
        dedupWindowSec: Number(readerForm.dedupWindowSec),
      },
    };
    onSaveDevice(payload, !isEditing);
    setActiveModal(null);
    showSavedNotice(
      isEditing
        ? `已更新通道读卡器「${payload.code}」参数`
        : `已新增通道读卡器「${payload.code}」`
    );
  };

  const handleSubmitEnv = (e: React.FormEvent) => {
    e.preventDefault();
    if (!envForm.code.trim() || !envForm.name.trim()) return;
    const payload: DeviceInfo = {
      id: envForm.id,
      code: envForm.code.trim(),
      name: envForm.name.trim(),
      category: '环境设备',
      baseName: '南平庭春鹿业',
      houseName: envForm.houseName,
      slotNo: envForm.slotNo.trim(),
      type: envForm.type,
      model: envForm.model,
      status: envForm.status,
      battery: 100,
      signalStrength: -50,
      ip: envForm.ip.trim(),
      firmwareVersion: envForm.firmwareVersion,
      lastActive: '刚刚',
      extraData: {
        metrics: envForm.metrics,
        sampleIntervalSec: Number(envForm.sampleIntervalSec),
        nh3ThresholdPpm: Number(envForm.nh3ThresholdPpm),
      },
    };
    onSaveDevice(payload, !isEditing);
    setActiveModal(null);
    showSavedNotice(
      isEditing
        ? `已更新环境监控设备「${payload.code}」参数`
        : `已新增环境监控设备「${payload.code}」`
    );
  };

  const handleSubmitCamera = (e: React.FormEvent) => {
    e.preventDefault();
    if (!camForm.id.trim() || !camForm.name.trim()) return;
    onSaveCamera(
      {
        ...camForm,
        id: camForm.id.trim(),
        code: camForm.code.trim() || camForm.id.trim(),
        name: camForm.name.trim(),
      },
      !isEditing
    );
    setActiveModal(null);
    showSavedNotice(
      isEditing
        ? `已更新视频摄像头「${camForm.id}」配置并同步大屏`
        : `已新增视频摄像头「${camForm.id}」并挂载至大屏点位`
    );
  };

  const toggleEnvMetric = (metric: string) => {
    setEnvForm((prev) => {
      const exists = prev.metrics.includes(metric);
      if (exists && prev.metrics.length === 1) return prev;
      return {
        ...prev,
        metrics: exists ? prev.metrics.filter((m) => m !== metric) : [...prev.metrics, metric],
      };
    });
  };

  const getStationColorText = (color: BaseStationZone['statusColor']) => {
    switch (color) {
      case 'emerald':
        return { label: '生态绿 (正常)', cls: 'text-emerald-700' };
      case 'cyan':
        return { label: '湖水青 (平稳)', cls: 'text-cyan-700' };
      case 'amber':
        return { label: '琥珀黄 (高密/关注)', cls: 'text-amber-700' };
      case 'rose':
        return { label: '警戒红 (隔离/重点)', cls: 'text-rose-600' };
    }
  };

  return (
    <div className="space-y-4">
      {/* ===================== 顶部四类设备分类标签切换栏 ===================== */}
      <div className="bg-white rounded-xl border border-[#d6e4db] shadow-xs overflow-hidden">
        <div className="px-5 pt-4 pb-3.5 border-b border-[#e8f1eb] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">物联设备与监测数据融合管理</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              按硬件类型统一管理定位基站、通道读卡器（含通道去重数据）、环境监控设备（含环境监测数据）与视频摄像头（含视频监控流）。
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() =>
                showSavedNotice(
                  `已完成当前分类（${activeTabMeta.label} · ${activeTabMeta.count} 台）心跳状态巡检`
                )
              }
              className="px-3 py-1.5 bg-[#f6faf7] hover:bg-[#ebf3ee] text-slate-700 rounded-lg flex items-center gap-1.5 border border-[#d6e4db] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 text-emerald-700" />
              <span>心跳自检</span>
            </button>
            <button
              onClick={onGoToCockpit}
              className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>前往大屏查看</span>
            </button>
          </div>
        </div>

        {/* 4个设备分类标签页（严格仅保留：定位基站 / 通道读卡器 / 环境监控设备 / 视频摄像头） */}
        <div className="px-5 py-2.5 bg-[#f6faf7] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => {
                    onChangeTab(tab.key);
                    setSearchTerm('');
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-[#dce8e0] hover:text-slate-900 hover:border-emerald-400'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-100' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isActive ? 'text-emerald-200' : 'text-slate-400'
                    }`}
                  >
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* 二级视图切换：设备台账与配置 vs 实时监测数据 */}
          {activeTab !== 'base_station' && (
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white border border-[#d6e4db] shrink-0">
              <button
                onClick={() => setCurrentSubView('devices')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  currentSubView === 'devices'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>
                  {activeTab === 'passage_reader'
                    ? '设备与时段配置'
                    : activeTab === 'video'
                    ? '设备与四宫格配置'
                    : '设备台账管理'}
                </span>
              </button>
              <button
                onClick={() => setCurrentSubView('data')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  currentSubView === 'data'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>
                  {activeTab === 'passage_reader'
                    ? '通道去重数据'
                    : activeTab === 'env'
                    ? '环境监测数据'
                    : '视频监控数据'}
                </span>
                <span className="font-mono text-[11px] text-emerald-700 tabular-nums">
                  (
                  {activeTab === 'passage_reader'
                    ? passageLogs.length
                    : activeTab === 'env'
                    ? sensorData.env.length
                    : cameras.length}
                  )
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 操作反馈横幅 */}
      {savedBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            {savedBanner}
          </span>
          <button
            onClick={onGoToCockpit}
            className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Monitor className="w-3.5 h-3.5" />
            前往大屏核验
          </button>
        </div>
      )}

      {/* ===================== 通道读卡器专项配置：外出 / 回栏时间段与去重 ===================== */}
      {activeTab === 'passage_reader' && currentSubView === 'devices' && (
        <div className="bg-white rounded-xl border border-[#d6e4db] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-emerald-700" />
                通道识别器 · 外出 / 回栏统计时间段与去重配置
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                配置走道 RFID 通道识别读卡器的上午外出时段与傍晚回栏时段，系统自动按耳标 ID 去重并实时更新大屏统计。
              </p>
            </div>
            <button
              onClick={onGoToCockpit}
              className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>前往大屏核验统计</span>
            </button>
          </div>

          <form onSubmit={handleSavePassageConfig} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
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
                  原始读卡 <strong className="font-mono text-slate-900 tabular-nums">{passageStats.morningRawCount}</strong> 次
                </span>
                <span className="text-cyan-800 font-semibold">
                  去重外出 <strong className="font-mono text-base tabular-nums">{passageStats.morningUniqueCount}</strong> 头
                </span>
              </div>
            </div>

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
                  原始读卡 <strong className="font-mono text-slate-900 tabular-nums">{passageStats.eveningRawCount}</strong> 次
                </span>
                <span className="text-emerald-800 font-semibold">
                  去重回栏 <strong className="font-mono text-base tabular-nums">{passageStats.eveningUniqueCount}</strong> 头
                </span>
              </div>
            </div>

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
                className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors"
              >
                保存时间段配置并同步大屏
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================== 视频摄像头专项配置：大屏四宫格视频墙 ===================== */}
      {activeTab === 'video' && currentSubView === 'devices' && (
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
              className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>立即前往驾驶舱预览四宫格</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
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

            <div className="lg:col-span-5 bg-slate-900 rounded-xl p-2.5 border border-slate-700">
              <div className="flex items-center justify-between text-[11px] text-slate-300 mb-2 px-1">
                <span className="font-semibold">四宫格实时布局预览</span>
                <span className="font-mono text-emerald-400">
                  停靠：
                  {quadConfig.corner === 'top-left'
                    ? '左上角'
                    : quadConfig.corner === 'top-right'
                    ? '右上角'
                    : quadConfig.corner === 'bottom-left'
                    ? '左下角'
                    : '右下角'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {quadConfig.cameraIds.map((camId, idx) => {
                  const cam = cameras.find((c) => c.id === camId) || cameras[0];
                  if (!cam) return null;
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

      {/* ===================== 合并视图 A：通道去重数据（归属通道读卡器） ===================== */}
      {activeTab === 'passage_reader' && currentSubView === 'data' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="bg-white rounded-xl border border-[#d6e4db] p-4 shadow-xs">
              <div className="text-xs text-slate-500">上午外出（去重后）</div>
              <div className="text-2xl font-bold font-mono text-cyan-700 tabular-nums mt-1">
                {passageStats.morningUniqueCount} 头
              </div>
              <div className="text-[11px] text-slate-400 mt-1 font-mono">
                时段 {passageConfig.morningStart}-{passageConfig.morningEnd} · 原始 {passageStats.morningRawCount}次
              </div>
            </div>
            <div className="bg-white rounded-xl border border-[#d6e4db] p-4 shadow-xs">
              <div className="text-xs text-slate-500">傍晚回栏（去重后）</div>
              <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums mt-1">
                {passageStats.eveningUniqueCount} 头
              </div>
              <div className="text-[11px] text-slate-400 mt-1 font-mono">
                时段 {passageConfig.eveningStart}-{passageConfig.eveningEnd} · 原始 {passageStats.eveningRawCount}次
              </div>
            </div>
            <div className="bg-white rounded-xl border border-[#d6e4db] p-4 shadow-xs">
              <div className="text-xs text-slate-500">鹿舍定位基站整点感知</div>
              <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                {baseStations
                  .filter((b) => b.zoneType === 'house')
                  .reduce((s, b) => s + b.perceivedCount, 0)}{' '}
                头
              </div>
              <div className="text-[11px] text-slate-400 mt-1">4栋鹿舍独立基站每小时上报</div>
            </div>
            <div className="bg-white rounded-xl border border-[#d6e4db] p-4 shadow-xs">
              <div className="text-xs text-slate-500">后山外围基站整点感知</div>
              <div className="text-2xl font-bold font-mono text-amber-700 tabular-nums mt-1">
                {baseStations
                  .filter((b) => b.zoneType === 'mountain')
                  .reduce((s, b) => s + b.perceivedCount, 0)}{' '}
                头
              </div>
              <div className="text-[11px] text-slate-400 mt-1">后山环山基站每小时上报</div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#d6e4db] overflow-hidden shadow-xs">
            <div className="p-3.5 border-b border-[#e8f1eb] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="搜索耳标编号 / 关联鹿只..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 pl-9 pr-3 py-1.5 rounded-lg w-64 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors"
                  />
                </div>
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
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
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

              <div className="flex items-center gap-2 text-xs">
                <button
                  onClick={() => {
                    onSimulatePassageRead('evening', false);
                    showSavedNotice('模拟新鹿只于傍晚时段回栏过门：去重回栏数 +1');
                  }}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 font-medium cursor-pointer whitespace-nowrap"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>模拟傍晚过门读卡</span>
                </button>
                <button
                  onClick={() =>
                    exportCsvFile(
                      'tingchun_passage_dedup.csv',
                      '读卡日期,读卡时间,耳标编号,关联鹿只,归属时段,去重判定,天线端口,信号(dBm)',
                      annotatedPassageLogs.map(
                        (r) =>
                          `${r.date},${r.readTime},${r.earTagId},${r.deerName},${
                            r.period === 'morning'
                              ? '上午外出时段'
                              : r.period === 'evening'
                              ? '傍晚回栏时段'
                              : '非统计时段'
                          },${
                            r.period === 'outside'
                              ? '不计入'
                              : r.isDuplicate
                              ? '重复已去重'
                              : '首次有效计入'
                          },ANT-${r.antennaPort},${r.rssi}`
                      )
                    )
                  }
                  className="px-3 py-1.5 bg-[#f6faf7] hover:bg-[#ebf3ee] text-slate-700 rounded-lg flex items-center gap-1.5 border border-[#d6e4db] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-700" />
                  <span>导出通道去重CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[460px]">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-4 py-3">读卡时间</th>
                    <th className="px-4 py-3">耳标编号</th>
                    <th className="px-4 py-3">关联鹿只</th>
                    <th className="px-4 py-3">归属时段</th>
                    <th className="px-4 py-3">去重判定结果</th>
                    <th className="px-4 py-3">天线端口 / 信号</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {annotatedPassageLogs.slice(0, 80).map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-slate-700">
                        {row.date} {row.readTime}
                      </td>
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

      {/* ===================== 合并视图 B：环境监测数据（归属环境监控设备） ===================== */}
      {activeTab === 'env' && currentSubView === 'data' && (
        <div className="bg-white rounded-xl border border-[#d6e4db] overflow-hidden shadow-xs">
          <div className="p-3.5 border-b border-[#e8f1eb] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="搜索圈舍名称 / 环境传感器编号..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 pl-9 pr-3 py-1.5 rounded-lg w-72 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors"
                />
              </div>
              <span className="text-xs text-slate-500">
                实时采集记录:{' '}
                <strong className="text-emerald-700 font-mono font-bold tabular-nums">
                  {filteredEnvSensorData.length}
                </strong>{' '}
                条
              </span>
            </div>

            <button
              onClick={() =>
                exportCsvFile(
                  'tingchun_env_telemetry.csv',
                  '序号,基地名称,圈舍名称,设备编号,温度(℃),湿度(%),氨气(ppm),硫化氢(ppm),二氧化碳(ppm),采集时间',
                  filteredEnvSensorData.map(
                    (r) =>
                      `${r.seq},${r.baseName},${r.houseName},${r.deviceCode},${r.temp ?? ''},${r.humidity ?? ''},${r.nh3 ?? ''},${r.h2s ?? ''},${r.co2 ?? ''},${r.timestamp}`
                  )
                )
              }
              className="px-3 py-1.5 bg-[#f6faf7] hover:bg-[#ebf3ee] text-slate-700 rounded-lg text-xs flex items-center gap-1.5 border border-[#d6e4db] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-emerald-700" />
              <span>导出环境监测CSV</span>
            </button>
          </div>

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
                {filteredEnvSensorData.map((row) => (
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

      {/* ===================== 合并视图 C：视频监控数据（归属视频摄像头） ===================== */}
      {activeTab === 'video' && currentSubView === 'data' && (
        <div className="space-y-4">
          <div className="bg-white p-3.5 rounded-xl border border-[#d6e4db] flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="搜索点位ID / 摄像机名称 / 安装区域..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 pl-9 pr-3 py-1.5 rounded-lg w-72 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors"
                />
              </div>
              <span className="text-xs text-slate-500">
                在线监控流:{' '}
                <strong className="text-emerald-700 font-mono font-bold tabular-nums">
                  {filteredCameras.length}
                </strong>{' '}
                路
              </span>
            </div>

            <button
              onClick={() =>
                exportCsvFile(
                  'tingchun_video_streams.csv',
                  '点位ID,设备编号,安装区域,摄像机名称,AI识别任务,IP地址,分辨率,帧率,流媒体地址',
                  filteredCameras.map(
                    (c) =>
                      `${c.id},${c.code},${c.zone},${c.name},${c.aiTag},${c.ip},${c.resolution},${c.fps}fps,${c.streamUrl}`
                  )
                )
              }
              className="px-3 py-1.5 bg-[#f6faf7] hover:bg-[#ebf3ee] text-slate-700 rounded-lg text-xs flex items-center gap-1.5 border border-[#d6e4db] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-emerald-700" />
              <span>导出视频流清单CSV</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 bg-white rounded-xl border border-[#d6e4db] overflow-hidden shadow-xs">
              <div className="p-3 border-b border-slate-100 flex justify-between items-center text-xs">
                <span className="font-bold text-slate-800">
                  全场网络摄像机视频流清单 ({filteredCameras.length}路)
                </span>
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
                    {filteredCameras.map((cam) => (
                      <tr
                        key={cam.id}
                        onClick={() => setSelectedCameraId(cam.id)}
                        className={`cursor-pointer transition-colors ${
                          selectedCamera?.id === cam.id ? 'bg-emerald-50/90 font-medium' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-3 py-2.5 text-indigo-700 font-bold">{cam.id}</td>
                        <td className="px-3 py-2.5 font-sans text-slate-900">{cam.zone}</td>
                        <td className="px-3 py-2.5 font-sans">{cam.name}</td>
                        <td className="px-3 py-2.5 font-sans text-[11px] text-slate-500">{cam.aiTag}</td>
                        <td className="px-3 py-2.5 text-blue-600 truncate max-w-[160px]" title={cam.streamUrl}>
                          {cam.streamUrl}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {selectedCamera && (
              <div className="lg:col-span-5 bg-white rounded-xl border border-[#d6e4db] p-3.5 shadow-xs flex flex-col justify-between">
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
                      <span>
                        {selectedCamera.id} · {selectedCamera.zone}
                      </span>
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
            )}
          </div>
        </div>
      )}

      {/* ===================== 检索工具栏 + 当前分类设备台账 ===================== */}
      {currentSubView === 'devices' && (
      <div className="bg-white rounded-xl border border-[#d6e4db] overflow-hidden shadow-xs">
        <div className="p-3.5 border-b border-[#e8f1eb] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={`搜索${activeTabMeta.label}编号 / 名称 / 部署区域...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 pl-9 pr-3 py-1.5 rounded-lg w-72 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors"
              />
            </div>
            <span className="text-xs text-slate-500">
              当前分类共{' '}
              <strong className="text-emerald-700 font-mono font-bold tabular-nums">
                {currentFilteredCount}
              </strong>{' '}
              台
            </span>
          </div>

          <button
            onClick={openCreateModal}
            className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{activeTabMeta.createLabel}</span>
          </button>
        </div>

        {/* 1. 定位基站台账 */}
        {activeTab === 'base_station' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">基站编号</th>
                  <th className="px-4 py-3">基站名称与简称</th>
                  <th className="px-4 py-3">部署区域类型</th>
                  <th className="px-4 py-3">感知半径 / 供电通信</th>
                  <th className="px-4 py-3">地图坐标 (X, Y)</th>
                  <th className="px-4 py-3 text-right">整点感知头数</th>
                  <th className="px-4 py-3">大屏色标状态</th>
                  <th className="px-4 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {filteredBaseStations.map((bs) => {
                  const colorInfo = getStationColorText(bs.statusColor);
                  return (
                    <tr key={bs.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-blue-700 whitespace-nowrap">{bs.code}</td>
                      <td className="px-4 py-3 font-sans">
                        <div className="text-slate-900 font-medium">{bs.name}</div>
                        <div className="text-[11px] text-slate-500">
                          简称：{bs.shortLabel} · 型号 {bs.model || 'E500-HOST-4G'}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-sans text-slate-700">
                        {bs.zoneType === 'house' ? '鹿舍内部定位基站' : '后山外围环山基站'}
                      </td>
                      <td className="px-4 py-3 font-sans">
                        <div className="text-slate-700 tabular-nums">
                          半径 {bs.coverageRadiusM ?? 120}m · 每 {bs.syncIntervalMin ?? 60} 分钟整点
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {bs.powerSupply || (bs.zoneType === 'mountain' ? '太阳能+锂电' : '市电220V')} /{' '}
                          {bs.commMode || '4G CAT.1'}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">
                        ({bs.x}%, {bs.y}%)
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums">
                        {bs.perceivedCount}
                        <span className="font-sans font-normal text-slate-400 ml-1">
                          头{bs.capacity ? ` / ${bs.capacity}` : ''}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-sans">
                        <span className={`font-medium ${colorInfo.cls}`}>{colorInfo.label}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-sans whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEditBaseStation(bs)}
                            className="px-2.5 py-1 rounded-md text-[11px] text-slate-700 hover:text-emerald-800 hover:bg-emerald-50 border border-slate-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            编辑
                          </button>
                          <button
                            onClick={() => {
                              onDeleteBaseStation(bs.id);
                              showSavedNotice(`已移除定位基站「${bs.code}」`);
                            }}
                            className="px-2 py-1 rounded-md text-[11px] text-rose-600 hover:bg-rose-50 border border-rose-200 inline-flex items-center cursor-pointer"
                            title="删除该基站"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 2. 通道读卡器台账 */}
        {activeTab === 'passage_reader' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">读卡器编号</th>
                  <th className="px-4 py-3">设备名称与部署走道</th>
                  <th className="px-4 py-3">硬件型号</th>
                  <th className="px-4 py-3">天线通道 / 射频功率</th>
                  <th className="px-4 py-3">识读距离 / 去重窗口</th>
                  <th className="px-4 py-3">网络 IP</th>
                  <th className="px-4 py-3">运行状态</th>
                  <th className="px-4 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {filteredReaders.map((dev) => (
                  <tr key={dev.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-bold text-blue-700 whitespace-nowrap">{dev.code}</td>
                    <td className="px-4 py-3 font-sans">
                      <div className="text-slate-900 font-medium">{dev.name}</div>
                      <div className="text-[11px] text-slate-500">部署位置：{dev.houseName}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{dev.model}</td>
                    <td className="px-4 py-3 font-sans text-slate-700">
                      {(dev.extraData?.antennaCount as string) || '4路SMA外接天线'} ·{' '}
                      <span className="font-mono text-emerald-700">
                        {(dev.extraData?.rfPower as string) || '33dBm'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-sans text-slate-600 tabular-nums">
                      {(dev.extraData?.distance as string) || '>20m'} / 去重{' '}
                      {Number(dev.extraData?.dedupWindowSec) || 60}s
                    </td>
                    <td className="px-4 py-3 text-slate-500">{dev.ip || '-'}</td>
                    <td className="px-4 py-3 font-sans">
                      <span
                        className={
                          dev.status === 'online'
                            ? 'text-emerald-700 font-medium'
                            : dev.status === 'alert'
                            ? 'text-amber-700 font-medium'
                            : 'text-rose-600 font-medium'
                        }
                      >
                        {dev.status === 'online' ? '正常在线' : dev.status === 'alert' ? '告警关注' : '离线'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-sans whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openEditReader(dev)}
                          className="px-2.5 py-1 rounded-md text-[11px] text-slate-700 hover:text-emerald-800 hover:bg-emerald-50 border border-slate-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          编辑
                        </button>
                        <button
                          onClick={() => {
                            onDeleteDevice(dev.id);
                            showSavedNotice(`已移除通道读卡器「${dev.code}」`);
                          }}
                          className="px-2 py-1 rounded-md text-[11px] text-rose-600 hover:bg-rose-50 border border-rose-200 inline-flex items-center cursor-pointer"
                          title="删除该读卡器"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 3. 环境监控设备台账 */}
        {activeTab === 'env' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">设备编号</th>
                  <th className="px-4 py-3">传感器名称与型号</th>
                  <th className="px-4 py-3">所属圈舍 / 机位号</th>
                  <th className="px-4 py-3">监测因子</th>
                  <th className="px-4 py-3">采样周期 / 氨气阈值</th>
                  <th className="px-4 py-3">网络 IP</th>
                  <th className="px-4 py-3">通信状态</th>
                  <th className="px-4 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {filteredEnvDevices.map((dev) => {
                  const metrics =
                    (dev.extraData?.metrics as string[]) || ['温度', '湿度', '氨气(NH3)', '硫化氢(H2S)', 'CO2'];
                  const intervalSec = Number(dev.extraData?.sampleIntervalSec) || 60;
                  const nh3Threshold = Number(dev.extraData?.nh3ThresholdPpm) || 15;
                  return (
                    <tr key={dev.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-blue-700 whitespace-nowrap">{dev.code}</td>
                      <td className="px-4 py-3 font-sans">
                        <div className="text-slate-900 font-medium">{dev.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {dev.type} · <span className="font-mono">{dev.model}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-sans">
                        <div className="text-slate-900 font-medium">{dev.houseName}</div>
                        <div className="text-[11px] text-amber-700 font-mono">{dev.slotNo || '-'}</div>
                      </td>
                      <td className="px-4 py-3 font-sans text-slate-600 max-w-xs">
                        {metrics.join(' · ')}
                      </td>
                      <td className="px-4 py-3 font-sans text-slate-600 tabular-nums">
                        每 {intervalSec}s / NH3 &gt; {nh3Threshold}ppm
                      </td>
                      <td className="px-4 py-3 text-slate-500">{dev.ip || '-'}</td>
                      <td className="px-4 py-3 font-sans">
                        <span
                          className={
                            dev.status === 'online'
                              ? 'text-emerald-700 font-medium'
                              : dev.status === 'alert'
                              ? 'text-amber-700 font-medium'
                              : 'text-rose-600 font-medium'
                          }
                        >
                          {dev.status === 'online' ? '正常在线' : dev.status === 'alert' ? '浓度告警' : '离线'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-sans whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEditEnv(dev)}
                            className="px-2.5 py-1 rounded-md text-[11px] text-slate-700 hover:text-emerald-800 hover:bg-emerald-50 border border-slate-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            编辑
                          </button>
                          <button
                            onClick={() => {
                              onDeleteDevice(dev.id);
                              showSavedNotice(`已移除环境监控设备「${dev.code}」`);
                            }}
                            className="px-2 py-1 rounded-md text-[11px] text-rose-600 hover:bg-rose-50 border border-rose-200 inline-flex items-center cursor-pointer"
                            title="删除该设备"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. 视频摄像头台账 */}
        {activeTab === 'video' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">点位 ID</th>
                  <th className="px-4 py-3">安装区域与点位描述</th>
                  <th className="px-4 py-3">镜头规格 / AI算法</th>
                  <th className="px-4 py-3">IP 与流地址</th>
                  <th className="px-4 py-3">大屏四宫格归属</th>
                  <th className="px-4 py-3 text-right">指派四宫格</th>
                  <th className="px-4 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {filteredCameras.map((cam) => {
                  const slotIdx = quadConfig.cameraIds.indexOf(cam.id);
                  return (
                    <tr key={cam.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-indigo-700 whitespace-nowrap">
                        <div>{cam.id}</div>
                        <div className="text-[10px] font-normal text-slate-400">{cam.code}</div>
                      </td>
                      <td className="px-4 py-3 font-sans">
                        <div className="text-slate-900 font-medium">{cam.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {cam.zone} · {cam.locationDesc}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-sans">
                        <div className="text-slate-700">
                          {cam.cameraType || (cam.name.includes('枪机') ? '固定枪机' : '高清球机(PTZ)')} ·{' '}
                          <span className="font-mono text-[11px]">{cam.resolution}@{cam.fps}fps</span>
                        </div>
                        <div className="text-[11px] text-emerald-700">{cam.aiTag}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-700">{cam.ip}</div>
                        <div className="text-[10px] text-slate-400 max-w-[180px] truncate" title={cam.streamUrl}>
                          {cam.streamUrl}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-sans whitespace-nowrap">
                        {slotIdx !== -1 ? (
                          <span className="text-emerald-700 font-semibold">已绑定 · 画面 {slotIdx + 1}</span>
                        ) : (
                          <span className="text-slate-400">未加入四宫格</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-sans whitespace-nowrap">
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
                      <td className="px-4 py-3 text-right font-sans whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEditCamera(cam)}
                            className="px-2.5 py-1 rounded-md text-[11px] text-slate-700 hover:text-emerald-800 hover:bg-emerald-50 border border-slate-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            编辑
                          </button>
                          <button
                            onClick={() => {
                              onDeleteCamera(cam.id);
                              showSavedNotice(`已移除视频摄像头「${cam.id}」`);
                            }}
                            className="px-2 py-1 rounded-md text-[11px] text-rose-600 hover:bg-rose-50 border border-rose-200 inline-flex items-center cursor-pointer"
                            title="删除该摄像头"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      )}

      {/* ===================== 独立表单 1：定位基站表单弹窗 ===================== */}
      {activeModal === 'base_station' && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#d6e4db] shadow-2xl w-full max-w-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {isEditing ? '编辑定位基站信息' : '新增定位基站设备'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  配置鹿舍或后山外围定位基站的感知半径、供电回传模式、整点同步周期与大屏地图落点
                </p>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitBaseStation} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">基站编号 *</label>
                  <input
                    type="text"
                    required
                    value={bsForm.code}
                    onChange={(e) => setBsForm({ ...bsForm, code: e.target.value })}
                    placeholder="如 HOST-4G-BT52-11"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">基站名称 *</label>
                  <input
                    type="text"
                    required
                    value={bsForm.name}
                    onChange={(e) => setBsForm({ ...bsForm, name: e.target.value })}
                    placeholder="如 后山南坡林缘定位基站"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">地图色块简称 *</label>
                  <input
                    type="text"
                    required
                    value={bsForm.shortLabel}
                    onChange={(e) => setBsForm({ ...bsForm, shortLabel: e.target.value })}
                    placeholder="如 后山南坡"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">部署区域类型</label>
                  <select
                    value={bsForm.zoneType}
                    onChange={(e) => {
                      const nextType = e.target.value as 'house' | 'mountain';
                      setBsForm({
                        ...bsForm,
                        zoneType: nextType,
                        houseId: nextType === 'house' ? houses[0]?.id : undefined,
                        capacity: nextType === 'house' ? 60 : undefined,
                        powerSupply: nextType === 'mountain' ? '太阳能+锂电' : '市电220V',
                      });
                    }}
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="house">鹿舍内部定位基站</option>
                    <option value="mountain">后山外围环山基站</option>
                  </select>
                </div>

                {bsForm.zoneType === 'house' && (
                  <>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">关联绑定鹿舍</label>
                      <select
                        value={bsForm.houseId || ''}
                        onChange={(e) => setBsForm({ ...bsForm, houseId: e.target.value })}
                        className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                      >
                        {houses.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.name} (核定 {h.capacity} 头)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">鹿舍额定容量 (头)</label>
                      <input
                        type="number"
                        min={1}
                        value={bsForm.capacity ?? 60}
                        onChange={(e) => setBsForm({ ...bsForm, capacity: Number(e.target.value) })}
                        className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">感知半径 (m) / 整点周期</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={10}
                      max={500}
                      value={bsForm.coverageRadiusM ?? 120}
                      onChange={(e) => setBsForm({ ...bsForm, coverageRadiusM: Number(e.target.value) })}
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                    <select
                      value={bsForm.syncIntervalMin ?? 60}
                      onChange={(e) => setBsForm({ ...bsForm, syncIntervalMin: Number(e.target.value) })}
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value={60}>每 60 分钟整点</option>
                      <option value={30}>每 30 分钟</option>
                      <option value={15}>每 15 分钟</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">供电方式 / 通信模式</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={bsForm.powerSupply || '市电220V'}
                      onChange={(e) =>
                        setBsForm({
                          ...bsForm,
                          powerSupply: e.target.value as BaseStationZone['powerSupply'],
                        })
                      }
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="市电220V">市电220V</option>
                      <option value="太阳能+锂电">太阳能+锂电</option>
                      <option value="PoE供电">PoE供电</option>
                    </select>
                    <select
                      value={bsForm.commMode || '4G CAT.1'}
                      onChange={(e) =>
                        setBsForm({
                          ...bsForm,
                          commMode: e.target.value as BaseStationZone['commMode'],
                        })
                      }
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="4G CAT.1">4G CAT.1</option>
                      <option value="LoRaWAN">LoRaWAN</option>
                      <option value="以太网">以太网</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">大屏地图点位坐标 X% / Y%</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={5}
                      max={95}
                      value={bsForm.x}
                      onChange={(e) => setBsForm({ ...bsForm, x: Number(e.target.value) })}
                      placeholder="X (5-95)"
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={5}
                      max={95}
                      value={bsForm.y}
                      onChange={(e) => setBsForm({ ...bsForm, y: Number(e.target.value) })}
                      placeholder="Y (5-95)"
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">当前感知鹿只数 / 色标状态</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      value={bsForm.perceivedCount}
                      onChange={(e) => setBsForm({ ...bsForm, perceivedCount: Number(e.target.value) })}
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                    <select
                      value={bsForm.statusColor}
                      onChange={(e) =>
                        setBsForm({
                          ...bsForm,
                          statusColor: e.target.value as BaseStationZone['statusColor'],
                        })
                      }
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="emerald">生态绿 (正常)</option>
                      <option value="cyan">湖水青 (平稳)</option>
                      <option value="amber">琥珀黄 (高密)</option>
                      <option value="rose">警戒红 (隔离)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer"
                >
                  {isEditing ? '保存基站配置' : '确认新增基站'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== 独立表单 2：通道读卡器表单弹窗 ===================== */}
      {activeModal === 'passage_reader' && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#d6e4db] shadow-2xl w-full max-w-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {isEditing ? '编辑通道读卡器信息' : '新增通道读卡器设备'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  配置走道 UHF 通道读卡器的天线通道、射频功率、有效读距及重复刷卡防抖窗口
                </p>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReader} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">读卡器编号 *</label>
                  <input
                    type="text"
                    required
                    value={readerForm.code}
                    onChange={(e) => setReaderForm({ ...readerForm, code: e.target.value })}
                    placeholder="如 RFID-PASS-4CH"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">设备名称 *</label>
                  <input
                    type="text"
                    required
                    value={readerForm.name}
                    onChange={(e) => setReaderForm({ ...readerForm, name: e.target.value })}
                    placeholder="如 主走道通道识别读卡器"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">部署通道走道位置 *</label>
                  <input
                    type="text"
                    required
                    value={readerForm.houseName}
                    onChange={(e) => setReaderForm({ ...readerForm, houseName: e.target.value })}
                    placeholder="如 鹿舍-后山主走道通道口"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">硬件型号</label>
                  <select
                    value={readerForm.model}
                    onChange={(e) => setReaderForm({ ...readerForm, model: e.target.value })}
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="UHF-Reader-33dBm">UHF-Reader-33dBm (高灵敏四通道)</option>
                    <option value="UHF-Reader-8CH-PRO">UHF-Reader-8CH-PRO (宽走道八通道)</option>
                    <option value="UHF-GATE-200">UHF-GATE-200 (门禁一体龙门架)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">天线通道数 / 射频功率</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={readerForm.antennaCount}
                      onChange={(e) => setReaderForm({ ...readerForm, antennaCount: e.target.value })}
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="2路SMA外接天线">2路SMA</option>
                      <option value="4路SMA外接天线">4路SMA</option>
                      <option value="8路SMA外接天线">8路SMA</option>
                    </select>
                    <select
                      value={readerForm.rfPower}
                      onChange={(e) => setReaderForm({ ...readerForm, rfPower: e.target.value })}
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="30dBm">30 dBm</option>
                      <option value="33dBm">33 dBm</option>
                      <option value="27dBm">27 dBm</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">有效识读距离 / 去重窗口(秒)</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={readerForm.distance}
                      onChange={(e) => setReaderForm({ ...readerForm, distance: e.target.value })}
                      placeholder=">20m"
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={5}
                      max={600}
                      value={readerForm.dedupWindowSec}
                      onChange={(e) =>
                        setReaderForm({ ...readerForm, dedupWindowSec: Number(e.target.value) })
                      }
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">网关 IP / 运行状态</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={readerForm.ip}
                      onChange={(e) => setReaderForm({ ...readerForm, ip: e.target.value })}
                      placeholder="192.168.10.88"
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                    <select
                      value={readerForm.status}
                      onChange={(e) =>
                        setReaderForm({
                          ...readerForm,
                          status: e.target.value as 'online' | 'offline' | 'alert',
                        })
                      }
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="online">正常在线</option>
                      <option value="alert">告警关注</option>
                      <option value="offline">离线</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer"
                >
                  {isEditing ? '保存读卡器配置' : '确认新增读卡器'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== 独立表单 3：环境监控设备表单弹窗 ===================== */}
      {activeModal === 'env' && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#d6e4db] shadow-2xl w-full max-w-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {isEditing ? '编辑环境监控设备信息' : '新增环境监控设备'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  配置鹿舍环境采集箱的所属圈舍机位、监测气体因子、采集上报周期及氨气超标警戒线
                </p>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitEnv} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">设备编号 *</label>
                  <input
                    type="text"
                    required
                    value={envForm.code}
                    onChange={(e) => setEnvForm({ ...envForm, code: e.target.value })}
                    placeholder="如 ENV-BOX-05"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">传感器名称 *</label>
                  <input
                    type="text"
                    required
                    value={envForm.name}
                    onChange={(e) => setEnvForm({ ...envForm, name: e.target.value })}
                    placeholder="如 1号舍环境中央综合采集箱"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">所属圈舍</label>
                  <select
                    value={envForm.houseName}
                    onChange={(e) => setEnvForm({ ...envForm, houseName: e.target.value })}
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    {houses.map((h) => (
                      <option key={h.id} value={h.name}>
                        {h.name}
                      </option>
                    ))}
                    <option value="饲料车间与储备库">饲料车间与储备库</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">安装机位号</label>
                  <input
                    type="text"
                    value={envForm.slotNo}
                    onChange={(e) => setEnvForm({ ...envForm, slotNo: e.target.value })}
                    placeholder="如 A1-机位-01"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">设备类型 / 型号</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={envForm.type}
                      onChange={(e) => setEnvForm({ ...envForm, type: e.target.value })}
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="多参数气体温湿度箱">多参数综合采集箱</option>
                      <option value="氨气专用变送器">氨气专用变送器</option>
                      <option value="室外气象微站">室外气象微站</option>
                    </select>
                    <input
                      type="text"
                      value={envForm.model}
                      onChange={(e) => setEnvForm({ ...envForm, model: e.target.value })}
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">采样间隔(秒) / 氨气告警上限(ppm)</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={envForm.sampleIntervalSec}
                      onChange={(e) =>
                        setEnvForm({ ...envForm, sampleIntervalSec: Number(e.target.value) })
                      }
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value={30}>每 30 秒</option>
                      <option value={60}>每 60 秒</option>
                      <option value={300}>每 5 分钟</option>
                    </select>
                    <input
                      type="number"
                      step="0.5"
                      min={5}
                      max={50}
                      value={envForm.nh3ThresholdPpm}
                      onChange={(e) =>
                        setEnvForm({ ...envForm, nh3ThresholdPpm: Number(e.target.value) })
                      }
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1.5">监测环境因子勾选</label>
                  <div className="flex flex-wrap gap-2">
                    {ENV_METRIC_OPTIONS.map((metric) => {
                      const checked = envForm.metrics.includes(metric);
                      return (
                        <button
                          key={metric}
                          type="button"
                          onClick={() => toggleEnvMetric(metric)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                            checked
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-[#f6faf7] text-slate-600 border-[#d6e4db] hover:border-emerald-500'
                          }`}
                        >
                          {metric}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">网络 IP 地址</label>
                  <input
                    type="text"
                    value={envForm.ip}
                    onChange={(e) => setEnvForm({ ...envForm, ip: e.target.value })}
                    placeholder="192.168.10.25"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">通信状态</label>
                  <select
                    value={envForm.status}
                    onChange={(e) =>
                      setEnvForm({
                        ...envForm,
                        status: e.target.value as 'online' | 'offline' | 'alert',
                      })
                    }
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="online">正常在线</option>
                    <option value="alert">浓度告警</option>
                    <option value="offline">离线</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer"
                >
                  {isEditing ? '保存环境设备' : '确认新增环境设备'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== 独立表单 4：视频摄像头表单弹窗 ===================== */}
      {activeModal === 'video' && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#d6e4db] shadow-2xl w-full max-w-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {isEditing ? '编辑视频摄像头信息' : '新增视频摄像头点位'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  配置摄像机安装区域、RTSP 视频流地址、镜头规格、AI 识别标签及大屏地图坐标
                </p>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCamera} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">点位 ID *</label>
                  <input
                    type="text"
                    required
                    disabled={isEditing}
                    value={camForm.id}
                    onChange={(e) => setCamForm({ ...camForm, id: e.target.value })}
                    placeholder="如 CAM-13"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">设备编号 *</label>
                  <input
                    type="text"
                    required
                    value={camForm.code}
                    onChange={(e) => setCamForm({ ...camForm, code: e.target.value })}
                    placeholder="如 IPC-AI-4K-013"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">摄像头名称 *</label>
                  <input
                    type="text"
                    required
                    value={camForm.name}
                    onChange={(e) => setCamForm({ ...camForm, name: e.target.value })}
                    placeholder="如 1号种公鹿舍·北侧采食槽球机"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">安装区域</label>
                  <select
                    value={camForm.zone}
                    onChange={(e) => setCamForm({ ...camForm, zone: e.target.value })}
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    {houses.map((h) => (
                      <option key={h.id} value={h.name}>
                        {h.name}
                      </option>
                    ))}
                    <option value="主走道通道识别区">主走道通道识别区</option>
                    <option value="后山放牧外围区">后山放牧外围区</option>
                    <option value="综合办公与饲料区">综合办公与饲料区</option>
                    <option value="厂区大门安防区">厂区大门安防区</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">安装点位描述</label>
                  <input
                    type="text"
                    value={camForm.locationDesc}
                    onChange={(e) => setCamForm({ ...camForm, locationDesc: e.target.value })}
                    placeholder="如 东侧屋梁 3.8m 高位"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">镜头类型 / 分辨率与帧率</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={camForm.cameraType || '高清球机(PTZ)'}
                      onChange={(e) =>
                        setCamForm({
                          ...camForm,
                          cameraType: e.target.value as CameraPoint['cameraType'],
                          ptzSupported: e.target.value === '高清球机(PTZ)',
                        })
                      }
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="高清球机(PTZ)">高清球机(PTZ)</option>
                      <option value="固定枪机">固定枪机</option>
                      <option value="双光热成像">双光热成像</option>
                    </select>
                    <select
                      value={camForm.resolution}
                      onChange={(e) => setCamForm({ ...camForm, resolution: e.target.value })}
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="2560×1440">2560×1440 (4MP)</option>
                      <option value="3840×2160">3840×2160 (4K)</option>
                      <option value="1920×1080">1920×1080 (2MP)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">摄像机 IP 地址</label>
                  <input
                    type="text"
                    value={camForm.ip}
                    onChange={(e) => setCamForm({ ...camForm, ip: e.target.value })}
                    placeholder="192.168.20.113"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">AI 识别算法标签</label>
                  <input
                    type="text"
                    value={camForm.aiTag}
                    onChange={(e) => setCamForm({ ...camForm, aiTag: e.target.value })}
                    placeholder="如 鹿群采食/顶撞行为识别"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">RTSP 视频推流地址 *</label>
                  <input
                    type="text"
                    required
                    value={camForm.streamUrl}
                    onChange={(e) => setCamForm({ ...camForm, streamUrl: e.target.value })}
                    placeholder="rtsp://192.168.20.113/live/cam_13.h265"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">大屏地图坐标 X% / Y%</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={5}
                      max={95}
                      value={camForm.x}
                      onChange={(e) => setCamForm({ ...camForm, x: Number(e.target.value) })}
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={5}
                      max={95}
                      value={camForm.y}
                      onChange={(e) => setCamForm({ ...camForm, y: Number(e.target.value) })}
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">监控场景底图 / 运行状态</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={camForm.snapshotImage}
                      onChange={(e) => setCamForm({ ...camForm, snapshotImage: e.target.value })}
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      {CAMERA_SCENE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={camForm.status}
                      onChange={(e) =>
                        setCamForm({
                          ...camForm,
                          status: e.target.value as 'online' | 'offline' | 'alert',
                        })
                      }
                      className="bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-2 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="online">在线推流</option>
                      <option value="alert">告警关注</option>
                      <option value="offline">离线</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer"
                >
                  {isEditing ? '保存摄像头配置' : '确认新增摄像头'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
