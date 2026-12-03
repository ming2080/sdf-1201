import React from 'react';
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
} from '../../types/deer';
import { BasicInfoManager } from './BasicInfoManager';
import { IotDeviceManager, DeviceManagerTabKey } from './IotDeviceManager';
import { EarTagManager } from './EarTagManager';
import { IotDataManager } from './IotDataManager';
import { AlarmManager } from './AlarmManager';

export type ManagementTopNavKey = 'basic' | 'iot-devices' | 'iot-data' | 'alarm';

interface ManagementPlatformProps {
  activeTopNav: ManagementTopNavKey;
  activeSubMenu: string;
  onSelectSubMenu: (key: string) => void;
  deviceManagerTab: DeviceManagerTabKey;
  onChangeDeviceManagerTab: (tab: DeviceManagerTabKey) => void;
  deers: DeerRecord[];
  houses: HouseInfo[];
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
  onBatchAddDeers: (count: number, breed: '梅花鹿' | '马鹿', houseId: string) => void;
  onAddTransfer: (transfer: Omit<TransferRecord, 'id'>) => void;
  onSelectDeer: (deer: DeerRecord) => void;
  onUpdateRule: (rule: AlarmRule) => void;
  onAddAlarm: (alarm: Omit<AlarmItem, 'id'>) => void;
  onResolveAlarm: (alarmId: string, handler: string, action: string, result: string) => void;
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

export const ManagementPlatform: React.FC<ManagementPlatformProps> = ({
  activeTopNav,
  activeSubMenu,
  deviceManagerTab,
  onChangeDeviceManagerTab,
  deers,
  houses,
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
  onAddTransfer,
  onSelectDeer,
  onUpdateRule,
  onAddAlarm,
  onResolveAlarm,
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
  return (
    <div className="w-full text-slate-800 select-none space-y-4">
      {activeTopNav === 'basic' && (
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
          transfers={transfers}
          onAddDeer={onAddDeer}
          onBatchAddDeers={onBatchAddDeers}
          onAddTransfer={onAddTransfer}
          onSelectDeer={onSelectDeer}
        />
      )}

      {activeTopNav === 'iot-devices' && activeSubMenu === 'iot-ear-tags' && (
        <EarTagManager
          devices={devices}
          deers={deers}
          houses={houses}
          onSaveDevice={onSaveDevice}
          onDeleteDevice={onDeleteDevice}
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

      {activeTopNav === 'iot-data' && (
        <IotDataManager
          subTab={
            activeSubMenu === 'iot-video-data'
              ? 'video'
              : activeSubMenu === 'iot-pda-data'
              ? 'pda'
              : activeSubMenu === 'iot-tag-data'
              ? 'tag'
              : activeSubMenu === 'iot-other-data'
              ? 'other'
              : 'env'
          }
          sensorData={sensorData}
          cameras={cameras}
          passageConfig={passageConfig}
          passageLogs={passageLogs}
          baseStations={baseStations}
          pdaModifications={pdaModifications}
          onSimulatePassageRead={onSimulatePassageRead}
        />
      )}

      {activeTopNav === 'alarm' && (
        <AlarmManager
          subTab={
            activeSubMenu === 'alarm-behavior'
              ? 'behavior'
              : activeSubMenu === 'alarm-push'
              ? 'push'
              : activeSubMenu === 'alarm-feedback'
              ? 'feedback'
              : 'rules'
          }
          rules={rules}
          alarms={alarms}
          onUpdateRule={onUpdateRule}
          onAddAlarm={onAddAlarm}
          onResolveAlarm={onResolveAlarm}
        />
      )}
    </div>
  );
};
