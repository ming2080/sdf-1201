import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BaseStationZone, CameraPoint, DeerRecord } from '../../types/deer';

export interface ProjectedPin {
  key: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface ThreeCameraPreset {
  id: string;
  targetPct: { x: number; y: number };
  distance?: number;
  polarAngle?: number;
  azimuthAngle?: number;
  nonce: number;
}

interface DeerFarm3DSceneProps {
  baseStations: BaseStationZone[];
  cameras: CameraPoint[];
  deers: DeerRecord[];
  showDeerLayer: boolean;
  showRegionLayer: boolean;
  isPlayingTrack: boolean;
  trackProgress: number;
  cameraPreset: ThreeCameraPreset | null;
  onProjectedUpdate: (positions: Record<string, ProjectedPin>) => void;
  onCanvasBackgroundClick: () => void;
}

/**
 * 将业务地图百分比坐标 (0-100) 映射至 Three.js 三维世界平面坐标
 */
export function mapPercentToWorldXZ(xPct: number, yPct: number): [number, number] {
  const wx = (xPct - 50) * 1.16;
  const wz = (yPct - 46) * 0.98;
  return [wx, wz];
}

/**
 * 连续地形高度函数：中心场区与道路保持平坦，北侧后山与东西两侧坡地平滑隆起
 */
export function getTerrainHeight(wx: number, wz: number): number {
  // 中心平坦场区包络（鹿舍庭院 + 通道 + 前门场地）
  const farmDistX = Math.max(0, Math.abs(wx) - 24);
  const farmDistZ = wz < -20 ? -20 - wz : wz > 26 ? wz - 26 : 0;
  const flatBlend = Math.min(1, Math.hypot(farmDistX * 0.08, farmDistZ * 0.075));

  // 北侧后山抬升
  const northSlope = wz < -18 ? Math.pow((-18 - wz) / 28, 1.35) * 11.5 : 0;
  // 东西山丘柔和起伏
  const hillNoise =
    Math.sin(wx * 0.085 + 0.4) * Math.cos(wz * 0.09 - 0.2) * 2.2 +
    Math.sin(wx * 0.17 - wz * 0.12) * 0.85;

  // 南侧国道附近压平
  const roadSuppress = wz > 22 ? Math.max(0.08, 1 - (wz - 22) / 16) : 1;

  return Math.max(0, (northSlope + Math.max(0, hillNoise) * 2.1) * flatBlend * roadSuppress);
}

const SOFTWARE_GL_REGEX = /swiftshader|llvmpipe|softpipe|mesa|microsoft basic render|lavapipe|vmware/i;

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (SOFTWARE_GL_REGEX.test(rendererStr)) return true;
    }
    const baseRenderer = String(gl.getParameter(gl.RENDERER) || '');
    return SOFTWARE_GL_REGEX.test(baseRenderer);
  } catch {
    return false;
  }
}

/**
 * 构建带屋脊与檐口的标准化养殖舍建筑
 */
function createBarnGroup(opts: {
  width: number;
  depth: number;
  wallHeight: number;
  roofHeight: number;
  wallMat: THREE.Material;
  roofMat: THREE.Material;
  trimMat: THREE.Material;
  windowMat: THREE.Material;
  ridgeAlongZ?: boolean;
}): THREE.Group {
  const group = new THREE.Group();
  const { width, depth, wallHeight, roofHeight, wallMat, roofMat, trimMat, windowMat, ridgeAlongZ } = opts;

  // 台基底座
  const plinthGeo = new THREE.BoxGeometry(width + 0.6, 0.35, depth + 0.6);
  const plinth = new THREE.Mesh(plinthGeo, trimMat);
  plinth.position.y = 0.175;
  plinth.receiveShadow = true;
  group.add(plinth);

  // 主体墙身
  const wallGeo = new THREE.BoxGeometry(width, wallHeight, depth);
  const wall = new THREE.Mesh(wallGeo, wallMat);
  wall.position.y = 0.35 + wallHeight / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);

  // 窗户条带（前后立面）
  const winCount = Math.max(2, Math.floor(width / 3.4));
  const winGeo = new THREE.BoxGeometry(1.1, 0.75, 0.12);
  for (let i = 0; i < winCount; i++) {
    const offset = -width / 2 + (width / (winCount + 1)) * (i + 1);
    const wFront = new THREE.Mesh(winGeo, windowMat);
    wFront.position.set(offset, 0.35 + wallHeight * 0.58, depth / 2 + 0.04);
    group.add(wFront);

    const wBack = new THREE.Mesh(winGeo, windowMat);
    wBack.position.set(offset, 0.35 + wallHeight * 0.58, -depth / 2 - 0.04);
    group.add(wBack);
  }

  // 双坡人字形屋顶（使用 ExtrudeGeometry 挤出精准三角山墙屋盖）
  const span = ridgeAlongZ ? width + 0.9 : depth + 0.9;
  const runLen = ridgeAlongZ ? depth + 0.8 : width + 0.8;
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-span / 2, 0);
  roofShape.lineTo(0, roofHeight);
  roofShape.lineTo(span / 2, 0);
  roofShape.lineTo(span / 2 - 0.25, -0.18);
  roofShape.lineTo(0, roofHeight - 0.28);
  roofShape.lineTo(-span / 2 + 0.25, -0.18);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: runLen,
    bevelEnabled: false,
  });
  roofGeo.translate(0, 0, -runLen / 2);

  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  if (!ridgeAlongZ) {
    roofMesh.rotation.y = Math.PI / 2;
  }
  roofMesh.position.y = 0.32 + wallHeight;
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // 屋脊压条
  const ridgeGeo = ridgeAlongZ
    ? new THREE.BoxGeometry(0.32, 0.22, runLen + 0.15)
    : new THREE.BoxGeometry(runLen + 0.15, 0.22, 0.32);
  const ridge = new THREE.Mesh(ridgeGeo, trimMat);
  ridge.position.y = 0.32 + wallHeight + roofHeight;
  group.add(ridge);

  // 屋面瓦楞纹理条
  const ribCount = Math.max(4, Math.floor(runLen / 1.5));
  const ribLen = Math.hypot(span / 2, roofHeight);
  const slopeAngle = Math.atan2(roofHeight, span / 2);
  const ribGeo = new THREE.BoxGeometry(0.14, 0.08, ribLen);
  for (let i = 1; i < ribCount; i++) {
    const posAlong = -runLen / 2 + (runLen / ribCount) * i;
    [-1, 1].forEach((side) => {
      const rib = new THREE.Mesh(ribGeo, trimMat);
      if (ridgeAlongZ) {
        rib.position.set((side * span) / 4, 0.34 + wallHeight + roofHeight / 2, posAlong);
        rib.rotation.y = Math.PI / 2;
        rib.rotation.x = side * slopeAngle;
      } else {
        rib.position.set(posAlong, 0.34 + wallHeight + roofHeight / 2, (side * span) / 4);
        rib.rotation.x = -side * slopeAngle;
      }
      group.add(rib);
    });
  }

  return group;
}

/**
 * 构建复合多部件 3D 梅花鹿模型
 */
function createDeerModel(
  coatMat: THREE.Material,
  bellyMat: THREE.Material,
  antlerMat: THREE.Material,
  spotMat: THREE.Material,
  withAntlers: boolean
): THREE.Group {
  const deer = new THREE.Group();

  // 躯干
  const bodyGeo = new THREE.CapsuleGeometry(0.36, 0.85, 6, 10);
  bodyGeo.rotateZ(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, coatMat);
  body.position.set(0, 0.92, 0);
  body.castShadow = true;
  deer.add(body);

  // 腹部浅毛
  const bellyGeo = new THREE.BoxGeometry(0.75, 0.22, 0.44);
  const belly = new THREE.Mesh(bellyGeo, bellyMat);
  belly.position.set(0, 0.72, 0);
  deer.add(belly);

  // 梅花白斑点
  const spotGeo = new THREE.SphereGeometry(0.065, 6, 6);
  [
    [-0.25, 1.08, 0.33],
    [0.05, 1.12, 0.34],
    [0.28, 1.04, 0.31],
    [-0.18, 1.1, -0.33],
    [0.16, 1.08, -0.34],
  ].forEach(([sx, sy, sz]) => {
    const sp = new THREE.Mesh(spotGeo, spotMat);
    sp.position.set(sx, sy, sz);
    sp.scale.set(1, 0.7, 0.4);
    deer.add(sp);
  });

  // 颈部 + 头部支点组（支持吃草抬头动画）
  const headPivot = new THREE.Group();
  headPivot.name = 'headPivot';
  headPivot.position.set(0.48, 1.08, 0);

  const neckGeo = new THREE.CylinderGeometry(0.16, 0.23, 0.62, 8);
  const neck = new THREE.Mesh(neckGeo, coatMat);
  neck.position.set(0.14, 0.24, 0);
  neck.rotation.z = -0.38;
  neck.castShadow = true;
  headPivot.add(neck);

  const headGeo = new THREE.BoxGeometry(0.46, 0.26, 0.28);
  const head = new THREE.Mesh(headGeo, coatMat);
  head.position.set(0.34, 0.56, 0);
  head.rotation.z = -0.15;
  head.castShadow = true;
  headPivot.add(head);

  const muzzleGeo = new THREE.BoxGeometry(0.22, 0.16, 0.18);
  const muzzle = new THREE.Mesh(muzzleGeo, bellyMat);
  muzzle.position.set(0.56, 0.5, 0);
  headPivot.add(muzzle);

  const earGeo = new THREE.ConeGeometry(0.07, 0.22, 6);
  [-0.14, 0.14].forEach((ez) => {
    const ear = new THREE.Mesh(earGeo, coatMat);
    ear.position.set(0.2, 0.73, ez);
    ear.rotation.z = 0.25;
    ear.rotation.x = ez > 0 ? 0.35 : -0.35;
    headPivot.add(ear);
  });

  if (withAntlers) {
    const antlerStemGeo = new THREE.CylinderGeometry(0.025, 0.035, 0.44, 6);
    const antlerTineGeo = new THREE.CylinderGeometry(0.018, 0.024, 0.24, 5);
    [-0.09, 0.09].forEach((az) => {
      const stem = new THREE.Mesh(antlerStemGeo, antlerMat);
      stem.position.set(0.24, 0.88, az);
      stem.rotation.z = 0.22;
      stem.rotation.x = az > 0 ? 0.22 : -0.22;
      headPivot.add(stem);

      const tine = new THREE.Mesh(antlerTineGeo, antlerMat);
      tine.position.set(0.34, 0.94, az * 1.15);
      tine.rotation.z = -0.45;
      headPivot.add(tine);
    });
  }

  deer.add(headPivot);

  // 四肢
  const legGeo = new THREE.CylinderGeometry(0.06, 0.048, 0.72, 6);
  [
    [0.34, 0.36, 0.18],
    [0.34, 0.36, -0.18],
    [-0.36, 0.36, 0.18],
    [-0.36, 0.36, -0.18],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(legGeo, coatMat);
    leg.position.set(lx, ly, lz);
    leg.castShadow = true;
    deer.add(leg);
  });

  return deer;
}

export const DeerFarm3DScene: React.FC<DeerFarm3DSceneProps> = ({
  baseStations,
  cameras,
  deers,
  showDeerLayer,
  showRegionLayer,
  isPlayingTrack,
  trackProgress,
  cameraPreset,
  onProjectedUpdate,
  onCanvasBackgroundClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // 动态同步的 refs（避免重建 WebGL 上下文）
  const propsRef = useRef({
    baseStations,
    cameras,
    deers,
    showDeerLayer,
    showRegionLayer,
    isPlayingTrack,
    trackProgress,
    onProjectedUpdate,
    onCanvasBackgroundClick,
  });
  propsRef.current = {
    baseStations,
    cameras,
    deers,
    showDeerLayer,
    showRegionLayer,
    isPlayingTrack,
    trackProgress,
    onProjectedUpdate,
    onCanvasBackgroundClick,
  };

  // 相机平滑聚焦控制 ref
  const cameraGoalRef = useRef<{
    active: boolean;
    target: THREE.Vector3;
    position: THREE.Vector3;
  }>({
    active: false,
    target: new THREE.Vector3(0, 0, -2),
    position: new THREE.Vector3(0, 56, 48),
  });

  useEffect(() => {
    if (!cameraPreset) return;
    if (cameraPreset.id === 'reset') {
      cameraGoalRef.current = {
        active: true,
        target: new THREE.Vector3(0, 0, -2),
        position: new THREE.Vector3(0, 56, 48),
      };
      return;
    }
    if (cameraPreset.id === 'topdown') {
      cameraGoalRef.current = {
        active: true,
        target: new THREE.Vector3(0, 0, -3),
        position: new THREE.Vector3(0, 72, 16),
      };
      return;
    }
    if (cameraPreset.id === 'mountain') {
      cameraGoalRef.current = {
        active: true,
        target: new THREE.Vector3(0, 4, -26),
        position: new THREE.Vector3(-12, 34, 10),
      };
      return;
    }

    const [wx, wz] = mapPercentToWorldXZ(cameraPreset.targetPct.x, cameraPreset.targetPct.y);
    const wy = getTerrainHeight(wx, wz);
    const dist = cameraPreset.distance ?? 26;
    cameraGoalRef.current = {
      active: true,
      target: new THREE.Vector3(wx, wy + 1.5, wz),
      position: new THREE.Vector3(wx + dist * 0.25, wy + dist * 0.92, wz + dist * 0.88),
    };
  }, [cameraPreset]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    // 1. 初始化 WebGLRenderer（含软件 GL 降级检测）
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareWebGL(gl);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth || 1280, mount.clientHeight || 720);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    // 2. 场景与天空雾效
    const scene = new THREE.Scene();
    const skyHorizonColor = new THREE.Color('#14283d');
    scene.background = skyHorizonColor;
    scene.fog = new THREE.FogExp2('#162c42', 0.0048);

    // PMREM 环境贴图
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();

    // 3. 相机与 OrbitControls
    const width = mount.clientWidth || 1280;
    const height = mount.clientHeight || 720;
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 420);
    camera.position.set(0, 56, 48);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, -2);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 20;
    controls.maxDistance = 118;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.panSpeed = 0.85;
    controls.rotateSpeed = 0.7;
    controls.update();

    // 区分拖拽与背景点击
    let pointerDownPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      cameraGoalRef.current.active = false;
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist < 5) {
        propsRef.current.onCanvasBackgroundClick();
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // WebGL 上下文丢失恢复监听
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // 4. 照明系统（暖阳主光 + 冷天空半球补光）
    const hemiLight = new THREE.HemisphereLight('#9ec7ec', '#223620', 0.92);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fff2da', 1.85);
    sunLight.position.set(36, 58, 32);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 160;
      sunLight.shadow.camera.left = -52;
      sunLight.shadow.camera.right = 52;
      sunLight.shadow.camera.top = 52;
      sunLight.shadow.camera.bottom = -52;
      sunLight.shadow.bias = -0.0008;
    }
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#5eead4', 0.35);
    rimLight.position.set(-40, 22, -45);
    scene.add(rimLight);

    // 资源释放跟踪列表
    const disposables: Array<{ dispose: () => void }> = [envRT, pmrem];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // 5. 构建起伏山地地形（顶点着色混合：林地绿、茶山梯田纹、沙土庭院、硬化环道）
    const terrainW = 152;
    const terrainD = 122;
    const segX = 110;
    const segZ = 90;
    const terrainGeo = track(new THREE.PlaneGeometry(terrainW, terrainD, segX, segZ));
    terrainGeo.rotateX(-Math.PI / 2);

    const posAttr = terrainGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const colForest = new THREE.Color('#3b6226');
    const colDeepForest = new THREE.Color('#274719');
    const colTeaTerrace = new THREE.Color('#4a722d');
    const colYardSand = new THREE.Color('#cfb3a4');
    const colCourtyardGrass = new THREE.Color('#6a8b3d');
    const colTemp = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const vy = getTerrainHeight(vx, vz);
      posAttr.setY(i, vy);

      // 判定是否在中央鹿场沙土坪内（参考图中略带斜角的浅棕沙土平台）
      const inSandPlateau =
        vx > -27.5 &&
        vx < 27.5 &&
        vz > -22 &&
        vz < 25.5 &&
        !(vx > 11 && vz < -10) &&
        !(vx < -14 && vz > 14);

      if (inSandPlateau) {
        // 沙土地略带细腻变化
        const grain = (Math.sin(vx * 0.9) * Math.cos(vz * 0.9)) * 0.03;
        colTemp.copy(colYardSand).offsetHSL(0, 0, grain);
      } else {
        // 后山茶田与森林高度/梯田色带
        const terraceBand = Math.sin(vy * 1.4 + vx * 0.08) * 0.5 + 0.5;
        colTemp.copy(colForest).lerp(colDeepForest, terraceBand * 0.55);
        if (vz < -15 && Math.abs(vx) < 28) {
          colTemp.lerp(colTeaTerrace, 0.45);
        }
        if (vy < 0.8 && Math.abs(vx) < 34) {
          colTemp.lerp(colCourtyardGrass, 0.35);
        }
      }
      colors[i * 3] = colTemp.r;
      colors[i * 3 + 1] = colTemp.g;
      colors[i * 3 + 2] = colTemp.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = track(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.02,
      })
    );
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    // 6. 场内硬化路网、草坪垫块、主走道与南侧322国道
    const roadMat = track(new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.86 }));
    const asphaltMat = track(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.82 }));
    const yellowLineMat = track(new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.55 }));
    const lawnMat = track(new THREE.MeshStandardMaterial({ color: '#6b8c42', roughness: 0.9 }));
    const pathMat = track(new THREE.MeshStandardMaterial({ color: '#dfd0c2', roughness: 0.88 }));

    // 场内草坪地块（参考图中央偏右内院草坪）
    const innerLawnGeo = track(new THREE.BoxGeometry(10.5, 0.08, 12.5));
    const innerLawn = new THREE.Mesh(innerLawnGeo, lawnMat);
    innerLawn.position.set(3.2, 0.05, -0.5);
    innerLawn.receiveShadow = true;
    scene.add(innerLawn);

    // 中心环道与北向主走道
    const ringPathParts: Array<[number, number, number, number]> = [
      [-1.5, -16.8, 28, 1.8], // 北横道
      [-15, -2.5, 1.8, 28],   // 西纵道
      [12.5, -2.5, 1.8, 28],  // 东纵道
      [-1.5, 11.2, 28, 1.8],  // 南横道
      [-4.6, -20.5, 3.0, 9.5], // 通道识别主走道（通往后山）
    ];
    ringPathParts.forEach(([px, pz, pw, pd]) => {
      const geo = track(new THREE.BoxGeometry(pw, 0.09, pd));
      const mesh = new THREE.Mesh(geo, pathMat);
      mesh.position.set(px, 0.055, pz);
      mesh.receiveShadow = true;
      scene.add(mesh);
    });

    // 南大门进场道路与 G322 国道
    const gateRoadGeo = track(new THREE.BoxGeometry(4.2, 0.1, 18));
    const gateRoad = new THREE.Mesh(gateRoadGeo, roadMat);
    gateRoad.position.set(-4.6, 0.06, 20.5);
    gateRoad.receiveShadow = true;
    scene.add(gateRoad);

    const g322Curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-72, 0.14, 33),
      new THREE.Vector3(-25, 0.14, 31.2),
      new THREE.Vector3(20, 0.14, 29.8),
      new THREE.Vector3(72, 0.14, 28),
    ]);
    const g322Geo = track(new THREE.TubeGeometry(g322Curve, 40, 2.2, 4, false));
    g322Geo.scale(1, 0.06, 1);
    const g322Mesh = new THREE.Mesh(g322Geo, asphaltMat);
    g322Mesh.receiveShadow = true;
    scene.add(g322Mesh);

    const g322CenterGeo = track(new THREE.TubeGeometry(g322Curve, 40, 0.14, 4, false));
    g322CenterGeo.scale(1, 0.15, 1);
    const g322Center = new THREE.Mesh(g322CenterGeo, yellowLineMat);
    g322Center.position.y = 0.08;
    scene.add(g322Center);

    // 7. 养殖场标准化建筑群（1-4号鹿舍 + 饲料/办公楼 + 围墙 + 通道识别龙门架）
    const wallMat = track(new THREE.MeshStandardMaterial({ color: '#ddd0c4', roughness: 0.78 }));
    const roofMat = track(new THREE.MeshStandardMaterial({ color: '#5c2622', roughness: 0.65, metalness: 0.12 }));
    const trimMat = track(new THREE.MeshStandardMaterial({ color: '#47342e', roughness: 0.72 }));
    const windowMat = track(new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.3, metalness: 0.45 }));
    const fenceWallMat = track(new THREE.MeshStandardMaterial({ color: '#c4b6a8', roughness: 0.82 }));

    // 1号种公鹿舍（北排左侧）
    const barn1 = createBarnGroup({
      width: 11.2,
      depth: 4.4,
      wallHeight: 2.3,
      roofHeight: 1.5,
      wallMat,
      roofMat,
      trimMat,
      windowMat,
    });
    barn1.position.set(-10.2, 0, -11.5);
    scene.add(barn1);

    // 2号繁育母鹿舍（北排右侧）
    const barn2 = createBarnGroup({
      width: 12.2,
      depth: 4.4,
      wallHeight: 2.3,
      roofHeight: 1.5,
      wallMat,
      roofMat,
      trimMat,
      windowMat,
    });
    barn2.position.set(3.8, 0, -11.5);
    scene.add(barn2);

    // 3号优质育成鹿舍（西侧中排）
    const barn3 = createBarnGroup({
      width: 9.2,
      depth: 4.2,
      wallHeight: 2.2,
      roofHeight: 1.4,
      wallMat,
      roofMat,
      trimMat,
      windowMat,
    });
    barn3.position.set(-9.5, 0, -1.8);
    scene.add(barn3);

    // 4号健康观察与隔离舍（南排左侧带围栏区域）
    const barn4 = createBarnGroup({
      width: 8.6,
      depth: 3.8,
      wallHeight: 2.1,
      roofHeight: 1.35,
      wallMat,
      roofMat,
      trimMat,
      windowMat,
    });
    barn4.position.set(2.5, 0, 5.2);
    scene.add(barn4);

    // 南侧综合办公与饲料库房
    const officeBarn = createBarnGroup({
      width: 9.8,
      depth: 3.8,
      wallHeight: 2.4,
      roofHeight: 1.4,
      wallMat,
      roofMat,
      trimMat,
      windowMat,
    });
    officeBarn.position.set(5.2, 0, 14.5);
    scene.add(officeBarn);

    // 围栏墙体与隔离区分隔矮墙
    const fenceSegments: Array<[number, number, number, number, number]> = [
      [-15.8, -5.0, 0.28, 12.5, 0.9],
      [-4.2, -5.0, 0.28, 12.5, 0.9],
      [10.2, -5.0, 0.28, 12.5, 0.9],
      [-9.5, 4.8, 9.6, 0.28, 0.9],
      [-9.5, 11.0, 9.6, 0.28, 0.9],
      [-14.2, 7.9, 0.28, 6.4, 0.9],
      [-4.8, 7.9, 0.28, 6.4, 0.9],
    ];
    fenceSegments.forEach(([fx, fz, fw, fd, fh]) => {
      const fGeo = track(new THREE.BoxGeometry(fw, fh, fd));
      const fMesh = new THREE.Mesh(fGeo, fenceWallMat);
      fMesh.position.set(fx, fh / 2, fz);
      fMesh.castShadow = true;
      fMesh.receiveShadow = true;
      scene.add(fMesh);
    });

    // 通道识别器龙门架（位于北侧主走道）
    const gantryGroup = new THREE.Group();
    const [gx, gz] = mapPercentToWorldXZ(46, 26.5);
    const gantryMat = track(new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.35, metalness: 0.6 }));
    const gantryScreenMat = track(
      new THREE.MeshStandardMaterial({ color: '#06b6d4', emissive: '#0891b2', emissiveIntensity: 0.7 })
    );
    const pillarGeo = track(new THREE.BoxGeometry(0.28, 3.2, 0.28));
    [-1.4, 1.4].forEach((offsetX) => {
      const p = new THREE.Mesh(pillarGeo, gantryMat);
      p.position.set(offsetX, 1.6, 0);
      p.castShadow = true;
      gantryGroup.add(p);
    });
    const beamGeo = track(new THREE.BoxGeometry(3.2, 0.42, 0.45));
    const beam = new THREE.Mesh(beamGeo, gantryMat);
    beam.position.set(0, 3.2, 0);
    gantryGroup.add(beam);
    const signGeo = track(new THREE.BoxGeometry(2.2, 0.32, 0.5));
    const sign = new THREE.Mesh(signGeo, gantryScreenMat);
    sign.position.set(0, 3.22, 0);
    gantryGroup.add(sign);
    gantryGroup.position.set(gx, getTerrainHeight(gx, gz), gz);
    scene.add(gantryGroup);

    // 8. 实例化松树林（InstancedMesh 树干 + 双层圆锥树冠，呼应参考图满山翠绿林木）
    const treePositions: Array<{ x: number; y: number; z: number; scale: number; shade: number }> = [];
    let seed = 137;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 420; i++) {
      const tx = (rand() - 0.5) * 138;
      const tz = (rand() - 0.5) * 108;

      // 避开中央沙土坪、公路和进场道路
      const inCentralCompound = tx > -28 && tx < 28 && tz > -23 && tz < 25;
      const onG322Road = tz > 26 && tz < 36;
      const onWestRoad = tx < -36 && tx > -43 && tz > 5;
      if (inCentralCompound || onG322Road || onWestRoad) continue;

      const ty = getTerrainHeight(tx, tz);
      treePositions.push({
        x: tx,
        y: ty,
        z: tz,
        scale: 0.72 + rand() * 0.7,
        shade: rand(),
      });
    }

    const trunkGeo = track(new THREE.CylinderGeometry(0.14, 0.22, 1.3, 6));
    const trunkMat = track(new THREE.MeshStandardMaterial({ color: '#4a3525', roughness: 0.9 }));
    const foliageLowerGeo = track(new THREE.ConeGeometry(1.15, 2.5, 7));
    const foliageUpperGeo = track(new THREE.ConeGeometry(0.82, 2.0, 7));
    const foliageMat = track(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }));

    const treeCount = treePositions.length;
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const foliageLowerInst = new THREE.InstancedMesh(foliageLowerGeo, foliageMat, treeCount);
    const foliageUpperInst = new THREE.InstancedMesh(foliageUpperGeo, foliageMat, treeCount);
    if (!isSoftwareGl) {
      foliageLowerInst.castShadow = true;
      foliageUpperInst.castShadow = true;
    }

    const dummy = new THREE.Object3D();
    const treeColor = new THREE.Color();
    treePositions.forEach((tp, idx) => {
      dummy.position.set(tp.x, tp.y + 0.65 * tp.scale, tp.z);
      dummy.rotation.set(0, tp.shade * Math.PI * 2, 0);
      dummy.scale.setScalar(tp.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tp.x, tp.y + 2.0 * tp.scale, tp.z);
      dummy.updateMatrix();
      foliageLowerInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tp.x, tp.y + 3.2 * tp.scale, tp.z);
      dummy.updateMatrix();
      foliageUpperInst.setMatrixAt(idx, dummy.matrix);

      treeColor.setHSL(0.28 + tp.shade * 0.05, 0.56, 0.19 + tp.shade * 0.1);
      foliageLowerInst.setColorAt(idx, treeColor);
      foliageUpperInst.setColorAt(idx, treeColor.clone().offsetHSL(0, 0, 0.05));
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    foliageLowerInst.instanceMatrix.needsUpdate = true;
    foliageUpperInst.instanceMatrix.needsUpdate = true;
    if (foliageLowerInst.instanceColor) foliageLowerInst.instanceColor.needsUpdate = true;
    if (foliageUpperInst.instanceColor) foliageUpperInst.instanceColor.needsUpdate = true;
    scene.add(trunkInst, foliageLowerInst, foliageUpperInst);

    // 9. 区域层：基站半透明覆盖圈 + 4号隔离舍红色立体线框 + 后山边界围栏
    const regionGroup = new THREE.Group();
    scene.add(regionGroup);

    const discGeo = track(new THREE.CircleGeometry(1, 36));
    discGeo.rotateX(-Math.PI / 2);
    const ringGeo = track(new THREE.RingGeometry(0.96, 1.0, 36));
    ringGeo.rotateX(-Math.PI / 2);

    const statusColorHex: Record<BaseStationZone['statusColor'], string> = {
      cyan: '#22d3ee',
      emerald: '#34d399',
      amber: '#fb923c',
      rose: '#fb7185',
    };

    const pulseRings: THREE.Mesh[] = [];
    propsRef.current.baseStations.forEach((bs) => {
      const [bx, bz] = mapPercentToWorldXZ(bs.x, bs.y);
      const by = getTerrainHeight(bx, bz);
      const radius = bs.zoneType === 'mountain' ? 9.5 : 7.6;
      const colorHex = statusColorHex[bs.statusColor];

      const discMat = track(
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      const disc = new THREE.Mesh(discGeo, discMat);
      disc.position.set(bx, by + 0.08, bz);
      disc.scale.setScalar(radius);
      regionGroup.add(disc);

      const borderMat = track(
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        })
      );
      const border = new THREE.Mesh(ringGeo, borderMat);
      border.position.set(bx, by + 0.1, bz);
      border.scale.setScalar(radius);
      regionGroup.add(border);
      pulseRings.push(border);
    });

    // 参考图中的红色3D线框隔离预警框（4号观察隔离舍西侧围栏区）
    const alertBoxGeo = track(new THREE.BoxGeometry(9.4, 3.2, 6.2));
    const alertEdges = track(new THREE.EdgesGeometry(alertBoxGeo));
    const alertLineMat = track(new THREE.LineBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.92 }));
    const alertWireframe = new THREE.LineSegments(alertEdges, alertLineMat);
    alertWireframe.position.set(-9.5, 1.65, 7.9);
    regionGroup.add(alertWireframe);

    // 后山放牧外围电子围栏线
    const mountainFencePts = [
      mapPercentToWorldXZ(22, 27),
      mapPercentToWorldXZ(33, 12),
      mapPercentToWorldXZ(50, 8),
      mapPercentToWorldXZ(68, 13),
      mapPercentToWorldXZ(77, 28),
      mapPercentToWorldXZ(64, 26),
      mapPercentToWorldXZ(46, 24),
      mapPercentToWorldXZ(29, 27),
    ].map(([mx, mz]) => new THREE.Vector3(mx, getTerrainHeight(mx, mz) + 0.35, mz));
    const mountainFenceGeo = track(new THREE.BufferGeometry().setFromPoints(mountainFencePts));
    const mountainFenceMat = track(
      new THREE.LineBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.72 })
    );
    const mountainFenceLine = new THREE.LineLoop(mountainFenceGeo, mountainFenceMat);
    regionGroup.add(mountainFenceLine);

    // 10. 物理 3D 基站立柱与摄像头立杆（接地支撑投影锚点）
    const poleGeo = track(new THREE.CylinderGeometry(0.1, 0.14, 3.6, 8));
    const poleMat = track(new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.65, roughness: 0.35 }));
    const beaconGeo = track(new THREE.SphereGeometry(0.24, 10, 10));
    const bsBeaconMat = track(
      new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#ea580c', emissiveIntensity: 0.7 })
    );
    const camBeaconMat = track(
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.65 })
    );

    const deviceAnchors = new Map<string, THREE.Vector3>();
    propsRef.current.baseStations.forEach((bs) => {
      const [bx, bz] = mapPercentToWorldXZ(bs.x, bs.y);
      const by = getTerrainHeight(bx, bz);
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(bx, by + 1.8, bz);
      scene.add(pole);

      const beacon = new THREE.Mesh(beaconGeo, bsBeaconMat);
      beacon.position.set(bx, by + 3.65, bz);
      scene.add(beacon);

      deviceAnchors.set(`bs:${bs.id}`, new THREE.Vector3(bx, by + 3.9, bz));
    });

    propsRef.current.cameras.forEach((cam) => {
      const [cx, cz] = mapPercentToWorldXZ(cam.x, cam.y);
      const cy = getTerrainHeight(cx, cz);
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(cx, cy + 1.4, cz);
      pole.scale.set(0.75, 0.75, 0.75);
      scene.add(pole);

      const beacon = new THREE.Mesh(beaconGeo, camBeaconMat);
      beacon.position.set(cx, cy + 2.8, cz);
      beacon.scale.setScalar(0.8);
      scene.add(beacon);

      deviceAnchors.set(`cam:${cam.id}`, new THREE.Vector3(cx, cy + 3.1, cz));
    });

    deviceAnchors.set('passage', new THREE.Vector3(gx, getTerrainHeight(gx, gz) + 3.8, gz));

    // 11. 鹿群三维模型组（场内代表 + 后山放牧鹿群，呼应参考图中可爱的立体梅花鹿集群）
    const deerLayerGroup = new THREE.Group();
    scene.add(deerLayerGroup);

    const coatMat = track(new THREE.MeshStandardMaterial({ color: '#b47449', roughness: 0.82 }));
    const bellyMat = track(new THREE.MeshStandardMaterial({ color: '#ead8c5', roughness: 0.85 }));
    const antlerMat = track(new THREE.MeshStandardMaterial({ color: '#d6c3a5', roughness: 0.6 }));
    const spotMat = track(new THREE.MeshStandardMaterial({ color: '#f8efe4', roughness: 0.8 }));

    const animatedDeerNodes: Array<{
      group: THREE.Group;
      basePos: THREE.Vector3;
      phase: number;
      yaw: number;
    }> = [];

    const deerAnchors = new Map<string, THREE.Vector3>();
    const visibleDeers = propsRef.current.deers.slice(0, 14);

    visibleDeers.forEach((d, idx) => {
      const [dx, dz] = mapPercentToWorldXZ(d.posX, d.posY);
      const dy = getTerrainHeight(dx, dz);
      const model = createDeerModel(coatMat, bellyMat, antlerMat, spotMat, d.gender === '公');
      model.scale.setScalar(0.78);
      model.position.set(dx, dy, dz);
      const yaw = (idx * 1.15) % (Math.PI * 2);
      model.rotation.y = yaw;
      deerLayerGroup.add(model);

      animatedDeerNodes.push({
        group: model,
        basePos: new THREE.Vector3(dx, dy, dz),
        phase: idx * 0.9,
        yaw,
      });
      deerAnchors.set(`deer:${d.id}`, new THREE.Vector3(dx, dy + 1.5, dz));
    });

    // 后山放牧点补充2组立体鹿群（对应参考图中后山北脊与东南坡鹿群）
    const mountainHerdSpots: Array<[number, number, boolean, number]> = [
      [48, 12.5, true, 0.3],
      [49.5, 13.6, false, -0.5],
      [46.8, 13.8, false, 0.9],
      [71.5, 29.5, true, 2.2],
      [73.2, 30.8, false, 1.4],
      [70.2, 31.2, false, 2.8],
    ];
    mountainHerdSpots.forEach(([mxPct, myPct, hasAntler, yaw], idx) => {
      const [mx, mz] = mapPercentToWorldXZ(mxPct, myPct);
      const my = getTerrainHeight(mx, mz);
      const model = createDeerModel(coatMat, bellyMat, antlerMat, spotMat, hasAntler);
      model.scale.setScalar(1.02);
      model.position.set(mx, my, mz);
      model.rotation.y = yaw;
      deerLayerGroup.add(model);
      animatedDeerNodes.push({
        group: model,
        basePos: new THREE.Vector3(mx, my, mz),
        phase: idx * 1.3 + 2.0,
        yaw,
      });
    });

    // 12. 放牧轨迹回放三维路径线与移动光球
    const trackCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(...(() => { const [x, z] = mapPercentToWorldXZ(38, 35); return [x, getTerrainHeight(x, z) + 0.45, z] as const; })()),
      new THREE.Vector3(...(() => { const [x, z] = mapPercentToWorldXZ(44, 32); return [x, getTerrainHeight(x, z) + 0.45, z] as const; })()),
      new THREE.Vector3(...(() => { const [x, z] = mapPercentToWorldXZ(46, 26); return [x, getTerrainHeight(x, z) + 0.45, z] as const; })()),
      new THREE.Vector3(...(() => { const [x, z] = mapPercentToWorldXZ(49, 15); return [x, getTerrainHeight(x, z) + 0.45, z] as const; })()),
    ]);
    const trackTubeGeo = track(new THREE.TubeGeometry(trackCurve, 36, 0.22, 6, false));
    const trackTubeMat = track(
      new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.85 })
    );
    const trackMesh = new THREE.Mesh(trackTubeGeo, trackTubeMat);
    trackMesh.visible = false;
    scene.add(trackMesh);

    const trackerGeo = track(new THREE.SphereGeometry(0.55, 12, 12));
    const trackerMat = track(
      new THREE.MeshStandardMaterial({ color: '#34d399', emissive: '#10b981', emissiveIntensity: 1.0 })
    );
    const trackerBall = new THREE.Mesh(trackerGeo, trackerMat);
    trackerBall.visible = false;
    scene.add(trackerBall);

    // ResizeObserver 自适应画布尺寸
    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || 1280;
      const h = mount.clientHeight || 720;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mount);

    // 预分配投影矢量避免每帧 GC
    const projVec = new THREE.Vector3();
    const projectedMap: Record<string, ProjectedPin> = {};

    const projectAnchor = (key: string, worldPos: THREE.Vector3, vw: number, vh: number) => {
      projVec.copy(worldPos).project(camera);
      const visible = projVec.z > -1 && projVec.z < 1;
      projectedMap[key] = {
        key,
        x: (projVec.x * 0.5 + 0.5) * vw,
        y: (-projVec.y * 0.5 + 0.5) * vh,
        visible,
      };
    };

    // 13. 渲染循环（软件 GL 自适应步频调度 + GPU rAF）
    let rafId = 0;
    let disposed = false;
    let simTime = 0;
    let lastTime = performance.now();
    let lastUiSync = 0;

    const afterDraw = (cb: () => void) => {
      if (isSoftwareGl && typeof (gl as WebGL2RenderingContext).fenceSync === 'function') {
        const gl2 = gl as WebGL2RenderingContext;
        const fence = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        const poll = () => {
          if (disposed) return;
          if (fence && gl2.clientWaitSync(fence, 0, 0) !== gl2.TIMEOUT_EXPIRED) {
            gl2.deleteSync(fence);
            setTimeout(() => {
              if (!disposed) cb();
            }, 80);
          } else {
            setTimeout(poll, 16);
          }
        };
        setTimeout(poll, 32);
      } else {
        rafId = requestAnimationFrame(cb);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      simTime += dt;

      const cur = propsRef.current;

      // 图层显隐联动
      deerLayerGroup.visible = cur.showDeerLayer;
      regionGroup.visible = cur.showRegionLayer;

      // 轨迹回放联动
      trackMesh.visible = cur.isPlayingTrack;
      trackerBall.visible = cur.isPlayingTrack;
      if (cur.isPlayingTrack) {
        const t = Math.max(0, Math.min(1, cur.trackProgress / 100));
        trackCurve.getPointAt(t, trackerBall.position);
      }

      // 相机预设平滑插值
      if (cameraGoalRef.current.active) {
        camera.position.lerp(cameraGoalRef.current.position, 0.08);
        controls.target.lerp(cameraGoalRef.current.target, 0.08);
        if (
          camera.position.distanceTo(cameraGoalRef.current.position) < 0.25 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.25
        ) {
          cameraGoalRef.current.active = false;
        }
      }

      // 鹿群自然低头吃草/微微晃动动画
      for (let i = 0; i < animatedDeerNodes.length; i++) {
        const item = animatedDeerNodes[i];
        const headPivot = item.group.getObjectByName('headPivot');
        if (headPivot) {
          headPivot.rotation.z = -0.15 + Math.sin(simTime * 1.6 + item.phase) * 0.24;
        }
        item.group.rotation.y = item.yaw + Math.sin(simTime * 0.45 + item.phase) * 0.12;
      }

      // 基站信号波纹呼吸
      for (let i = 0; i < pulseRings.length; i++) {
        const ring = pulseRings[i];
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.32 + Math.sin(simTime * 2.2 + i) * 0.16;
      }

      controls.update();
      renderer.render(scene, camera);

      // 同步 3D->2D 屏幕点位投影（限流约 30fps，保证标牌丝滑跟手且低开销）
      if (now - lastUiSync > 30) {
        lastUiSync = now;
        const vw = mount.clientWidth || 1280;
        const vh = mount.clientHeight || 720;
        deviceAnchors.forEach((vec, key) => projectAnchor(key, vec, vw, vh));
        deerAnchors.forEach((vec, key) => projectAnchor(key, vec, vw, vh));
        cur.onProjectedUpdate({ ...projectedMap });
      }

      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#09182b]/90 text-cyan-200 text-sm">
          三维渲染上下文正在恢复中，请稍候...
        </div>
      )}
    </div>
  );
};
