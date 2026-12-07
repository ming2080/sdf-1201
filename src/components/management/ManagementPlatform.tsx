import React from 'react';
import {
  DeerRecord,
  HouseInfo,
  HouseArchiveDeerAction,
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
  DeerBreedRecord,
  ElectronicFenceRecord,
} from '../../types/deer';
import { BasicInfoManager } from './BasicInfoManager';
import { DeerBreedManager } from './DeerBreedManager';
import { IotDeviceManager, DeviceManagerTabKey } from './IotDeviceManager';
import { EarTagManager } from './EarTagManager';
import { AlarmManager } from './AlarmManager';
import { ElectronicFenceManager } from './ElectronicFenceManager';

export type ManagementTopNavKey = 'basic' | 'iot-devices' | 'fence' | 'alarm';

interface ManagementPlatformProps {
  activeTopNav: ManagementTopNavKey;
  activeSubMenu: string;
  onSelectSubMenu: (key: string) => void;
  deviceManagerTab: DeviceManagerTabKey;
  onChangeDeviceManagerTab: (tab: DeviceManagerTabKey) => void;
  deers: DeerRecord[];
  houses: HouseInfo[];
  breeds: DeerBreedRecord[];
  fences: ElectronicFenceRecord[];
  devices: DeviceInfo[];
  cameras: CameraPoint[];
  quadConfig: QuadVideoConfig;
  passageConfig: PassageTimeConfig;
  passageLogs: PassageReadRecord[];
  baseStations: BaseStationZone[];
  pdaModifications: PdaModificationRecord[];
  sensorData: {
    env: SensorDataRecord[];
    video: SensorDataRecord[];
    pda: SensorDataRecord[];
    tag: SensorDataRecord[];
    other: SensorDataRecord[];
  };
  alarms: AlarmItem[];
  rules: AlarmRule[];
  transfers: TransferRecord[];
  onAddDeer: (deer: Partial<DeerRecord>) => void;
  onBatchAddDeers: (count: number, breed: '梅花鹿' | '马鹿' | '白鹿', houseId: string) => void;
  onUpdateDeer: (deerId: string, updates: Partial<DeerRecord>) => void;
  onBindEarTag: (deerId: string, earTagId: string) => void;
  onRecycleEarTag: (deerId: string) => void;
  onAddTransfer: (transfer: Omit<TransferRecord, 'id'>) => void;
  onSelectDeer: (deer: DeerRecord) => void;
  onSaveRule: (rule: AlarmRule, isNew: boolean) => void;
  onUpdateRule: (rule: AlarmRule) => void;
  onDeleteRule: (ruleId: string) => void;
  onAddAlarm: (alarm: Omit<AlarmItem, 'id'>) => void;
  onResolveAlarm: (alarmId: string, handler: string, action: string, result: string) => void;
  onMarkFalsePositive: (alarmId: string, handler: string, reason: string) => void;
  onSaveBaseStation: (station: BaseStationZone, isNew: boolean) => void;
  onDeleteBaseStation: (stationId: string) => void;
  onSaveHouse: (house: HouseInfo, isNew: boolean) => void;
  onSaveBreed: (breed: DeerBreedRecord, isNew: boolean) => void;
  onDeleteBreed: (breedId: string) => void;
  onSaveFence: (fence: ElectronicFenceRecord, isNew: boolean) => void;
  onToggleFenceStatus: (fenceId: string) => void;
  onArchiveHouse: (
    houseId: string,
    options: {
      reason: string;
      operator: string;
      deerAction: HouseArchiveDeerAction;
      targetHouseId?: string;
      transferType?: TransferRecord['transferType'];
    }
  ) => void;
  onRestoreHouse: (houseId: string) => void;
  onSaveDevice: (device: DeviceInfo, isNew: boolean) => void;
  onDeleteDevice: (deviceId: string) => void;
  onSaveCamera: (camera: CameraPoint, isNew: boolean) => void;
  onDeleteCamera: (cameraId: string) => void;
  onUpdateQuadConfig: (next: QuadVideoConfig) => void;
  onUpdatePassageConfig: (next: PassageTimeConfig) => void;
  onSimulatePassageRead: (period: 'morning' | 'evening', duplicate?: boolean) => void;
  onGoToCockpit: () => void;
}

export const ManagementPlatform: React.FC<ManagementPlatformProps> = ({
  activeTopNav,
  activeSubMenu,
  deviceManagerTab,
  onChangeDeviceManagerTab,
  deers,
  houses,
  breeds,
  fences,
  devices,
  cameras,
  quadConfig,
  passageConfig,
  passageLogs,
  baseStations,
  pdaModifications,
  sensorData,
  alarms,
  rules,
  transfers,
  onAddDeer,
  onBatchAddDeers,
  onUpdateDeer,
  onBindEarTag,
  onRecycleEarTag,
  onAddTransfer,
  onSelectDeer,
  onSaveRule,
  onUpdateRule,
  onDeleteRule,
  onAddAlarm,
  onResolveAlarm,
  onMarkFalsePositive,
  onSaveBaseStation,
  onDeleteBaseStation,
  onSaveHouse,
  onSaveBreed,
  onDeleteBreed,
  onSaveFence,
  onToggleFenceStatus,
  onArchiveHouse,
  onRestoreHouse,
  onSaveDevice,
  onDeleteDevice,
  onSaveCamera,
  onDeleteCamera,
  onUpdateQuadConfig,
  onUpdatePassageConfig,
  onSimulatePassageRead,
  onGoToCockpit,
}) => {
  return (
    <div className="w-full text-slate-800 select-none space-y-4">
      {activeTopNav === 'basic' && activeSubMenu === 'basic-breed' && (
        <DeerBreedManager
          breeds={breeds}
          onSaveBreed={onSaveBreed}
          onDeleteBreed={onDeleteBreed}
        />
      )}

      {activeTopNav === 'basic' && activeSubMenu !== 'basic-breed' && (
        <BasicInfoManager
          subTab={
            activeSubMenu === 'basic-transfer'
              ? 'transfer'
              : activeSubMenu === 'basic-house'
              ? 'house'
              : 'entry'
          }
          deers={deers}
          houses={houses}
          devices={devices}
          baseStations={baseStations}
          transfers={transfers}
          onAddDeer={onAddDeer}
          onBatchAddDeers={onBatchAddDeers}
          onUpdateDeer={onUpdateDeer}
          onBindEarTag={onBindEarTag}
          onRecycleEarTag={onRecycleEarTag}
          onAddTransfer={onAddTransfer}
          onSelectDeer={onSelectDeer}
          onSaveHouse={onSaveHouse}
          onArchiveHouse={onArchiveHouse}
          onRestoreHouse={onRestoreHouse}
        />
      )}

      {activeTopNav === 'iot-devices' && activeSubMenu === 'iot-ear-tags' && (
        <EarTagManager
          devices={devices}
          deers={deers}
          houses={houses}
          tagSensorData={sensorData.tag}
          pdaModifications={pdaModifications}
          onSaveDevice={onSaveDevice}
          onDeleteDevice={onDeleteDevice}
          onBindEarTag={onBindEarTag}
          onRecycleEarTag={onRecycleEarTag}
          onSelectDeer={onSelectDeer}
        />
      )}

      {activeTopNav === 'iot-devices' && activeSubMenu !== 'iot-ear-tags' && (
        <IotDeviceManager
          activeTab={deviceManagerTab}
          onChangeTab={onChangeDeviceManagerTab}
          devices={devices}
          houses={houses}
          cameras={cameras}
          quadConfig={quadConfig}
          passageConfig={passageConfig}
          passageLogs={passageLogs}
          baseStations={baseStations}
          sensorData={sensorData}
          onSaveBaseStation={onSaveBaseStation}
          onDeleteBaseStation={onDeleteBaseStation}
          onSaveDevice={onSaveDevice}
          onDeleteDevice={onDeleteDevice}
          onSaveCamera={onSaveCamera}
          onDeleteCamera={onDeleteCamera}
          onUpdateQuadConfig={onUpdateQuadConfig}
          onUpdatePassageConfig={onUpdatePassageConfig}
          onSimulatePassageRead={onSimulatePassageRead}
          onGoToCockpit={onGoToCockpit}
        />
      )}

      {activeTopNav === 'fence' && (
        <ElectronicFenceManager
          fences={fences}
          baseStations={baseStations}
          cameras={cameras}
          devices={devices}
          onSaveFence={onSaveFence}
          onToggleFenceStatus={onToggleFenceStatus}
        />
      )}

      {activeTopNav === 'alarm' && (
        <AlarmManager
          subTab={activeSubMenu === 'alarm-feedback' ? 'feedback' : 'rules'}
          rules={rules}
          alarms={alarms}
          houses={houses}
          baseStations={baseStations}
          breeds={breeds}
          deers={deers}
          onSaveRule={onSaveRule}
          onUpdateRule={onUpdateRule}
          onDeleteRule={onDeleteRule}
          onResolveAlarm={onResolveAlarm}
          onMarkFalsePositive={onMarkFalsePositive}
        />
      )}
    </div>
  );
};
