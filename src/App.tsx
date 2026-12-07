/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  MOCK_DEERS,
  MOCK_HOUSES,
  MOCK_DEER_BREEDS,
  MOCK_ELECTRONIC_FENCES,
  MOCK_DEVICES,
  MOCK_ENV_DATA,
  MOCK_VIDEO_DATA,
  MOCK_PDA_DATA,
  MOCK_TAG_DATA,
  MOCK_OTHER_DATA,
  MOCK_ALARMS,
  MOCK_ALARM_RULES,
  MOCK_TRANSFER_RECORDS,
  MOCK_CAMERAS,
  MOCK_QUAD_VIDEO_CONFIG,
  MOCK_PASSAGE_TIME_CONFIG,
  MOCK_PASSAGE_LOGS,
  MOCK_BASE_STATION_ZONES,
  MOCK_PDA_MODIFICATIONS,
} from './data/mockDeerData';
import {
  DeerRecord,
  HouseInfo,
  HouseArchiveDeerAction,
  DeviceInfo,
  AlarmItem,
  AlarmRule,
  TransferRecord,
  CameraPoint,
  QuadVideoConfig,
  PassageTimeConfig,
  PassageReadRecord,
  BaseStationZone,
  PdaModificationRecord,
  DeerBreedRecord,
  ElectronicFenceRecord,
} from './types/deer';
import { TopNavKey } from './components/common/TechHeader';
import { CockpitDashboard, CockpitUserInfo } from './components/dashboard/CockpitDashboard';
import { LoginView } from './components/auth/LoginView';
import { ManagementPlatform, ManagementTopNavKey } from './components/management/ManagementPlatform';
import { DeviceManagerTabKey } from './components/management/IotDeviceManager';
import { MobileAppSimulator } from './components/mobile/MobileAppSimulator';
import { ProductSpecs } from './components/spec/ProductSpecs';
import { SystemLayout } from './components/layout/SystemLayout';
import { Thermometer, Footprints, X, Clock } from 'lucide-react';

const formatDateTimeSeconds = (date: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

export default function App() {
  // 一级顶部导航状态
  const [currentTopNav, setCurrentTopNav] = useState<TopNavKey>('cockpit');
  // 二级子菜单状态
  const [currentSubNav, setCurrentSubNav] = useState<string>('basic-entry');
  // 设备管理页内部标签页状态（仅管理：定位基站、通道读卡器、环境监控设备、视频摄像头）
  const [deviceManagerTab, setDeviceManagerTab] = useState<DeviceManagerTabKey>('base_station');

  // 核心业务数据状态
  const [deers, setDeers] = useState<DeerRecord[]>(MOCK_DEERS);
  const [houses, setHouses] = useState<HouseInfo[]>(MOCK_HOUSES);
  const [breeds, setBreeds] = useState<DeerBreedRecord[]>(MOCK_DEER_BREEDS);
  const [fences, setFences] = useState<ElectronicFenceRecord[]>(MOCK_ELECTRONIC_FENCES);
  const [devices, setDevices] = useState<DeviceInfo[]>(MOCK_DEVICES);
  const [alarms, setAlarms] = useState<AlarmItem[]>(MOCK_ALARMS);
  const [rules, setRules] = useState<AlarmRule[]>(MOCK_ALARM_RULES);
  const [transfers, setTransfers] = useState<TransferRecord[]>(MOCK_TRANSFER_RECORDS);

  // 南平庭春鹿业场景专属全局联动状态
  const [cameras, setCameras] = useState<CameraPoint[]>(MOCK_CAMERAS);
  const [quadConfig, setQuadConfig] = useState<QuadVideoConfig>(MOCK_QUAD_VIDEO_CONFIG);
  const [passageConfig, setPassageConfig] = useState<PassageTimeConfig>(MOCK_PASSAGE_TIME_CONFIG);
  const [passageLogs, setPassageLogs] = useState<PassageReadRecord[]>(MOCK_PASSAGE_LOGS);
  const [baseStations, setBaseStations] = useState<BaseStationZone[]>(MOCK_BASE_STATION_ZONES);
  const [pdaModifications, setPdaModifications] = useState<PdaModificationRecord[]>(
    MOCK_PDA_MODIFICATIONS
  );

  const [sensorData, setSensorData] = useState({
    env: MOCK_ENV_DATA,
    video: MOCK_VIDEO_DATA,
    pda: MOCK_PDA_DATA,
    tag: MOCK_TAG_DATA,
    other: MOCK_OTHER_DATA,
  });

  // 全局交互状态
  const [selectedDeer, setSelectedDeer] = useState<DeerRecord | null>(null);
  const [isQuickAlarmModalOpen, setIsQuickAlarmModalOpen] = useState(false);

  // 登录与账户状态（点击驾驶舱或管理台登录者信息可注销退出系统）
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [loggedOutMessage, setLoggedOutMessage] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<CockpitUserInfo>({
    name: '张工',
    role: '驻场畜牧主管',
    avatarText: '张',
    account: 'zhanggong@tingchun.cn',
    department: '南平庭春鹿业示范基地',
  });

  const handleLogout = () => {
    setSelectedDeer(null);
    setIsQuickAlarmModalOpen(false);
    setLoggedOutMessage(`账号「${currentUser.name}」已安全注销退出系统`);
    setIsLoggedIn(false);
  };

  const handleLoginSuccess = (user: CockpitUserInfo) => {
    setCurrentUser(user);
    setLoggedOutMessage('');
    setCurrentTopNav('cockpit');
    setIsLoggedIn(true);
  };

  // 从其他模块跳转至管理中台子菜单
  const navigateToSubMenu = (menuKey: string) => {
    if (menuKey.startsWith('basic')) {
      setCurrentTopNav('basic');
      setCurrentSubNav(menuKey);
    } else if (menuKey === 'iot-ear-tags' || menuKey === 'iot-tag-devices') {
      setCurrentTopNav('iot-devices');
      setCurrentSubNav('iot-ear-tags');
    } else if (menuKey.includes('-devices') || menuKey === 'iot-device-manage') {
      setCurrentTopNav('iot-devices');
      setCurrentSubNav('iot-device-manage');
      if (menuKey === 'iot-env-devices') setDeviceManagerTab('env');
      else if (menuKey === 'iot-video-devices') setDeviceManagerTab('video');
      else if (menuKey === 'iot-other-devices') setDeviceManagerTab('passage_reader');
      else setDeviceManagerTab('base_station');
    } else if (menuKey === 'iot-tag-data' || menuKey === 'iot-pda-data') {
      setCurrentTopNav('iot-devices');
      setCurrentSubNav('iot-ear-tags');
    } else if (menuKey.includes('-data')) {
      setCurrentTopNav('iot-devices');
      setCurrentSubNav('iot-device-manage');
      if (menuKey === 'iot-env-data') setDeviceManagerTab('env');
      else if (menuKey === 'iot-video-data') setDeviceManagerTab('video');
      else setDeviceManagerTab('passage_reader');
    } else if (menuKey.startsWith('fence')) {
      setCurrentTopNav('fence');
      setCurrentSubNav('fence-definition');
    } else if (menuKey.startsWith('alarm')) {
      setCurrentTopNav('alarm');
      setCurrentSubNav(menuKey === 'alarm-feedback' ? 'alarm-feedback' : 'alarm-rules');
    } else {
      setCurrentSubNav(menuKey);
    }
  };

  // 1. 新增鹿只 (单个)
  const handleAddDeer = (newDeer: Partial<DeerRecord>) => {
    const id = `deer-${Date.now()}`;
    const tagNum = String(deers.length + 1).padStart(4, '0');
    const earTagId = newDeer.earTagId || `E501-R1-${tagNum}`;
    const house =
      houses.find((h) => h.id === newDeer.houseId && !h.archived) ||
      houses.find((h) => !h.archived) ||
      houses[0];

    const fullDeer: DeerRecord = {
      id,
      earTagId,
      name: newDeer.name || `${newDeer.breed || '梅花鹿'}-${tagNum}号`,
      breed: (newDeer.breed as '梅花鹿' | '马鹿' | '白鹿') || '梅花鹿',
      gender: newDeer.gender || '公',
      ageMonths: newDeer.ageMonths || 24,
      weightKg: newDeer.weightKg || 120,
      houseId: house.id,
      houseName: house.name,
      penNo: `${house.name.slice(0, 2)}-A${Math.floor(Math.random() * 8) + 1}`,
      status: 'healthy',
      temperature: 38.6,
      dailySteps: 6200,
      activeHours: 7.5,
      batteryLevel: 98,
      signalDbm: -55,
      lastReportTime: '刚刚',
      posX: 38 + Math.random() * 16,
      posY: 34 + Math.random() * 18,
      inSafeZone: true,
      rfidUid: `RFID-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
      entryDate: formatDateTimeSeconds(new Date()),
      creator: currentUser.name,
      batchNo: `BATCH-2026-${String(Math.floor(Math.random() * 100)).padStart(3, '0')}`,
      healthNote: '入库初检各项生理指标正常',
      estrusScore: 10,
    };

    setDeers((prev) => [fullDeer, ...prev]);
    setHouses((prev) =>
      prev.map((h) => (h.id === house.id ? { ...h, currentCount: h.currentCount + 1 } : h))
    );
  };

  // 2. 批量新增鹿只
  const handleBatchAddDeers = (
    count: number,
    breed: '梅花鹿' | '马鹿' | '白鹿',
    houseId: string
  ) => {
    const safeCount = Math.max(1, Math.min(100, Math.floor(count || 1)));
    const house =
      houses.find((h) => h.id === houseId && !h.archived) ||
      houses.find((h) => !h.archived) ||
      houses[0];
    const newBatch: DeerRecord[] = [];
    const entryTime = formatDateTimeSeconds(new Date());

    for (let i = 0; i < safeCount; i++) {
      const idx = deers.length + i + 1;
      const seqNum = String(idx).padStart(4, '0');

      newBatch.push({
        id: `deer-batch-${Date.now()}-${i}`,
        earTagId: '未绑定',
        name: `${breed}-${seqNum}号`,
        breed,
        gender: i % 2 === 0 ? '公' : '母',
        ageMonths: 18 + Math.floor(Math.random() * 12),
        weightKg:
          breed === '马鹿'
            ? 180 + Math.floor(Math.random() * 40)
            : 110 + Math.floor(Math.random() * 25),
        houseId: house.id,
        houseName: house.name,
        penNo: `${house.name.slice(0, 2)}-B${(i % 8) + 1}`,
        status: 'healthy',
        temperature: Number((38.4 + Math.random() * 0.5).toFixed(1)),
        dailySteps: 5500 + Math.floor(Math.random() * 2000),
        activeHours: 7.0,
        batteryLevel: 95,
        signalDbm: -58,
        lastReportTime: '刚刚',
        posX: 38 + Math.random() * 16,
        posY: 34 + Math.random() * 18,
        inSafeZone: true,
        rfidUid: '',
        entryDate: entryTime,
        creator: currentUser.name,
        batchNo: `BATCH-2026-IMP`,
        healthNote: '批量采购检疫合格',
        estrusScore: 12,
      });
    }

    setDeers((prev) => [...newBatch, ...prev]);
    setHouses((prev) =>
      prev.map((h) => (h.id === house.id ? { ...h, currentCount: h.currentCount + safeCount } : h))
    );
  };

  // 2.5 编辑更新鹿只信息
  const handleUpdateDeer = (deerId: string, updates: Partial<DeerRecord>) => {
    const existing = deers.find((d) => d.id === deerId);
    if (!existing) return;

    const targetHouse = updates.houseId
      ? houses.find((h) => h.id === updates.houseId)
      : undefined;

    const nextDeer: DeerRecord = {
      ...existing,
      ...updates,
      houseName: targetHouse ? targetHouse.name : (updates.houseName ?? existing.houseName),
    };

    setDeers((prev) => prev.map((d) => (d.id === deerId ? nextDeer : d)));
    setSelectedDeer((prev) => (prev && prev.id === deerId ? nextDeer : prev));

    if (updates.houseId && updates.houseId !== existing.houseId) {
      setHouses((prev) =>
        prev.map((h) => {
          if (h.id === existing.houseId) {
            return { ...h, currentCount: Math.max(0, h.currentCount - 1) };
          }
          if (h.id === updates.houseId) {
            return { ...h, currentCount: h.currentCount + 1 };
          }
          return h;
        })
      );
    }
  };

  // 2.6 绑定耳标到指定鹿只（同步耳标设备库绑定关系）
  const handleBindEarTag = (deerId: string, earTagId: string) => {
    const cleanTag = earTagId.trim();
    if (!cleanTag) return;
    const deer = deers.find((d) => d.id === deerId);
    if (!deer) return;

    const oldTagOfDeer = deer.earTagId;
    const nowText = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
    const generatedRfid =
      deer.rfidUid || `RFID-900M-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

    setDeers((prev) =>
      prev.map((d) => {
        if (d.id === deerId) {
          return { ...d, earTagId: cleanTag, rfidUid: generatedRfid };
        }
        // 若该耳标原先绑定在其他鹿只上，自动解除原鹿只绑定
        if (d.earTagId === cleanTag) {
          return { ...d, earTagId: '未绑定', rfidUid: '' };
        }
        return d;
      })
    );
    setSelectedDeer((prev) =>
      prev && prev.id === deerId ? { ...prev, earTagId: cleanTag, rfidUid: generatedRfid } : prev
    );

    setDevices((prev) => {
      const exists = prev.some((dev) => dev.category === '耳标设备' && dev.code === cleanTag);
      const updated = prev.map((dev) => {
        if (dev.category === '耳标设备' && dev.code === cleanTag) {
          return {
            ...dev,
            houseName: deer.houseName,
            status: 'online' as const,
            battery: dev.battery ?? 100,
            lastActive: nowText,
            extraData: { ...dev.extraData, boundDeerId: deer.id },
          };
        }
        // 若该鹿只原先绑定了其他耳标，释放原耳标的绑定记录
        if (
          dev.category === '耳标设备' &&
          oldTagOfDeer &&
          oldTagOfDeer !== '未绑定' &&
          oldTagOfDeer !== cleanTag &&
          dev.code === oldTagOfDeer
        ) {
          const nextExtra = { ...(dev.extraData || {}) };
          delete nextExtra.boundDeerId;
          return { ...dev, lastActive: nowText, extraData: nextExtra };
        }
        return dev;
      });
      if (exists) return updated;

      const newTagDevice: DeviceInfo = {
        id: `TAG-DEV-${Date.now()}`,
        code: cleanTag,
        name: `定位耳标(${cleanTag.slice(-4)})`,
        category: '耳标设备',
        baseName: '南平庭春鹿业',
        houseName: deer.houseName,
        type: '皮下测温RFID耳标 (±0.1℃)',
        model: 'E501-R1',
        status: 'online',
        battery: 100,
        signalStrength: -55,
        firmwareVersion: 'v1.2-BLE',
        lastActive: nowText,
        extraData: { boundDeerId: deer.id },
      };
      return [newTagDevice, ...updated];
    });
  };

  // 2.7 回收鹿只耳标（将鹿只置为未绑定，并释放耳标为待领用状态）
  const handleRecycleEarTag = (deerId: string) => {
    const deer = deers.find((d) => d.id === deerId);
    if (!deer) return;
    const oldTag = deer.earTagId;
    const nowText = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');

    setDeers((prev) =>
      prev.map((d) => (d.id === deerId ? { ...d, earTagId: '未绑定', rfidUid: '' } : d))
    );
    setSelectedDeer((prev) =>
      prev && prev.id === deerId ? { ...prev, earTagId: '未绑定', rfidUid: '' } : prev
    );

    if (oldTag && oldTag !== '未绑定') {
      setDevices((prev) => {
        const exists = prev.some((dev) => dev.category === '耳标设备' && dev.code === oldTag);
        if (exists) {
          return prev.map((dev) => {
            if (dev.category === '耳标设备' && dev.code === oldTag) {
              const nextExtra = { ...(dev.extraData || {}) };
              delete nextExtra.boundDeerId;
              return {
                ...dev,
                status: 'offline' as const,
                lastActive: nowText,
                extraData: nextExtra,
              };
            }
            return dev;
          });
        }
        const recycledDevice: DeviceInfo = {
          id: `TAG-DEV-${Date.now()}`,
          code: oldTag,
          name: `定位耳标(${oldTag.slice(-4)})`,
          category: '耳标设备',
          baseName: '南平庭春鹿业',
          houseName: '耳标耗材库房',
          type: '皮下测温RFID耳标 (±0.1℃)',
          model: 'E501-R1',
          status: 'offline',
          battery: 95,
          signalStrength: -58,
          firmwareVersion: 'v1.2-BLE',
          lastActive: nowText,
        };
        return [recycledDevice, ...prev];
      });
    }
  };

  // 3. 转舍/调群
  const handleAddTransfer = (transfer: Omit<TransferRecord, 'id'>) => {
    const newRecord: TransferRecord = {
      ...transfer,
      id: `TR-${Date.now().toString().slice(-6)}`,
    };

    setTransfers((prev) => [newRecord, ...prev]);

    setDeers((prev) =>
      prev.map((d) => {
        if (d.earTagId === transfer.tagId) {
          const targetHouse = houses.find((h) => h.name === transfer.toHouse);
          return {
            ...d,
            houseId: targetHouse ? targetHouse.id : d.houseId,
            houseName: transfer.toHouse,
          };
        }
        return d;
      })
    );

    setHouses((prev) =>
      prev.map((h) => {
        if (h.name === transfer.fromHouse)
          return { ...h, currentCount: Math.max(0, h.currentCount - 1) };
        if (h.name === transfer.toHouse) return { ...h, currentCount: h.currentCount + 1 };
        return h;
      })
    );
  };

  // 4. 通道识别器模拟过鹿读卡（支持新鹿过门与同耳标重复刷卡，直观演示去重）
  const handleSimulatePassageRead = (period: 'morning' | 'evening', duplicate = false) => {
    const today = new Date().toISOString().split('T')[0];
    const baseTime = period === 'morning' ? passageConfig.morningStart : passageConfig.eveningStart;
    const [hh, mm] = baseTime.split(':').map((n) => Number(n) || 0);
    const offsetMin = Math.min(55, mm + Math.floor(Math.random() * 25) + 2);
    const offsetSec = Math.floor(Math.random() * 59);
    const readTime = `${String(hh).padStart(2, '0')}:${String(offsetMin).padStart(2, '0')}:${String(
      offsetSec
    ).padStart(2, '0')}`;

    let targetDeer: DeerRecord;
    if (duplicate) {
      // 复用已有记录的耳标，演示重复读卡会被系统自动去重
      targetDeer = deers[0];
    } else {
      // 挑选尚未在当前时段读卡记录中出现过的耳标
      const existingTags = new Set(passageLogs.map((l) => l.earTagId));
      const candidate =
        deers.find((d) => !existingTags.has(d.earTagId)) ||
        deers[Math.floor(Math.random() * deers.length)];
      targetDeer = candidate;
    }

    const newLog: PassageReadRecord = {
      id: `PL-SIM-${Date.now()}`,
      earTagId: targetDeer.earTagId,
      deerName: targetDeer.name,
      readTime,
      date: today,
      readerCode: 'RFID-PASS-4CH',
      antennaPort: Math.floor(Math.random() * 4) + 1,
      rssi: -44 - Math.floor(Math.random() * 12),
    };

    setPassageLogs((prev) => [newLog, ...prev]);
  };

  // 5. 定位基站每小时整点感知刷新（模拟鹿群在各鹿舍与后山外围的整点数量微调并同步大屏色块）
  const handleRefreshHourlyStations = () => {
    setBaseStations((prev) => {
      const currentHour = Number((prev[0]?.lastSyncHour || '10:00').split(':')[0]) || 10;
      const nextHour = `${String((currentHour + 1) % 24).padStart(2, '0')}:00`;

      return prev.map((bs) => {
        const delta = Math.floor(Math.random() * 3) - 1; // -1, 0, +1
        const nextCount =
          bs.zoneType === 'house'
            ? Math.max(12, Math.min(bs.capacity || 65, bs.perceivedCount + delta))
            : Math.max(0, Math.min(9, bs.perceivedCount + delta));

        let nextColor: BaseStationZone['statusColor'] = bs.statusColor;
        if (bs.zoneType === 'house') {
          const ratio = nextCount / (bs.capacity || 60);
          nextColor =
            bs.houseId === 'H-04'
              ? 'rose'
              : ratio >= 0.9
              ? 'amber'
              : ratio >= 0.75
              ? 'emerald'
              : 'cyan';
        } else {
          nextColor = nextCount >= 4 ? 'amber' : nextCount > 0 ? 'emerald' : 'cyan';
        }

        return {
          ...bs,
          perceivedCount: nextCount,
          statusColor: nextColor,
          lastSyncHour: nextHour,
        };
      });
    });
  };

  // 6. PDA 扫描修改鹿只档案并回传唯一后台修改编号
  const handleUpdateDeerFromPda = (
    deerId: string,
    updates: Partial<DeerRecord>,
    operator: string
  ): PdaModificationRecord | null => {
    const existing = deers.find((d) => d.id === deerId);
    if (!existing) return null;

    const changes: Array<{ field: string; before: string; after: string }> = [];
    if (updates.name !== undefined && updates.name !== existing.name) {
      changes.push({ field: '鹿只名称', before: existing.name, after: updates.name });
    }
    if (updates.earTagId !== undefined && updates.earTagId !== existing.earTagId) {
      changes.push({ field: '耳标编码', before: existing.earTagId, after: updates.earTagId });
    }
    if (updates.breed !== undefined && updates.breed !== existing.breed) {
      changes.push({ field: '品种类型', before: existing.breed, after: updates.breed });
    }
    if (updates.gender !== undefined && updates.gender !== existing.gender) {
      changes.push({ field: '性别', before: existing.gender, after: updates.gender });
    }
    if (updates.temperature !== undefined && updates.temperature !== existing.temperature) {
      changes.push({
        field: '当前体征(℃)',
        before: `${existing.temperature}℃`,
        after: `${updates.temperature}℃`,
      });
    }
    if (updates.weightKg !== undefined && updates.weightKg !== existing.weightKg) {
      changes.push({
        field: '体重(kg)',
        before: `${existing.weightKg}kg`,
        after: `${updates.weightKg}kg`,
      });
    }
    if (updates.ageMonths !== undefined && updates.ageMonths !== existing.ageMonths) {
      changes.push({
        field: '月龄',
        before: `${existing.ageMonths}个月`,
        after: `${updates.ageMonths}个月`,
      });
    }
    if (updates.houseId !== undefined && updates.houseId !== existing.houseId) {
      changes.push({
        field: '养殖所在圈舍区域',
        before: existing.houseName,
        after: updates.houseName || updates.houseId,
      });
    }
    if (updates.creator !== undefined && updates.creator !== (existing.creator || '')) {
      changes.push({
        field: '建档人',
        before: existing.creator || '无',
        after: updates.creator || '无',
      });
    }
    if (updates.healthNote !== undefined && updates.healthNote !== (existing.healthNote || '')) {
      changes.push({
        field: '健康与巡检备注',
        before: existing.healthNote || '无',
        after: updates.healthNote || '无',
      });
    }

    if (changes.length === 0) return null;

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const dateCompact = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
    const seqStr = String(pdaModifications.length + 1).padStart(3, '0');
    const modifyCode = `MOD-${dateCompact}-${seqStr}`;
    const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
      now.getHours()
    )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    const record: PdaModificationRecord = {
      id: `PMOD-${Date.now()}`,
      modifyCode,
      earTagId: existing.earTagId,
      deerName: updates.name || existing.name,
      operator,
      pdaCode: 'PDA-UHF-900',
      changes,
      timestamp,
      syncStatus: '已同步云端',
    };

    // 同步更新后台鹿只档案
    const targetHouse = updates.houseId
      ? houses.find((h) => h.id === updates.houseId)
      : undefined;
    const nextDeer: DeerRecord = {
      ...existing,
      ...updates,
      houseName: targetHouse ? targetHouse.name : (updates.houseName ?? existing.houseName),
      lastModifyCode: modifyCode,
    };

    setDeers((prev) => prev.map((d) => (d.id === deerId ? nextDeer : d)));
    setSelectedDeer((prev) => (prev && prev.id === deerId ? nextDeer : prev));

    // 如果切换了圈舍，同步更新圈舍计数
    if (updates.houseId && updates.houseId !== existing.houseId) {
      setHouses((prev) =>
        prev.map((h) => {
          if (h.id === existing.houseId)
            return { ...h, currentCount: Math.max(0, h.currentCount - 1) };
          if (h.id === updates.houseId) return { ...h, currentCount: h.currentCount + 1 };
          return h;
        })
      );
    }

    // 写入 PDA 修改回执列表及物联数据台账
    setPdaModifications((prev) => [record, ...prev]);
    setSensorData((prev) => ({
      ...prev,
      pda: [
        {
          id: `PDA-LOG-${Date.now()}`,
          seq: prev.pda.length + 1,
          baseName: '南平庭春鹿业',
          houseName: updates.houseName || existing.houseName,
          deviceCode: 'PDA-UHF-900',
          deviceName: 'PDA手持终端',
          deviceType: 'PDA设备',
          pdaModifyCode: modifyCode,
          pdaChangedData: `扫描耳标[${existing.earTagId}] ${changes
            .map((c) => `${c.field}: ${c.before}→${c.after}`)
            .join('；')}`,
          pdaOperator: operator,
          timestamp,
        },
        ...prev.pda,
      ],
    }));

    return record;
  };

  // 新增或更新告警策略
  const handleSaveRule = (rule: AlarmRule, isNew: boolean) => {
    setRules((prev) =>
      isNew ? [rule, ...prev] : prev.map((r) => (r.id === rule.id ? rule : r))
    );
  };

  // 更新告警策略
  const handleUpdateRule = (updatedRule: AlarmRule) => {
    setRules((prev) => prev.map((r) => (r.id === updatedRule.id ? updatedRule : r)));
  };

  // 删除告警策略
  const handleDeleteRule = (ruleId: string) => {
    setRules((prev) => prev.filter((r) => r.id !== ruleId));
  };

  // 新增告警
  const handleAddAlarm = (newAlarm: Omit<AlarmItem, 'id'>) => {
    const id = `ALM-${Date.now().toString().slice(-5)}`;
    setAlarms((prev) => [{ ...newAlarm, id }, ...prev]);
  };

  // 处理告警闭环
  const handleResolveAlarm = (
    alarmId: string,
    handler?: string,
    action?: string,
    result?: string
  ) => {
    setAlarms((prev) =>
      prev.map((a) => {
        if (a.id === alarmId) {
          return {
            ...a,
            status: 'resolved',
            handler: handler || '驻场值班员',
            handleAction: action || '已到场核验处理完毕',
            handleResult: result || '指标已平稳恢复正常，解除警报',
            handleTime: formatDateTimeSeconds(new Date()),
          };
        }
        return a;
      })
    );
  };

  // 标记告警为误报
  const handleMarkFalsePositive = (alarmId: string, handler?: string, reason?: string) => {
    setAlarms((prev) =>
      prev.map((a) => {
        if (a.id === alarmId) {
          return {
            ...a,
            status: 'false_positive',
            handler: handler || currentUser.name,
            falsePositiveReason: reason || '经现场复核确认属于误报，已解除警报',
            handleTime: formatDateTimeSeconds(new Date()),
          };
        }
        return a;
      })
    );
  };

  // 设备、基站与摄像头统一增删改查处理器（同步大屏地图与四宫格配置）
  const handleSaveBaseStation = (station: BaseStationZone, isNew: boolean) => {
    setBaseStations((prev) =>
      isNew ? [station, ...prev] : prev.map((bs) => (bs.id === station.id ? station : bs))
    );
  };

  const handleSaveBreed = (breed: DeerBreedRecord, isNew: boolean) => {
    setBreeds((prev) =>
      isNew ? [breed, ...prev] : prev.map((b) => (b.id === breed.id ? breed : b))
    );
  };

  const handleDeleteBreed = (breedId: string) => {
    setBreeds((prev) => prev.filter((b) => b.id !== breedId));
  };

  const handleSaveFence = (fence: ElectronicFenceRecord, isNew: boolean) => {
    setFences((prev) =>
      isNew ? [fence, ...prev] : prev.map((item) => (item.id === fence.id ? fence : item))
    );
  };

  const handleToggleFenceStatus = (fenceId: string) => {
    setFences((prev) =>
      prev.map((item) => (item.id === fenceId ? { ...item, enabled: !item.enabled } : item))
    );
  };

  const handleDeleteBaseStation = (stationId: string) => {
    setBaseStations((prev) => prev.filter((bs) => bs.id !== stationId));
  };

  const handleSaveDevice = (device: DeviceInfo, isNew: boolean) => {
    setDevices((prev) =>
      isNew ? [device, ...prev] : prev.map((d) => (d.id === device.id ? device : d))
    );
  };

  const handleDeleteDevice = (deviceId: string) => {
    setDevices((prev) => prev.filter((d) => d.id !== deviceId));
  };

  const handleSaveCamera = (camera: CameraPoint, isNew: boolean) => {
    setCameras((prev) =>
      isNew ? [camera, ...prev] : prev.map((c) => (c.id === camera.id ? camera : c))
    );
  };

  const handleDeleteCamera = (cameraId: string) => {
    setCameras((prev) => {
      const nextList = prev.filter((c) => c.id !== cameraId);
      const fallbackId = nextList[0]?.id || '';
      if (fallbackId) {
        setQuadConfig((q) => ({
          ...q,
          cameraIds: q.cameraIds.map((id) => (id === cameraId ? fallbackId : id)) as [
            string,
            string,
            string,
            string
          ],
        }));
      }
      return nextList;
    });
  };

  // 鹿舍新增、修改、归档与恢复启用处理器
  const handleSaveHouse = (house: HouseInfo, isNew: boolean) => {
    if (isNew) {
      setHouses((prev) => [...prev, { ...house, archived: false }]);
      return;
    }

    const existing = houses.find((h) => h.id === house.id);
    setHouses((prev) => prev.map((h) => (h.id === house.id ? { ...h, ...house } : h)));

    if (existing && existing.name !== house.name) {
      setDeers((prev) =>
        prev.map((d) => (d.houseId === house.id ? { ...d, houseName: house.name } : d))
      );
      setSelectedDeer((prev) =>
        prev && prev.houseId === house.id ? { ...prev, houseName: house.name } : prev
      );
      setDevices((prev) =>
        prev.map((dev) =>
          dev.houseName === existing.name ? { ...dev, houseName: house.name } : dev
        )
      );
    }
  };

  const handleArchiveHouse = (
    houseId: string,
    options: {
      reason: string;
      operator: string;
      deerAction: HouseArchiveDeerAction;
      targetHouseId?: string;
      transferType?: TransferRecord['transferType'];
    }
  ) => {
    const sourceHouse = houses.find((h) => h.id === houseId);
    if (!sourceHouse || sourceHouse.archived) return;

    const linkedDeers = deers.filter((d) => d.houseId === houseId);
    const nowStr = formatDateTimeSeconds(new Date());
    const cleanReason = options.reason.trim() || '鹿舍常规归档';
    const cleanOperator = options.operator.trim() || currentUser.name;

    if (linkedDeers.length > 0 && options.deerAction === 'transfer_target' && options.targetHouseId) {
      const targetHouse = houses.find(
        (h) => h.id === options.targetHouseId && !h.archived && h.id !== houseId
      );
      if (!targetHouse) return;

      const transferType = options.transferType || '常规调群';
      const newTransfers: TransferRecord[] = linkedDeers.map((d, idx) => ({
        id: `TR-${Date.now().toString().slice(-6)}-${String(idx + 1).padStart(2, '0')}`,
        tagId: d.earTagId,
        deerName: d.name,
        fromHouse: sourceHouse.name,
        toHouse: targetHouse.name,
        transferType,
        operator: cleanOperator,
        transferTime: nowStr,
        reason: `【鹿舍归档迁移】${cleanReason}`,
        status: '已生效',
      }));

      setTransfers((prev) => [...newTransfers, ...prev]);
      setDeers((prev) =>
        prev.map((d) =>
          d.houseId === houseId
            ? { ...d, houseId: targetHouse.id, houseName: targetHouse.name }
            : d
        )
      );
      setSelectedDeer((prev) =>
        prev && prev.houseId === houseId
          ? { ...prev, houseId: targetHouse.id, houseName: targetHouse.name }
          : prev
      );
      setHouses((prev) =>
        prev.map((h) => {
          if (h.id === houseId) {
            return {
              ...h,
              currentCount: 0,
              archived: true,
              archivedAt: nowStr,
              archiveReason: cleanReason,
              archiveOperator: cleanOperator,
              archiveDeerAction: 'transfer_target',
              archiveTargetHouseName: targetHouse.name,
              archiveHandledCount: linkedDeers.length,
            };
          }
          if (h.id === targetHouse.id) {
            return {
              ...h,
              currentCount: h.currentCount + linkedDeers.length,
            };
          }
          return h;
        })
      );
      return;
    }

    if (linkedDeers.length > 0 && options.deerAction === 'unassign') {
      setDeers((prev) =>
        prev.map((d) =>
          d.houseId === houseId
            ? {
                ...d,
                houseId: 'UNASSIGNED',
                houseName: '待分群/已出栏暂存',
                penNo: '待分配',
              }
            : d
        )
      );
      setSelectedDeer((prev) =>
        prev && prev.houseId === houseId
          ? {
              ...prev,
              houseId: 'UNASSIGNED',
              houseName: '待分群/已出栏暂存',
              penNo: '待分配',
            }
          : prev
      );
      setHouses((prev) =>
        prev.map((h) =>
          h.id === houseId
            ? {
                ...h,
                currentCount: 0,
                archived: true,
                archivedAt: nowStr,
                archiveReason: cleanReason,
                archiveOperator: cleanOperator,
                archiveDeerAction: 'unassign',
                archiveTargetHouseName: '待分群/已出栏暂存',
                archiveHandledCount: linkedDeers.length,
              }
            : h
        )
      );
      return;
    }

    // 保留原鹿舍历史关联（只读）或空舍直接归档
    setHouses((prev) =>
      prev.map((h) =>
        h.id === houseId
          ? {
              ...h,
              archived: true,
              archivedAt: nowStr,
              archiveReason: cleanReason,
              archiveOperator: cleanOperator,
              archiveDeerAction: linkedDeers.length > 0 ? 'keep_readonly' : undefined,
              archiveTargetHouseName: undefined,
              archiveHandledCount: linkedDeers.length,
            }
          : h
      )
    );
  };

  const handleRestoreHouse = (houseId: string) => {
    const actualCount = deers.filter((d) => d.houseId === houseId).length;
    setHouses((prev) =>
      prev.map((h) =>
        h.id === houseId
          ? {
              ...h,
              archived: false,
              currentCount: actualCount,
              archivedAt: undefined,
              archiveReason: undefined,
              archiveOperator: undefined,
              archiveDeerAction: undefined,
              archiveTargetHouseName: undefined,
              archiveHandledCount: undefined,
            }
          : h
      )
    );
  };

  const pendingAlarms = alarms.filter(
    (a) => a.status !== 'resolved' && a.status !== 'false_positive'
  );

  const isManagementSection =
    currentTopNav === 'basic' ||
    currentTopNav === 'iot-devices' ||
    currentTopNav === 'fence' ||
    currentTopNav === 'alarm';

  const handleUnifiedNavigate = (topKey: TopNavKey, subKey?: string) => {
    setCurrentTopNav(topKey);
    if (subKey) {
      setCurrentSubNav(subKey);
    } else {
      if (topKey === 'basic' && !currentSubNav.startsWith('basic')) {
        setCurrentSubNav('basic-entry');
      } else if (
        topKey === 'iot-devices' &&
        currentSubNav !== 'iot-device-manage' &&
        currentSubNav !== 'iot-ear-tags'
      ) {
        setCurrentSubNav('iot-device-manage');
      } else if (topKey === 'fence' && !currentSubNav.startsWith('fence')) {
        setCurrentSubNav('fence-definition');
      } else if (
        topKey === 'alarm' &&
        currentSubNav !== 'alarm-rules' &&
        currentSubNav !== 'alarm-feedback'
      ) {
        setCurrentSubNav('alarm-rules');
      }
    }
  };

  if (!isLoggedIn) {
    return (
      <LoginView
        loggedOutMessage={loggedOutMessage}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#eef4f0] text-slate-800 flex flex-col font-sans selection:bg-emerald-600 selection:text-white">
      {currentTopNav === 'cockpit' ? (
        <CockpitDashboard
          deers={deers}
          houses={houses}
          devices={devices}
          alarms={alarms}
          cameras={cameras}
          quadConfig={quadConfig}
          passageConfig={passageConfig}
          passageLogs={passageLogs}
          baseStations={baseStations}
          onSelectDeer={setSelectedDeer}
          selectedDeer={selectedDeer}
          onUpdateQuadConfig={setQuadConfig}
          onSimulatePassageRead={handleSimulatePassageRead}
          onRefreshHourlyStations={handleRefreshHourlyStations}
          onNavigateToManagement={navigateToSubMenu}
          onNavigateToMobilePda={() => handleUnifiedNavigate('mobile')}
          onResolveAlarm={(id) =>
            handleResolveAlarm(
              id,
              '大屏值班调度员',
              '已通过大屏调度派驻兽医现场核实',
              '已完成现场处置，状态恢复'
            )
          }
          onOpenAlarmQuickModal={() => setIsQuickAlarmModalOpen(true)}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      ) : (
        <SystemLayout
          currentTopNav={currentTopNav}
          currentSubNav={currentSubNav}
          onNavigate={handleUnifiedNavigate}
          pendingAlarmCount={pendingAlarms.length}
          onOpenAlarmModal={() => setIsQuickAlarmModalOpen(true)}
          currentUser={currentUser}
          onLogout={handleLogout}
        >
          {isManagementSection && (
            <ManagementPlatform
              activeTopNav={currentTopNav as ManagementTopNavKey}
              activeSubMenu={currentSubNav}
              onSelectSubMenu={setCurrentSubNav}
              deviceManagerTab={deviceManagerTab}
              onChangeDeviceManagerTab={setDeviceManagerTab}
              deers={deers}
              houses={houses}
              breeds={breeds}
              fences={fences}
              devices={devices}
              cameras={cameras}
              quadConfig={quadConfig}
              passageConfig={passageConfig}
              passageLogs={passageLogs}
              baseStations={baseStations}
              pdaModifications={pdaModifications}
              sensorData={sensorData}
              alarms={alarms}
              rules={rules}
              transfers={transfers}
              onAddDeer={handleAddDeer}
              onBatchAddDeers={handleBatchAddDeers}
              onUpdateDeer={handleUpdateDeer}
              onBindEarTag={handleBindEarTag}
              onRecycleEarTag={handleRecycleEarTag}
              onAddTransfer={handleAddTransfer}
              onSelectDeer={setSelectedDeer}
              onSaveRule={handleSaveRule}
              onUpdateRule={handleUpdateRule}
              onDeleteRule={handleDeleteRule}
              onAddAlarm={handleAddAlarm}
              onResolveAlarm={(id, handler, action, res) =>
                handleResolveAlarm(id, handler, action, res)
              }
              onMarkFalsePositive={(id, handler, reason) =>
                handleMarkFalsePositive(id, handler, reason)
              }
              onSaveBaseStation={handleSaveBaseStation}
              onDeleteBaseStation={handleDeleteBaseStation}
              onSaveHouse={handleSaveHouse}
              onSaveBreed={handleSaveBreed}
              onDeleteBreed={handleDeleteBreed}
              onSaveFence={handleSaveFence}
              onToggleFenceStatus={handleToggleFenceStatus}
              onArchiveHouse={handleArchiveHouse}
              onRestoreHouse={handleRestoreHouse}
              onSaveDevice={handleSaveDevice}
              onDeleteDevice={handleDeleteDevice}
              onSaveCamera={handleSaveCamera}
              onDeleteCamera={handleDeleteCamera}
              onUpdateQuadConfig={setQuadConfig}
              onUpdatePassageConfig={setPassageConfig}
              onSimulatePassageRead={handleSimulatePassageRead}
              onGoToCockpit={() => setCurrentTopNav('cockpit')}
            />
          )}

          {currentTopNav === 'mobile' && (
            <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-4 md:p-6">
              <MobileAppSimulator
                deers={deers}
                alarms={alarms}
                houses={houses}
                onResolveAlarm={(id, h, a, r) => handleResolveAlarm(id, h, a, r)}
                onInitiateTransfer={(deer) => {
                  setSelectedDeer(deer);
                  handleUnifiedNavigate('basic', 'basic-transfer');
                }}
                onUpdateDeerFromPda={handleUpdateDeerFromPda}
                onGoToDeerArchive={() => handleUnifiedNavigate('basic', 'basic-entry')}
              />
            </div>
          )}

          {currentTopNav === 'specs' && (
            <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-6">
              <ProductSpecs />
            </div>
          )}
        </SystemLayout>
      )}

      {/* 鹿只详情弹窗 (后台查看电子档案) */}
      {currentTopNav !== 'cockpit' && selectedDeer && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedDeer(null)}
        >
          <div
            className="bg-white border border-slate-200/80 rounded-2xl max-w-2xl w-full p-6 text-slate-800 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {selectedDeer.name} · 电子全生命周期档案
                </h3>
                <p className="text-xs font-mono text-slate-500 mt-0.5">
                  耳标编码: {selectedDeer.earTagId}
                </p>
              </div>
              <button
                onClick={() => setSelectedDeer(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center font-mono tabular-nums">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="text-xs text-slate-500 font-sans flex items-center justify-center gap-1">
                  <Thermometer className="w-3.5 h-3.5 text-rose-500" /> 当前体征
                </div>
                <div
                  className={`text-xl font-bold mt-1 ${
                    selectedDeer.temperature >= 39.8 ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {selectedDeer.temperature} ℃
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="text-xs text-slate-500 font-sans flex items-center justify-center gap-1">
                  <Footprints className="w-3.5 h-3.5 text-emerald-600" /> 今日运动计步
                </div>
                <div className="text-xl font-bold text-slate-900 mt-1">
                  {(selectedDeer.dailySteps ?? 0).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400">品种类型:</span> {selectedDeer.breed} ({selectedDeer.gender})
                </div>
                <div>
                  <span className="text-slate-400">养殖所在圈舍区域:</span>{' '}
                  <strong className="text-emerald-700">
                    {selectedDeer.houseName}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400">建档时间:</span>{' '}
                  <span className="font-mono">{selectedDeer.entryDate}</span>
                </div>
                <div>
                  <span className="text-slate-400">建档人:</span> {selectedDeer.creator || '王建国'}
                </div>
                <div>
                  <span className="text-slate-400">月龄:</span> {selectedDeer.ageMonths} 个月
                </div>
                <div>
                  <span className="text-slate-400">体重:</span> {selectedDeer.weightKg} kg
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200/70">
                <span className="text-slate-400">健康与巡检备注:</span> {selectedDeer.healthNote || '正常'}
              </div>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-600" /> PDA 修改回执记录
              </h4>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs space-y-1.5">
                {pdaModifications.filter((m) => m.earTagId === selectedDeer.earTagId).length > 0 ? (
                  pdaModifications
                    .filter((m) => m.earTagId === selectedDeer.earTagId)
                    .map((m) => (
                      <div key={m.id} className="flex justify-between items-center">
                        <span>
                          <strong className="font-mono text-emerald-700 mr-2">{m.modifyCode}</strong>
                          {m.changes.map((c) => `${c.field}→${c.after}`).join('，')}
                        </span>
                        <span className="text-slate-400 font-mono">{m.timestamp}</span>
                      </div>
                    ))
                ) : (
                  <div className="text-slate-500">暂无 PDA 现场修改记录，可前往「PDA终端」扫描该耳标编辑。</div>
                )}
              </div>
            </div>

            <div className="pt-2 flex justify-end space-x-2">
              <button
                onClick={() => {
                  setSelectedDeer(null);
                  handleUnifiedNavigate('mobile');
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                前往PDA终端扫描编辑
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 快捷待办预警弹窗 */}
      {isQuickAlarmModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setIsQuickAlarmModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200/80 rounded-2xl max-w-xl w-full p-5 text-slate-800 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                当前未处置告警 ({pendingAlarms.length} 项)
              </h3>
              <button
                onClick={() => setIsQuickAlarmModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {pendingAlarms.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">当前所有告警均已完成闭环处置</div>
              ) : (
                pendingAlarms.map((alm) => (
                  <div
                    key={alm.id}
                    className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5 text-xs"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-rose-600">{alm.title}</span>
                      <span className="text-xs text-slate-400 font-mono">{alm.occurredTime}</span>
                    </div>
                    <p className="text-xs text-slate-600">{alm.description}</p>
                    <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                      <span className="text-emerald-700 font-medium text-xs">{alm.houseName}</span>
                      <button
                        onClick={() => {
                          handleResolveAlarm(
                            alm.id,
                            '大屏值班调度员',
                            '已指派专人现场处置',
                            '处置完毕'
                          );
                          setIsQuickAlarmModalOpen(false);
                        }}
                        className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                      >
                        一键接单闭环
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
