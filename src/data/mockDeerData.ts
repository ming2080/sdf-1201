import {
  DeerRecord,
  HouseInfo,
  DeviceInfo,
  SensorDataRecord,
  AlarmItem,
  AlarmRule,
  TransferRecord,
  CameraPoint,
  QuadVideoConfig,
  PassageTimeConfig,
  PassageReadRecord,
  BaseStationZone,
  PdaModificationRecord,
} from '../types/deer';

// 已生成的高清真实监控场景底图路径
export const CAMERA_FEED_IMAGES = {
  house1: '/src/assets/images/cam_feed_house1_1796264020846.jpg',
  house2: '/src/assets/images/cam_feed_house2_1796264021730.jpg',
  passage: '/src/assets/images/cam_feed_passage_1796264023262.jpg',
  mountain: '/src/assets/images/cam_feed_mountain_1796264023944.jpg',
};

// 鹿舍基础配置
export const initialHouses: HouseInfo[] = [
  {
    id: 'H-01',
    name: '1号特级种公鹿舍',
    type: '公鹿舍',
    capacity: 60,
    currentCount: 52,
    tempSensorId: 'ENV-BOX-01',
    cameraIds: ['CAM-01', 'CAM-02', 'CAM-03'],
    hostId: 'BS-H01',
    temperature: 18.5,
    humidity: 58,
    nh3: 8.2,
    h2s: 1.1,
    co2: 680,
    pm25: 22,
    status: 'normal',
  },
  {
    id: 'H-02',
    name: '2号繁育母鹿舍',
    type: '母鹿舍',
    capacity: 70,
    currentCount: 65,
    tempSensorId: 'ENV-BOX-02',
    cameraIds: ['CAM-04', 'CAM-05', 'CAM-06'],
    hostId: 'BS-H02',
    temperature: 19.8,
    humidity: 62,
    nh3: 11.4,
    h2s: 1.8,
    co2: 740,
    pm25: 26,
    status: 'normal',
  },
  {
    id: 'H-03',
    name: '3号优质育成鹿舍',
    type: '育成鹿舍',
    capacity: 60,
    currentCount: 58,
    tempSensorId: 'ENV-BOX-03',
    cameraIds: ['CAM-07', 'CAM-08'],
    hostId: 'BS-H03',
    temperature: 21.2,
    humidity: 65,
    nh3: 16.8, // 偏高警示
    h2s: 2.9,
    co2: 890,
    pm25: 35,
    status: 'warning',
  },
  {
    id: 'H-04',
    name: '4号健康观察与隔离舍',
    type: '隔离/产房',
    capacity: 30,
    currentCount: 25,
    tempSensorId: 'ENV-BOX-04',
    cameraIds: ['CAM-09', 'CAM-10'],
    hostId: 'BS-H04',
    temperature: 20.1,
    humidity: 55,
    nh3: 6.5,
    h2s: 0.8,
    co2: 620,
    pm25: 18,
    status: 'normal',
  },
];

// 全场12台高清摄像机具体点位分布（覆盖4栋鹿舍、通道识别走道、后山放牧外围及322国道场区大门）
export const initialCameraPoints: CameraPoint[] = [
  {
    id: 'CAM-01',
    code: 'IPC-AI-4K-001',
    name: '1号种公鹿舍·东侧采食槽球机',
    zone: '1号特级种公鹿舍',
    locationDesc: '1号舍东侧屋梁 3.8m 高位',
    x: 38,
    y: 35,
    status: 'online',
    streamUrl: 'rtsp://192.168.20.101/live/cam_01.h265',
    snapshotImage: CAMERA_FEED_IMAGES.house1,
    fps: 30,
    resolution: '2560×1440',
    aiTag: '鹿群采食/顶撞行为识别',
    ip: '192.168.20.101',
  },
  {
    id: 'CAM-02',
    code: 'IPC-AI-4K-002',
    name: '1号种公鹿舍·西侧运动栏枪机',
    zone: '1号特级种公鹿舍',
    locationDesc: '1号舍西侧檐角 3.5m',
    x: 44,
    y: 41,
    status: 'online',
    streamUrl: 'rtsp://192.168.20.102/live/cam_02.h265',
    snapshotImage: CAMERA_FEED_IMAGES.house1,
    fps: 25,
    resolution: '2560×1440',
    aiTag: '种公鹿茸角状态巡检',
    ip: '192.168.20.102',
  },
  {
    id: 'CAM-03',
    code: 'IPC-AI-4K-003',
    name: '2号繁育母鹿舍·北侧全景球机',
    zone: '2号繁育母鹿舍',
    locationDesc: '2号舍北侧中心穹顶 4.0m',
    x: 50,
    y: 35,
    status: 'online',
    streamUrl: 'rtsp://192.168.20.103/live/cam_03.h265',
    snapshotImage: CAMERA_FEED_IMAGES.house2,
    fps: 30,
    resolution: '2560×1440',
    aiTag: '母鹿发情爬跨AI识别',
    ip: '192.168.20.103',
  },
  {
    id: 'CAM-04',
    code: 'IPC-AI-4K-004',
    name: '2号繁育母鹿舍·南侧休息区枪机',
    zone: '2号繁育母鹿舍',
    locationDesc: '2号舍南侧走廊立柱 3.2m',
    x: 55,
    y: 41,
    status: 'online',
    streamUrl: 'rtsp://192.168.20.104/live/cam_04.h265',
    snapshotImage: CAMERA_FEED_IMAGES.house2,
    fps: 25,
    resolution: '2560×1440',
    aiTag: '卧息反刍监测',
    ip: '192.168.20.104',
  },
  {
    id: 'CAM-05',
    code: 'IPC-AI-4K-005',
    name: '3号育成鹿舍·主通道监控球机',
    zone: '3号优质育成鹿舍',
    locationDesc: '3号舍东入口立杆 3.6m',
    x: 41,
    y: 52,
    status: 'online',
    streamUrl: 'rtsp://192.168.20.105/live/cam_05.h265',
    snapshotImage: CAMERA_FEED_IMAGES.house2,
    fps: 30,
    resolution: '2560×1440',
    aiTag: '育成群活跃度分析',
    ip: '192.168.20.105',
  },
  {
    id: 'CAM-06',
    code: 'IPC-AI-4K-006',
    name: '4号观察隔离舍·特护监控球机',
    zone: '4号健康观察与隔离舍',
    locationDesc: '4号隔离舍屋顶支架 3.4m',
    x: 50,
    y: 52,
    status: 'alert',
    streamUrl: 'rtsp://192.168.20.106/live/cam_06.h265',
    snapshotImage: CAMERA_FEED_IMAGES.house1,
    fps: 30,
    resolution: '2560×1440',
    aiTag: '病鹿隔离特护看守',
    ip: '192.168.20.106',
  },
  {
    id: 'CAM-07',
    code: 'IPC-AI-4K-007',
    name: '主走道通道识别门禁·俯拍球机',
    zone: '主走道通道识别区',
    locationDesc: 'RFID通道识别龙门架正上方 4.2m',
    x: 46,
    y: 26,
    status: 'online',
    streamUrl: 'rtsp://192.168.20.107/live/cam_07.h265',
    snapshotImage: CAMERA_FEED_IMAGES.passage,
    fps: 30,
    resolution: '2560×1440',
    aiTag: '外出/回栏通行复核抓拍',
    ip: '192.168.20.107',
  },
  {
    id: 'CAM-08',
    code: 'IPC-AI-4K-008',
    name: '后山生态放牧区·北坡全景球机',
    zone: '后山放牧外围区',
    locationDesc: '后山北坡茶山界桩立杆 6.0m',
    x: 49,
    y: 13,
    status: 'online',
    streamUrl: 'rtsp://192.168.20.108/live/cam_08.h265',
    snapshotImage: CAMERA_FEED_IMAGES.mountain,
    fps: 25,
    resolution: '2560×1440',
    aiTag: '后山放牧鹿群广域巡检',
    ip: '192.168.20.108',
  },
  {
    id: 'CAM-09',
    code: 'IPC-AI-4K-009',
    name: '后山生态放牧区·西麓林道球机',
    zone: '后山放牧外围区',
    locationDesc: '后山西侧松林防护网立杆 5.5m',
    x: 27,
    y: 19,
    status: 'online',
    streamUrl: 'rtsp://192.168.20.109/live/cam_09.h265',
    snapshotImage: CAMERA_FEED_IMAGES.mountain,
    fps: 25,
    resolution: '2560×1440',
    aiTag: '后山西界防越界警戒',
    ip: '192.168.20.109',
  },
  {
    id: 'CAM-10',
    code: 'IPC-AI-4K-010',
    name: '后山生态放牧区·东坡饮水点球机',
    zone: '后山放牧外围区',
    locationDesc: '后山东侧生态饮水池旁 5.0m',
    x: 72,
    y: 20,
    status: 'online',
    streamUrl: 'rtsp://192.168.20.110/live/cam_10.h265',
    snapshotImage: CAMERA_FEED_IMAGES.mountain,
    fps: 25,
    resolution: '2560×1440',
    aiTag: '后山饮水点鹿群清点',
    ip: '192.168.20.110',
  },
  {
    id: 'CAM-11',
    code: 'IPC-AI-4K-011',
    name: '饲料车间与场内环道枪机',
    zone: '综合办公与饲料区',
    locationDesc: '饲料库房东墙角 4.0m',
    x: 56,
    y: 62,
    status: 'online',
    streamUrl: 'rtsp://192.168.20.111/live/cam_11.h265',
    snapshotImage: CAMERA_FEED_IMAGES.house1,
    fps: 25,
    resolution: '2560×1440',
    aiTag: '场内物资与车辆巡控',
    ip: '192.168.20.111',
  },
  {
    id: 'CAM-12',
    code: 'IPC-AI-4K-012',
    name: '鹿场大门及322国道出入口球机',
    zone: '厂区大门安防区',
    locationDesc: '庭春鹿业大门门卫立杆 5.2m',
    x: 46,
    y: 74,
    status: 'online',
    streamUrl: 'rtsp://192.168.20.112/live/cam_12.h265',
    snapshotImage: CAMERA_FEED_IMAGES.passage,
    fps: 30,
    resolution: '2560×1440',
    aiTag: '出入口安防与防逃预警',
    ip: '192.168.20.112',
  },
];

// 默认四宫格配置（后台可修改哪4个摄像机及摆放角落）
export const initialQuadVideoConfig: QuadVideoConfig = {
  cameraIds: ['CAM-01', 'CAM-03', 'CAM-07', 'CAM-08'],
  corner: 'bottom-right',
  visible: true,
};

// 通道识别器默认时间段配置（后台可修改）
export const initialPassageTimeConfig: PassageTimeConfig = {
  morningStart: '08:00',
  morningEnd: '09:00',
  eveningStart: '17:00',
  eveningEnd: '18:00',
};

// 生成通道识别器当日原始识读流水（包含同一耳标多次重复刷过走道，以直观验证系统去重能力）
export const generateInitialPassageLogs = (): PassageReadRecord[] => {
  const logs: PassageReadRecord[] = [];
  const today = new Date().toISOString().split('T')[0];

  // 上午时段 08:00-09:00 外出放牧：68只唯一鹿只，但通道读卡器高频识读产生了约112条原始流水（含折返/多天线重复读取）
  for (let i = 1; i <= 68; i++) {
    const tagId = `E501-R1-${String(i).padStart(4, '0')}`;
    const min = Math.floor((i / 68) * 52) + 3; // 08:03 ~ 08:55
    const sec = (i * 17) % 60;
    const readTime = `08:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    logs.push({
      id: `PL-AM-${i}-A`,
      earTagId: tagId,
      deerName: `梅花鹿-${i <= 52 ? '雄' : '雌'}-${String(i).padStart(3, '0')}号`,
      readTime,
      date: today,
      readerCode: 'RFID-PASS-4CH',
      antennaPort: (i % 4) + 1,
      rssi: -42 - (i % 15),
    });

    // 模拟走道多天线重复读取（约65%的鹿只会被重复读取1次，去重后只计1头）
    if (i % 3 !== 0) {
      const dupSec = (sec + 4) % 60;
      const dupMin = sec + 4 >= 60 ? Math.min(59, min + 1) : min;
      logs.push({
        id: `PL-AM-${i}-B`,
        earTagId: tagId,
        deerName: `梅花鹿-${i <= 52 ? '雄' : '雌'}-${String(i).padStart(3, '0')}号`,
        readTime: `08:${String(dupMin).padStart(2, '0')}:${String(dupSec).padStart(2, '0')}`,
        date: today,
        readerCode: 'RFID-PASS-4CH',
        antennaPort: ((i + 1) % 4) + 1,
        rssi: -45 - (i % 12),
      });
    }
  }

  // 非高峰时段偶发读取（09:15, 11:20 等，验证修改时段后动态纳入/剔除）
  [
    { idx: 69, time: '09:08:12' },
    { idx: 70, time: '09:12:45' },
    { idx: 71, time: '16:52:18' },
    { idx: 72, time: '18:06:30' },
  ].forEach((extra, k) => {
    const tagId = `E501-R1-${String(extra.idx).padStart(4, '0')}`;
    logs.push({
      id: `PL-EXTRA-${k + 1}`,
      earTagId: tagId,
      deerName: `梅花鹿-雌-${String(extra.idx).padStart(3, '0')}号`,
      readTime: extra.time,
      date: today,
      readerCode: 'RFID-PASS-4CH',
      antennaPort: 2,
      rssi: -49,
    });
  });

  // 傍晚时段 17:00-18:00 放牧回栏：64只唯一鹿只已回栏（其中4只仍在后山放牧外围）
  for (let i = 1; i <= 64; i++) {
    const tagId = `E501-R1-${String(i).padStart(4, '0')}`;
    const min = Math.floor((i / 64) * 50) + 4; // 17:04 ~ 17:54
    const sec = (i * 23) % 60;
    const readTime = `17:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    logs.push({
      id: `PL-PM-${i}-A`,
      earTagId: tagId,
      deerName: `梅花鹿-${i <= 52 ? '雄' : '雌'}-${String(i).padStart(3, '0')}号`,
      readTime,
      date: today,
      readerCode: 'RFID-PASS-4CH',
      antennaPort: (i % 4) + 1,
      rssi: -44 - (i % 14),
    });

    if (i % 2 === 0) {
      const dupSec = (sec + 3) % 60;
      const dupMin = sec + 3 >= 60 ? Math.min(59, min + 1) : min;
      logs.push({
        id: `PL-PM-${i}-B`,
        earTagId: tagId,
        deerName: `梅花鹿-${i <= 52 ? '雄' : '雌'}-${String(i).padStart(3, '0')}号`,
        readTime: `17:${String(dupMin).padStart(2, '0')}:${String(dupSec).padStart(2, '0')}`,
        date: today,
        readerCode: 'RFID-PASS-4CH',
        antennaPort: ((i + 2) % 4) + 1,
        rssi: -46 - (i % 10),
      });
    }
  }

  return logs.sort((a, b) => b.readTime.localeCompare(a.readTime));
};

// 定位基站分区配置（每栋鹿舍1台 + 后山外围环状部署6台定位基站，整点每小时感知鹿只数量，船厂风色块+数量展示）
export const initialBaseStationZones: BaseStationZone[] = [
  // 4栋鹿舍定位基站
  {
    id: 'BS-H01',
    code: 'HOST-4G-BT52-01',
    name: '1号特级种公鹿舍基站',
    shortLabel: '1号种公鹿舍',
    zoneType: 'house',
    houseId: 'H-01',
    x: 40,
    y: 38,
    perceivedCount: 49,
    capacity: 60,
    statusColor: 'cyan',
    lastSyncHour: '10:00',
    sampleTagIds: ['E501-R1-0001', 'E501-R1-0002', 'E501-R1-0008', 'E501-R1-0015'],
  },
  {
    id: 'BS-H02',
    code: 'HOST-4G-BT52-02',
    name: '2号繁育母鹿舍基站',
    shortLabel: '2号繁育母鹿舍',
    zoneType: 'house',
    houseId: 'H-02',
    x: 52,
    y: 38,
    perceivedCount: 61,
    capacity: 70,
    statusColor: 'emerald',
    lastSyncHour: '10:00',
    sampleTagIds: ['E501-R1-0053', 'E501-R1-0060', 'E501-R1-0068', 'E501-R1-0082'],
  },
  {
    id: 'BS-H03',
    code: 'HOST-4G-BT52-03',
    name: '3号优质育成鹿舍基站',
    shortLabel: '3号育成鹿舍',
    zoneType: 'house',
    houseId: 'H-03',
    x: 42,
    y: 50,
    perceivedCount: 56,
    capacity: 60,
    statusColor: 'amber',
    lastSyncHour: '10:00',
    sampleTagIds: ['E501-R1-0118', 'E501-R1-0125', 'E501-R1-0140', 'E501-R1-0155'],
  },
  {
    id: 'BS-H04',
    code: 'HOST-4G-BT52-04',
    name: '4号观察与隔离舍基站',
    shortLabel: '4号观察隔离舍',
    zoneType: 'house',
    houseId: 'H-04',
    x: 52,
    y: 50,
    perceivedCount: 22,
    capacity: 30,
    statusColor: 'rose',
    lastSyncHour: '10:00',
    sampleTagIds: ['E501-R1-0038', 'E501-R1-0178', 'E501-R1-0185'],
  },

  // 后山外围一圈定位基站（6台形成环山感知圈）
  {
    id: 'BS-M01',
    code: 'HOST-4G-BT52-05',
    name: '后山西坡林缘基站',
    shortLabel: '后山西坡',
    zoneType: 'mountain',
    x: 24,
    y: 26,
    perceivedCount: 3,
    statusColor: 'emerald',
    lastSyncHour: '10:00',
    sampleTagIds: ['E501-R1-0019', 'E501-R1-0024', 'E501-R1-0065'],
  },
  {
    id: 'BS-M02',
    code: 'HOST-4G-BT52-06',
    name: '后山西北茶山基站',
    shortLabel: '后山西北岭',
    zoneType: 'mountain',
    x: 34,
    y: 14,
    perceivedCount: 2,
    statusColor: 'cyan',
    lastSyncHour: '10:00',
    sampleTagIds: ['E501-R1-0041', 'E501-R1-0066'],
  },
  {
    id: 'BS-M03',
    code: 'HOST-4G-BT52-07',
    name: '后山北脊主峰基站',
    shortLabel: '后山北脊',
    zoneType: 'mountain',
    x: 50,
    y: 10,
    perceivedCount: 4,
    statusColor: 'amber',
    lastSyncHour: '10:00',
    sampleTagIds: ['E501-R1-0067', 'E501-R1-0068', 'E501-R1-0071', 'E501-R1-0092'],
  },
  {
    id: 'BS-M04',
    code: 'HOST-4G-BT52-08',
    name: '后山东北竹林基站',
    shortLabel: '后山东北坡',
    zoneType: 'mountain',
    x: 66,
    y: 15,
    perceivedCount: 2,
    statusColor: 'cyan',
    lastSyncHour: '10:00',
    sampleTagIds: ['E501-R1-0102', 'E501-R1-0114'],
  },
  {
    id: 'BS-M05',
    code: 'HOST-4G-BT52-09',
    name: '后山东麓饮水潭基站',
    shortLabel: '后山东麓',
    zoneType: 'mountain',
    x: 75,
    y: 28,
    perceivedCount: 1,
    statusColor: 'emerald',
    lastSyncHour: '10:00',
    sampleTagIds: ['E501-R1-0132'],
  },
  {
    id: 'BS-M06',
    code: 'HOST-4G-BT52-10',
    name: '后山南缘围网界桩基站',
    shortLabel: '后山林道口',
    zoneType: 'mountain',
    x: 64,
    y: 25,
    perceivedCount: 0,
    statusColor: 'cyan',
    lastSyncHour: '10:00',
    sampleTagIds: [],
  },
];

// 初始PDA修改记录（带后台下发修改编号）
export const initialPdaModifications: PdaModificationRecord[] = [
  {
    id: 'PMOD-1',
    modifyCode: 'MOD-20261202-001',
    earTagId: 'E501-R1-0001',
    deerName: '梅花鹿-雄-001号',
    operator: '张班长 (PDA-UHF-900)',
    pdaCode: 'PDA-UHF-900',
    changes: [
      { field: '体重(kg)', before: '85kg', after: '88kg' },
      { field: '健康备注', before: '各项生理指标正常', after: '秋季称重复核体况健壮，茸角长势良好' },
    ],
    timestamp: '2026-12-02 09:18:22',
    syncStatus: '已同步云端',
  },
  {
    id: 'PMOD-2',
    modifyCode: 'MOD-20261202-002',
    earTagId: 'E501-R1-0038',
    deerName: '梅花鹿-雄-038号',
    operator: '李兽医 (PDA-UHF-900)',
    pdaCode: 'PDA-UHF-900',
    changes: [
      { field: '健康状态', before: 'warning', after: 'sick' },
      { field: '健康备注', before: '轻度食欲下降', after: '体温高于40℃，皮下测温已触发早期发热预警，已注射退热针剂' },
    ],
    timestamp: '2026-12-02 10:05:14',
    syncStatus: '已同步云端',
  },
];

// 生成200只鹿的真实数据（与200个测温计步耳标对应）
export const generateInitialDeers = (): DeerRecord[] => {
  const deers: DeerRecord[] = [];
  const houseConfigs = [
    { houseId: 'H-01', houseName: '1号特级种公鹿舍', breed: '梅花鹿' as const, gender: '公' as const, count: 52, xRange: [36, 44], yRange: [32, 43] },
    { houseId: 'H-02', houseName: '2号繁育母鹿舍', breed: '梅花鹿' as const, gender: '母' as const, count: 65, xRange: [47, 56], yRange: [32, 43] },
    { houseId: 'H-03', houseName: '3号优质育成鹿舍', breed: '马鹿' as const, gender: '公' as const, count: 58, xRange: [38, 45], yRange: [48, 55] },
    { houseId: 'H-04', houseName: '4号健康观察与隔离舍', breed: '梅花鹿' as const, gender: '母' as const, count: 25, xRange: [47, 55], yRange: [48, 55] },
  ];

  let tagIndex = 1;
  houseConfigs.forEach((cfg) => {
    for (let i = 1; i <= cfg.count; i++) {
      const tagId = `E501-R1-${String(tagIndex).padStart(4, '0')}`;
      const isEstrusCandidate = cfg.gender === '母' && tagIndex % 15 === 0;
      const isSickCandidate = tagIndex === 38 || tagIndex === 112;
      const isWarningCandidate = tagIndex === 74 || tagIndex === 169;

      let status: DeerRecord['status'] = 'healthy';
      let temp = 38.5 + Number((Math.sin(tagIndex) * 0.4).toFixed(1));
      let steps = 4200 + Math.floor(Math.abs(Math.sin(tagIndex * 3)) * 3500);
      let estrusScore = 15;

      if (isEstrusCandidate) {
        status = 'estrus';
        temp = 39.3;
        steps = 11200; // 发情活动量暴增
        estrusScore = 92;
      } else if (isSickCandidate) {
        status = 'sick';
        temp = 40.2; // 异常发热
        steps = 980; // 活动量骤降
        estrusScore = 5;
      } else if (isWarningCandidate) {
        status = 'warning';
        temp = 39.6;
        steps = 2200;
        estrusScore = 25;
      }

      const posX = cfg.xRange[0] + ((tagIndex * 13) % 100) / 100 * (cfg.xRange[1] - cfg.xRange[0]);
      const posY = cfg.yRange[0] + ((tagIndex * 29) % 100) / 100 * (cfg.yRange[1] - cfg.yRange[0]);

      deers.push({
        id: `DEER-${String(tagIndex).padStart(4, '0')}`,
        earTagId: tagId,
        name: `${cfg.breed}-${cfg.gender === '公' ? '雄' : '雌'}-${String(tagIndex).padStart(3, '0')}号`,
        breed: cfg.breed,
        gender: cfg.gender,
        ageMonths: 12 + (tagIndex % 36),
        weightKg: tagIndex === 1 ? 88 : 85 + (tagIndex % 45),
        houseId: cfg.houseId,
        houseName: cfg.houseName,
        penNo: `A区-栏位${(i % 12) + 1}`,
        status,
        temperature: temp,
        dailySteps: steps,
        activeHours: Number((steps / 650).toFixed(1)),
        batteryLevel: Math.max(30, 99 - (tagIndex % 25)),
        signalDbm: -55 - (tagIndex % 30),
        lastReportTime: '10秒前',
        posX: Number(posX.toFixed(1)),
        posY: Number(posY.toFixed(1)),
        inSafeZone: true,
        rfidUid: `RFID-900M-${tagIndex.toString(16).toUpperCase().padStart(8, '0')}`,
        entryDate: '2025-03-12',
        batchNo: `B202503-${cfg.breed === '梅花鹿' ? 'MHL' : 'ML'}`,
        healthNote:
          tagIndex === 1
            ? '秋季称重复核体况健壮，茸角长势良好'
            : isSickCandidate
            ? '体温高于40℃，皮下测温已触发早期发热预警，建议兽医复查'
            : isEstrusCandidate
            ? '活动量激增超日常240%，发情指数高，建议适时配种'
            : '各项生理指标正常',
        estrusScore,
        lastModifyCode: tagIndex === 1 ? 'MOD-20261202-001' : tagIndex === 38 ? 'MOD-20261202-002' : undefined,
      });

      tagIndex++;
    }
  });

  return deers;
};

// 硬件设备清单映射
export const initialDevices: DeviceInfo[] = [
  // 环境设备（4台环境监测箱）
  { id: 'ENV-01', code: 'ENV-BOX-01', name: '1号舍环境中央综合采集箱', category: '环境设备', baseName: '南平庭春鹿业', houseName: '1号特级种公鹿舍', slotNo: 'A1-机位-01', type: '多参数气体温湿度箱', model: 'ENV-ST-8PRO', status: 'online', battery: 100, signalStrength: -48, ip: '192.168.10.21', firmwareVersion: 'v2.4.1', lastActive: '刚刚' },
  { id: 'ENV-02', code: 'ENV-BOX-02', name: '2号舍环境中央综合采集箱', category: '环境设备', baseName: '南平庭春鹿业', houseName: '2号繁育母鹿舍', slotNo: 'B1-机位-02', type: '多参数气体温湿度箱', model: 'ENV-ST-8PRO', status: 'online', battery: 100, signalStrength: -52, ip: '192.168.10.22', firmwareVersion: 'v2.4.1', lastActive: '刚刚' },
  { id: 'ENV-03', code: 'ENV-BOX-03', name: '3号舍环境中央综合采集箱', category: '环境设备', baseName: '南平庭春鹿业', houseName: '3号优质育成鹿舍', slotNo: 'C1-机位-03', type: '多参数气体温湿度箱', model: 'ENV-ST-8PRO', status: 'alert', battery: 98, signalStrength: -65, ip: '192.168.10.23', firmwareVersion: 'v2.4.1', lastActive: '1分钟前' },
  { id: 'ENV-04', code: 'ENV-BOX-04', name: '4号舍环境中央综合采集箱', category: '环境设备', baseName: '南平庭春鹿业', houseName: '4号健康观察与隔离舍', slotNo: 'D1-机位-04', type: '多参数气体温湿度箱', model: 'ENV-ST-8PRO', status: 'online', battery: 100, signalStrength: -50, ip: '192.168.10.24', firmwareVersion: 'v2.4.1', lastActive: '刚刚' },

  // 可视化设备（与 initialCameraPoints 12台全场摄像机保持一一对应）
  ...initialCameraPoints.map((cam, i) => ({
    id: cam.id,
    code: cam.code,
    name: cam.name,
    category: '可视化设备' as const,
    baseName: '南平庭春鹿业',
    houseName: cam.zone,
    slotNo: `CAM-SLOT-${String(i + 1).padStart(2, '0')}`,
    type: '2560x1440 4MP高清AI网络摄像机',
    model: 'IPC-2.7CMOS-H265',
    status: cam.status,
    signalStrength: -45 - (i % 15),
    ip: cam.ip,
    firmwareVersion: 'v3.1.0-AI',
    lastActive: '实时流中',
    extraData: { fps: cam.fps, resolution: cam.resolution, locationDesc: cam.locationDesc, aiTag: cam.aiTag },
  })),

  // PDA设备（1台）
  {
    id: 'PDA-01',
    code: 'PDA-UHF-900',
    name: '南平庭春鹿业巡检移动手持机#01',
    category: 'PDA设备' as const,
    baseName: '南平庭春鹿业',
    houseName: '全场移动巡检区',
    type: '840-960MHz UHF手持触控终端',
    model: 'PDA-Pro-4000mAh',
    status: 'online' as const,
    battery: 88,
    signalStrength: -42,
    firmwareVersion: 'v4.5.2-Android',
    lastActive: '刚刚 (操作员: 张班长)',
    extraData: { readDistance: '室外>10米/室内>22米', os: 'Android 13', barcodeScan: '已开启' },
  },

  // 定位基站（4栋鹿舍各1台 + 后山外围环山6台 = 10台定位基站）
  ...initialBaseStationZones.map((bs, i) => ({
    id: bs.id,
    code: bs.code,
    name: bs.name,
    category: '其他设备' as const,
    baseName: '南平庭春鹿业',
    houseName: bs.zoneType === 'house' ? bs.shortLabel : `后山外围(${bs.shortLabel})`,
    type: bs.zoneType === 'house' ? '鹿舍每小时感知定位基站' : '后山外围环山定位基站',
    model: 'E500-HOST-4G',
    status: 'online' as const,
    battery: 100,
    signalStrength: -48 - (i % 18),
    ip: `4G-LBS-NODE-${i + 1}`,
    firmwareVersion: 'v2.1.0-OTA',
    lastActive: `整点感知 ${bs.lastSyncHour}`,
    extraData: { bleRange: '半径120m', uploadRate: '每小时整点感知同步' },
  })),

  // 通道识读器（1台，部署在鹿舍通往后山的主走道）
  {
    id: 'CHANNEL-01',
    code: 'RFID-PASS-4CH',
    name: '主走道通道识别读卡器 (外出/回栏去重计数)',
    category: '其他设备' as const,
    baseName: '南平庭春鹿业',
    houseName: '鹿舍-后山主走道通道口',
    type: '4路SMA外接天线通道识读器',
    model: 'UHF-Reader-33dBm',
    status: 'online' as const,
    signalStrength: -38,
    ip: '192.168.10.88',
    firmwareVersion: 'v5.2.0',
    lastActive: '实时去重统计中',
    extraData: { maxSpeed: '900 tags/s', distance: '>20m', rfPower: '33dBm' },
  },

  // 耳标代表设备
  ...Array.from({ length: 10 }, (_, i) => {
    const tagStatus: 'online' | 'offline' | 'alert' = i === 5 ? 'alert' : 'online';
    return {
      id: `TAG-DEV-${i + 1}`,
      code: `E501-R1-${String(i + 1).padStart(4, '0')}`,
      name: `皮下测温计步耳标#${i + 1}`,
      category: '耳标设备' as const,
      baseName: '南平庭春鹿业',
      houseName: '1号特级种公鹿舍',
      type: '皮下测温RFID耳标 (±0.1℃)',
      model: 'E501-R1',
      status: tagStatus,
      battery: 95 - i,
      signalStrength: -58,
      firmwareVersion: 'v1.2-BLE',
      lastActive: '5分钟前',
    };
  }),
];

// 传感器与物联数据管理记录
export const initialSensorData: SensorDataRecord[] = [
  { id: 'SD-01', seq: 1, baseName: '南平庭春鹿业', houseName: '1号特级种公鹿舍', deviceCode: 'ENV-BOX-01', deviceName: '1号舍环境中央综合采集箱', deviceType: '环境传感器', temp: 18.5, humidity: 58.2, nh3: 8.2, n2: 78.1, h2s: 1.1, co2: 680, timestamp: '2026-12-02 10:20:10' },
  { id: 'SD-02', seq: 2, baseName: '南平庭春鹿业', houseName: '2号繁育母鹿舍', deviceCode: 'ENV-BOX-02', deviceName: '2号舍环境中央综合采集箱', deviceType: '环境传感器', temp: 19.8, humidity: 62.0, nh3: 11.4, n2: 78.0, h2s: 1.8, co2: 740, timestamp: '2026-12-02 10:20:08' },
  { id: 'SD-03', seq: 3, baseName: '南平庭春鹿业', houseName: '3号优质育成鹿舍', deviceCode: 'ENV-BOX-03', deviceName: '3号舍环境中央综合采集箱', deviceType: '环境传感器', temp: 21.2, humidity: 65.4, nh3: 16.8, n2: 77.9, h2s: 2.9, co2: 890, timestamp: '2026-12-02 10:20:05' },
  { id: 'SD-04', seq: 4, baseName: '南平庭春鹿业', houseName: '4号健康观察与隔离舍', deviceCode: 'ENV-BOX-04', deviceName: '4号舍环境中央综合采集箱', deviceType: '环境传感器', temp: 20.1, humidity: 55.3, nh3: 6.5, n2: 78.2, h2s: 0.8, co2: 620, timestamp: '2026-12-02 10:20:02' },
];

export const initialVideoData: SensorDataRecord[] = initialCameraPoints.map((cam, i) => ({
  id: `VD-${i + 1}`,
  seq: i + 1,
  baseName: '南平庭春鹿业',
  houseName: cam.zone,
  deviceCode: cam.code,
  deviceName: cam.name,
  deviceType: '可视化网络摄像机',
  streamUrl: cam.streamUrl,
  streamFps: cam.fps,
  timestamp: `实时推流中 (${cam.resolution} @${cam.fps}fps)`,
}));

export const initialPdaData: SensorDataRecord[] = [
  {
    id: 'PDA-LOG-01',
    seq: 1,
    baseName: '南平庭春鹿业',
    houseName: '1号特级种公鹿舍',
    deviceCode: 'PDA-UHF-900',
    deviceName: 'PDA手持终端',
    deviceType: 'PDA设备',
    pdaModifyCode: 'MOD-20261202-001',
    pdaChangedData: '扫描耳标[E501-R1-0001]修改体重 85kg→88kg，更新秋季体况备注',
    pdaOperator: '张班长 (工号: 0802)',
    timestamp: '2026-12-02 09:18:22',
  },
  {
    id: 'PDA-LOG-02',
    seq: 2,
    baseName: '南平庭春鹿业',
    houseName: '4号健康观察与隔离舍',
    deviceCode: 'PDA-UHF-900',
    deviceName: 'PDA手持终端',
    deviceType: 'PDA设备',
    pdaModifyCode: 'MOD-20261202-002',
    pdaChangedData: '扫描耳标[E501-R1-0038]更新状态为发热隔离，登记退热用药',
    pdaOperator: '李兽医 (工号: 0806)',
    timestamp: '2026-12-02 10:05:14',
  },
];

export const initialEarTagData: SensorDataRecord[] = [
  { id: 'ETD-01', seq: 1, baseName: '南平庭春鹿业', houseName: '1号特级种公鹿舍', deviceCode: 'E501-R1-0001', deviceName: '测温计步耳标', deviceType: '皮下测温耳标', earTagTemp: 38.6, earTagSteps: 6540, earTagLocation: '1号舍定位基站(BS-H01)', timestamp: '2026-12-02 10:20:15' },
  { id: 'ETD-02', seq: 2, baseName: '南平庭春鹿业', houseName: '2号繁育母鹿舍', deviceCode: 'E501-R1-0060', deviceName: '测温计步耳标', deviceType: '皮下测温耳标', earTagTemp: 39.3, earTagSteps: 11200, earTagLocation: '2号舍定位基站(BS-H02)', timestamp: '2026-12-02 10:20:14' },
  { id: 'ETD-03', seq: 3, baseName: '南平庭春鹿业', houseName: '4号健康观察与隔离舍', deviceCode: 'E501-R1-0038', deviceName: '测温计步耳标', deviceType: '皮下测温耳标', earTagTemp: 40.2, earTagSteps: 980, earTagLocation: '4号舍定位基站(BS-H04)', timestamp: '2026-12-02 10:20:12' },
  { id: 'ETD-04', seq: 4, baseName: '南平庭春鹿业', houseName: '后山放牧外围区', deviceCode: 'E501-R1-0067', deviceName: '测温计步耳标', deviceType: '皮下测温耳标', earTagTemp: 38.7, earTagSteps: 8920, earTagLocation: '后山北脊基站(BS-M03)', timestamp: '2026-12-02 10:00:00' },
];

export const initialOtherData: SensorDataRecord[] = [
  { id: 'OD-01', seq: 1, baseName: '南平庭春鹿业', houseName: '鹿舍-后山主走道通道口', deviceCode: 'RFID-PASS-4CH', deviceName: '通道识别读卡器', deviceType: 'UHF通道读卡器', otherData: '上午时段(08:00-09:00)去重外出68只；傍晚时段(17:00-18:00)去重回栏64只', timestamp: '2026-12-02 10:20:00' },
  { id: 'OD-02', seq: 2, baseName: '南平庭春鹿业', houseName: '1号特级种公鹿舍', deviceCode: 'HOST-4G-BT52-01', deviceName: '1号鹿舍定位基站', deviceType: '定位基站', otherData: '整点(10:00)感知在栏鹿只: 49只, 信号覆盖正常', timestamp: '2026-12-02 10:00:02' },
  { id: 'OD-03', seq: 3, baseName: '南平庭春鹿业', houseName: '后山北脊主峰', deviceCode: 'HOST-4G-BT52-07', deviceName: '后山外围定位基站', deviceType: '定位基站', otherData: '整点(10:00)感知附近鹿只: 4只, 太阳能供电100%', timestamp: '2026-12-02 10:00:04' },
];

// 告警规则引擎初始规则
export const initialAlarmRules: AlarmRule[] = [
  { id: 'R-01', name: '鹿只体温高热早期预警', category: '生理监测', metric: '皮下测温温度', operator: '>', threshold: 39.8, unit: '℃', level: 'CRITICAL', enabled: true, pushChannels: ['APP', 'SMS', 'WECHAT'], notifyRoles: ['驻场兽医', '养殖场长'] },
  { id: 'R-02', name: '鹿只体温过低异常警报', category: '生理监测', metric: '皮下测温温度', operator: '<', threshold: 37.5, unit: '℃', level: 'WARNING', enabled: true, pushChannels: ['APP', 'WECHAT'], notifyRoles: ['驻场兽医'] },
  { id: 'R-03', name: '母鹿疑似发情活动量激增', category: '行为识别', metric: '日累计运动步数', operator: '>', threshold: 10000, unit: '步/日', level: 'WARNING', enabled: true, pushChannels: ['APP', 'WECHAT'], notifyRoles: ['繁育技术员', '养殖班长'] },
  { id: 'R-04', name: '鹿只异常呆立/疾病倦怠', category: '行为识别', metric: '日运动步数', operator: '<', threshold: 1500, unit: '步/日', level: 'WARNING', enabled: true, pushChannels: ['APP'], notifyRoles: ['养殖班长', '驻场兽医'] },
  { id: 'R-05', name: '鹿舍氨气(NH3)超标浓度', category: '环境监测', metric: '氨气浓度', operator: '>', threshold: 15.0, unit: 'ppm', level: 'CRITICAL', enabled: true, pushChannels: ['APP', 'SMS', 'WECHAT'], notifyRoles: ['环控专员', '养殖班长'] },
  { id: 'R-06', name: '鹿舍硫化氢(H2S)警戒', category: '环境监测', metric: '硫化氢浓度', operator: '>', threshold: 2.5, unit: 'ppm', level: 'WARNING', enabled: true, pushChannels: ['APP', 'WECHAT'], notifyRoles: ['环控专员'] },
  { id: 'R-07', name: '鹿舍二氧化碳(CO2)超标', category: '环境监测', metric: 'CO2浓度', operator: '>', threshold: 850, unit: 'ppm', level: 'INFO', enabled: true, pushChannels: ['APP'], notifyRoles: ['环控专员'] },
  { id: 'R-08', name: '电子围栏越界逃逸告警', category: '安全防护', metric: '围栏越界判定', operator: '=', threshold: 1, unit: '次', level: 'CRITICAL', enabled: true, pushChannels: ['APP', 'SMS', 'WECHAT'], notifyRoles: ['全员安防'] },
];

// 初始告警记录
export const initialAlarms: AlarmItem[] = [
  {
    id: 'ALM-20261202-001',
    title: '鹿只体温持续发热(40.2℃)预警',
    level: 'CRITICAL',
    sourceType: '体温异常',
    houseName: '4号健康观察与隔离舍',
    deerTagId: 'E501-R1-0038',
    description: '鹿只[梅花鹿-雄-038]皮下测温已达40.2℃，超警戒阈值39.8℃，连续3个采样周期呈升温趋势，疑似急性肺炎感染。',
    occurredTime: '10:12:30',
    status: 'processing',
    channel: ['APP', 'SMS', 'WECHAT'],
    handler: '李兽医',
    handleTime: '10:15:00',
    handleAction: '已转入隔离特护间，肌注退热消炎针剂，采血样送检',
    handleResult: '体温已回落至39.5℃，持续观察中',
  },
  {
    id: 'ALM-20261202-002',
    title: '3号舍氨气(NH3)浓度达到16.8ppm',
    level: 'CRITICAL',
    sourceType: '环境异常',
    houseName: '3号优质育成鹿舍',
    description: '3号育成舍中央传感器监测到NH3浓度达16.8ppm(阈值15.0ppm)，空气污浊度上升，易诱发呼吸道黏膜充血。',
    occurredTime: '09:58:10',
    status: 'pending',
    channel: ['APP', 'SMS', 'WECHAT'],
  },
  {
    id: 'ALM-20261202-003',
    title: '2号舍繁育母鹿发情行为高发识别',
    level: 'WARNING',
    sourceType: '异常行为',
    houseName: '2号繁育母鹿舍',
    deerTagId: 'E501-R1-0060',
    description: 'AI摄像头CAM-03识别到母鹿[梅花鹿-雌-060]出现频繁爬跨行为，且计步达11200步，发情置信度96.5%。',
    occurredTime: '09:20:05',
    status: 'resolved',
    channel: ['APP', 'WECHAT'],
    handler: '繁育组王组长',
    handleTime: '09:30:12',
    handleAction: '人工复核生殖道黏膜红肿充血，已安排种公鹿[梅花鹿-雄-001]进行本交配种',
    handleResult: '完成初次配种登记，档案已更新',
  },
  {
    id: 'ALM-20261202-004',
    title: '1号舍公鹿激烈顶撞打斗行为预警',
    level: 'WARNING',
    sourceType: '异常行为',
    houseName: '1号特级种公鹿舍',
    deerTagId: 'E501-R1-0008',
    description: 'AI行为识别检测到1号舍两只成年种公鹿发生角部剧烈顶撞持续超45秒，存在茸角损伤与骨折风险。',
    occurredTime: '08:40:22',
    status: 'resolved',
    channel: ['APP'],
    handler: '巡检班张班长',
    handleTime: '08:42:10',
    handleAction: '启动声光驱离装置，养殖员现场分栏隔开',
    handleResult: '两只公鹿已分开，无茸角破损，情绪已平复',
  },
];

// 转舍调群记录
export const initialTransfers: TransferRecord[] = [
  { id: 'TR-20261202-01', tagId: 'E501-R1-0038', deerName: '梅花鹿-雄-038号', fromHouse: '1号特级种公鹿舍', toHouse: '4号健康观察与隔离舍', transferType: '病患隔离', operator: '李兽医', transferTime: '2026-12-02 10:15:00', reason: '体温40.2℃持续发热，转入特护栏隔离治疗', status: '已生效' },
  { id: 'TR-20261202-02', tagId: 'E501-R1-0060', deerName: '梅花鹿-雌-060号', fromHouse: '2号繁育母鹿舍', toHouse: '1号特级种公鹿舍(配种栏)', transferType: '发情配种', operator: '王组长', transferTime: '2026-12-02 09:30:00', reason: '发情行为与步数激增，转入配种专栏', status: '已生效' },
  { id: 'TR-20261202-03', tagId: 'E501-R1-0188', deerName: '马鹿-公-188号', fromHouse: '3号优质育成鹿舍', toHouse: '1号特级种公鹿舍', transferType: '断奶分群', operator: '张班长', transferTime: '2026-12-01 10:20:00', reason: '满18月龄体成熟，转入种公鹿管理群', status: '已生效' },
];

export const MOCK_DEERS = generateInitialDeers();
export const MOCK_HOUSES = initialHouses;
export const MOCK_DEVICES = initialDevices;
export const MOCK_ENV_DATA = initialSensorData;
export const MOCK_VIDEO_DATA = initialVideoData;
export const MOCK_PDA_DATA = initialPdaData;
export const MOCK_TAG_DATA = initialEarTagData;
export const MOCK_OTHER_DATA = initialOtherData;
export const MOCK_ALARMS = initialAlarms;
export const MOCK_ALARM_RULES = initialAlarmRules;
export const MOCK_TRANSFER_RECORDS = initialTransfers;
export const MOCK_CAMERAS = initialCameraPoints;
export const MOCK_QUAD_VIDEO_CONFIG = initialQuadVideoConfig;
export const MOCK_PASSAGE_TIME_CONFIG = initialPassageTimeConfig;
export const MOCK_PASSAGE_LOGS = generateInitialPassageLogs();
export const MOCK_BASE_STATION_ZONES = initialBaseStationZones;
export const MOCK_PDA_MODIFICATIONS = initialPdaModifications;
