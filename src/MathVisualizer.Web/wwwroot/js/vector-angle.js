import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const form = document.getElementById('vector-form');
const btnDemo = document.getElementById('btn-demo');
const btnResetView = document.getElementById('btn-reset-view');
const container = document.getElementById('three-container');

const warningBanner = document.getElementById('warning-banner');
const errorBanner = document.getElementById('error-banner');

const outputs = {
    notation: document.getElementById('vector-notation'),
    magnitude: document.getElementById('vector-magnitude'),
    cosAlpha: document.getElementById('cos-alpha'),
    cosBeta: document.getElementById('cos-beta'),
    cosGamma: document.getElementById('cos-gamma'),
    rawX: document.getElementById('raw-x'),
    rawY: document.getElementById('raw-y'),
    rawZ: document.getElementById('raw-z'),
    acuteX: document.getElementById('acute-x'),
    acuteY: document.getElementById('acute-y'),
    acuteZ: document.getElementById('acute-z')
};

const inputs = {
    x1: document.getElementById('x1'),
    y1: document.getElementById('y1'),
    z1: document.getElementById('z1'),
    x2: document.getElementById('x2'),
    y2: document.getElementById('y2'),
    z2: document.getElementById('z2')
};

let scene, camera, renderer, controls, dynamicGroup;
let defaultCameraPos = new THREE.Vector3(9, 7, 11);
let defaultTarget = new THREE.Vector3(1.5, -2.5, 1.0);

function fmtNum(val, decimals = 4) {
    if (val === null || val === undefined || !Number.isFinite(val)) return '—';
    const clean = Math.abs(val) < 1e-9 ? 0 : Number(val.toFixed(decimals));
    return String(clean);
}

function fmtDeg(val) {
    if (val === null || val === undefined || !Number.isFinite(val)) return '—';
    return `${val.toFixed(2)}\u00B0`;
}

function showBanner(el, msg) {
    if (msg) {
        el.textContent = msg;
        el.classList.add('visible');
    } else {
        el.textContent = '';
        el.classList.remove('visible');
    }
}

function createTextSprite(text, textColor = '#f8fafc', borderColor = '#6366f1', bgColor = 'rgba(15, 23, 42, 0.90)', scaleFactor = 1.0) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const fontSize = 36;
    ctx.font = `700 ${fontSize}px "JetBrains Mono", Consolas, monospace`;
    const textWidth = ctx.measureText(text).width;

    const padX = 24;
    const padY = 14;
    canvas.width = Math.ceil(textWidth + padX * 2);
    canvas.height = Math.ceil(fontSize + padY * 2);

    ctx.font = `700 ${fontSize}px "JetBrains Mono", Consolas, monospace`;
    const r = 14;
    const w = canvas.width;
    const h = canvas.height;

    ctx.beginPath();
    ctx.moveTo(r, 2);
    ctx.lineTo(w - r, 2);
    ctx.quadraticCurveTo(w - 2, 2, w - 2, r);
    ctx.lineTo(w - 2, h - r);
    ctx.quadraticCurveTo(w - 2, h - 2, w - r, h - 2);
    ctx.lineTo(r, h - 2);
    ctx.quadraticCurveTo(2, h - 2, 2, h - r);
    ctx.lineTo(2, r);
    ctx.quadraticCurveTo(2, 2, r, 2);
    ctx.closePath();

    ctx.fillStyle = bgColor;
    ctx.fill();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(material);
    const aspect = w / h;
    sprite.scale.set(0.68 * aspect * scaleFactor, 0.68 * scaleFactor, 1);
    sprite.renderOrder = 999;
    return sprite;
}

function buildThickArrow(start, end, color, radius = 0.075, headLength = 0.42, headRadius = 0.19) {
    const group = new THREE.Group();
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    if (len < 1e-6) return group;

    const unitDir = dir.clone().normalize();
    const actualHeadLen = Math.min(headLength, len * 0.4);
    const shaftLen = Math.max(len - actualHeadLen, 0.01);

    const material = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.3,
        metalness: 0.15,
        emissive: color,
        emissiveIntensity: 0.2
    });

    const shaftGeo = new THREE.CylinderGeometry(radius, radius, shaftLen, 20);
    const shaftMesh = new THREE.Mesh(shaftGeo, material);
    shaftMesh.position.copy(start).addScaledVector(unitDir, shaftLen / 2);
    shaftMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unitDir);
    group.add(shaftMesh);

    const coneGeo = new THREE.ConeGeometry(headRadius, actualHeadLen, 24);
    const coneMesh = new THREE.Mesh(coneGeo, material);
    coneMesh.position.copy(start).addScaledVector(unitDir, shaftLen + actualHeadLen / 2);
    coneMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unitDir);
    group.add(coneMesh);

    return group;
}

function buildDashedLine(a, b, color, dashSize = 0.22, gapSize = 0.14) {
    const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
    const mat = new THREE.LineDashedMaterial({
        color,
        dashSize,
        gapSize,
        transparent: true,
        opacity: 0.8
    });
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    return line;
}

function initThree() {
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 480);

    scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f172a');

    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.copy(defaultCameraPos);

    renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.copy(defaultTarget);
    controls.update();

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x1e293b, 0.55);
    scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.95);
    dirLight.position.set(12, 18, 14);
    scene.add(dirLight);

    dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    const animate = () => {
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
    };
    animate();

    window.addEventListener('resize', () => {
        const w = Math.max(container.clientWidth, 320);
        const h = Math.max(container.clientHeight, 440);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
    });
}

function clearGroup(group) {
    while (group.children.length > 0) {
        const obj = group.children[0];
        group.remove(obj);
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
            if (Array.isArray(obj.material)) {
                obj.material.forEach(m => {
                    if (m.map) m.map.dispose();
                    m.dispose();
                });
            } else {
                if (obj.material.map) obj.material.map.dispose();
                obj.material.dispose();
            }
        }
    }
}

function buildCoordinateAxes(extent) {
    const axesGroup = new THREE.Group();

    const gridSize = Math.ceil(extent * 2);
    const gridDivs = Math.min(Math.max(gridSize, 10), 28);
    const grid = new THREE.GridHelper(gridSize, gridDivs, 0x334155, 0x1e293b);
    axesGroup.add(grid);

    const axisConfigs = [
        { name: '+X', dir: new THREE.Vector3(1, 0, 0), color: 0xef4444, hex: '#f87171' },
        { name: '+Y', dir: new THREE.Vector3(0, 1, 0), color: 0x10b981, hex: '#34d399' },
        { name: '+Z', dir: new THREE.Vector3(0, 0, 1), color: 0x0ea5e9, hex: '#38bdf8' }
    ];

    const axisRadius = Math.max(0.025, extent * 0.0045);
    const coneLen = Math.max(0.28, extent * 0.045);
    const coneRad = Math.max(0.09, extent * 0.014);

    for (const cfg of axisConfigs) {
        // Negative half subtle line
        const negEnd = cfg.dir.clone().multiplyScalar(-extent);
        const posEnd = cfg.dir.clone().multiplyScalar(extent);

        const negGeo = new THREE.BufferGeometry().setFromPoints([negEnd, new THREE.Vector3(0, 0, 0)]);
        const negMat = new THREE.LineBasicMaterial({ color: cfg.color, transparent: true, opacity: 0.35 });
        axesGroup.add(new THREE.Line(negGeo, negMat));

        // Positive half arrow
        axesGroup.add(buildThickArrow(new THREE.Vector3(0, 0, 0), posEnd, cfg.color, axisRadius, coneLen, coneRad));

        // Axis label
        const label = createTextSprite(cfg.name, cfg.hex, cfg.hex, 'rgba(15, 23, 42, 0.85)', Math.max(0.75, extent * 0.11));
        label.position.copy(cfg.dir.clone().multiplyScalar(extent + coneLen * 1.4));
        axesGroup.add(label);
    }

    // Origin dot
    const originMesh = new THREE.Mesh(
        new THREE.SphereGeometry(Math.max(0.08, extent * 0.012), 16, 16),
        new THREE.MeshBasicMaterial({ color: 0x94a3b8 })
    );
    axesGroup.add(originMesh);

    return axesGroup;
}

function render3DScene(data) {
    if (!scene) return;
    clearGroup(dynamicGroup);

    const p = new THREE.Vector3(data.pointP.x, data.pointP.y, data.pointP.z);
    const q = new THREE.Vector3(data.pointQ.x, data.pointQ.y, data.pointQ.z);

    const maxCoord = Math.max(
        Math.abs(p.x), Math.abs(p.y), Math.abs(p.z),
        Math.abs(q.x), Math.abs(q.y), Math.abs(q.z),
        4
    );
    const extent = Math.ceil(maxCoord * 1.35);

    dynamicGroup.add(buildCoordinateAxes(extent));

    const sphereRadius = Math.max(0.14, extent * 0.022);
    const labelScale = Math.max(0.85, extent * 0.115);

    // Point P sphere
    const pMesh = new THREE.Mesh(
        new THREE.SphereGeometry(sphereRadius, 24, 24),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.3, roughness: 0.25 })
    );
    pMesh.position.copy(p);
    dynamicGroup.add(pMesh);

    // Point Q sphere
    const qMesh = new THREE.Mesh(
        new THREE.SphereGeometry(sphereRadius, 24, 24),
        new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.3, roughness: 0.25 })
    );
    qMesh.position.copy(q);
    dynamicGroup.add(qMesh);

    // Vertical drop lines to XZ grid plane for clear 3D depth perception
    const pFloor = new THREE.Vector3(p.x, 0, p.z);
    const qFloor = new THREE.Vector3(q.x, 0, q.z);
    dynamicGroup.add(buildDashedLine(p, pFloor, 0xf59e0b, 0.18, 0.14));
    dynamicGroup.add(buildDashedLine(q, qFloor, 0x06b6d4, 0.18, 0.14));

    const floorDotGeo = new THREE.SphereGeometry(sphereRadius * 0.42, 12, 12);
    const pFloorDot = new THREE.Mesh(floorDotGeo, new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    pFloorDot.position.copy(pFloor);
    dynamicGroup.add(pFloorDot);

    const qFloorDot = new THREE.Mesh(floorDotGeo, new THREE.MeshBasicMaterial({ color: 0x06b6d4 }));
    qFloorDot.position.copy(qFloor);
    dynamicGroup.add(qFloorDot);

    // Vector arrow PQ & component guide legs
    if (!data.isZeroVector) {
        const vecRadius = Math.max(0.065, extent * 0.011);
        const headLen = Math.max(0.42, extent * 0.075);
        const headRad = Math.max(0.17, extent * 0.028);
        dynamicGroup.add(buildThickArrow(p, q, 0x818cf8, vecRadius, headLen, headRad));

        // Subtle component path: P -> (qx, py, pz) -> (qx, qy, pz) -> Q
        const cornerX = new THREE.Vector3(q.x, p.y, p.z);
        const cornerXY = new THREE.Vector3(q.x, q.y, p.z);
        dynamicGroup.add(buildDashedLine(p, cornerX, 0xf87171, 0.16, 0.12));
        dynamicGroup.add(buildDashedLine(cornerX, cornerXY, 0x34d399, 0.16, 0.12));
        dynamicGroup.add(buildDashedLine(cornerXY, q, 0x38bdf8, 0.16, 0.12));

        // Midpoint vector label offset cleanly away from shaft
        const mid = new THREE.Vector3().addVectors(p, q).multiplyScalar(0.5);
        const vecLabel = createTextSprite(
            `PQ = ${data.vectorNotation}`,
            '#e0e7ff',
            '#818cf8',
            'rgba(30, 27, 75, 0.94)',
            labelScale * 0.88
        );
        vecLabel.position.set(mid.x + extent * 0.28, mid.y + extent * 0.04, mid.z - extent * 0.14);
        dynamicGroup.add(vecLabel);
    }

    // Point P & Q labels
    const pLabel = createTextSprite(
        `P(${fmtNum(p.x, 2)}, ${fmtNum(p.y, 2)}, ${fmtNum(p.z, 2)})`,
        '#fef3c7',
        '#f59e0b',
        'rgba(15, 23, 42, 0.92)',
        labelScale
    );
    pLabel.position.set(p.x - extent * 0.18, p.y + extent * 0.14, p.z + extent * 0.1);
    dynamicGroup.add(pLabel);

    const qLabel = createTextSprite(
        `Q(${fmtNum(q.x, 2)}, ${fmtNum(q.y, 2)}, ${fmtNum(q.z, 2)})`,
        '#cffafe',
        '#06b6d4',
        'rgba(15, 23, 42, 0.92)',
        labelScale
    );
    qLabel.position.set(q.x + extent * 0.14, q.y - extent * 0.14, q.z + extent * 0.08);
    dynamicGroup.add(qLabel);

    // Frame camera cleanly so all +X, +Y, +Z axis tips, P, and Q stay inside viewport
    const center = new THREE.Vector3(
        (p.x + q.x) * 0.28,
        (p.y + q.y) * 0.22 + extent * 0.06,
        (p.z + q.z) * 0.28
    );

    const dist = Math.max(extent * 2.55, 13.5);
    defaultTarget.copy(center);
    defaultCameraPos.set(center.x + dist * 0.72, center.y + dist * 0.46, center.z + dist * 0.88);
    camera.position.copy(defaultCameraPos);
    controls.target.copy(defaultTarget);
    controls.update();
    renderer.render(scene, camera);
}

function readPayload() {
    const payload = {
        x1: parseFloat(inputs.x1.value),
        y1: parseFloat(inputs.y1.value),
        z1: parseFloat(inputs.z1.value),
        x2: parseFloat(inputs.x2.value),
        y2: parseFloat(inputs.y2.value),
        z2: parseFloat(inputs.z2.value)
    };

    for (const [key, val] of Object.entries(payload)) {
        if (!Number.isFinite(val)) {
            throw new Error(`Invalid numeric value for "${key}".`);
        }
    }
    return payload;
}

function updateOutputs(data) {
    outputs.notation.textContent = data.vectorNotation || '0i + 0j + 0k';
    outputs.magnitude.textContent = fmtNum(data.magnitude, 4);

    if (data.isZeroVector) {
        showBanner(warningBanner, data.message || 'Zero vector detected.');
        outputs.cosAlpha.textContent = '—';
        outputs.cosBeta.textContent = '—';
        outputs.cosGamma.textContent = '—';
        outputs.rawX.textContent = '—';
        outputs.rawY.textContent = '—';
        outputs.rawZ.textContent = '—';
        outputs.acuteX.textContent = '—';
        outputs.acuteY.textContent = '—';
        outputs.acuteZ.textContent = '—';
        return;
    }

    showBanner(warningBanner, '');
    outputs.cosAlpha.textContent = data.cosAlpha.toFixed(4);
    outputs.cosBeta.textContent = data.cosBeta.toFixed(4);
    outputs.cosGamma.textContent = data.cosGamma.toFixed(4);

    outputs.rawX.textContent = fmtDeg(data.rawAngleX);
    outputs.rawY.textContent = fmtDeg(data.rawAngleY);
    outputs.rawZ.textContent = fmtDeg(data.rawAngleZ);

    outputs.acuteX.textContent = fmtDeg(data.acuteAngleX);
    outputs.acuteY.textContent = fmtDeg(data.acuteAngleY);
    outputs.acuteZ.textContent = fmtDeg(data.acuteAngleZ);
}

async function calculate() {
    showBanner(errorBanner, '');
    showBanner(warningBanner, '');

    let payload;
    try {
        payload = readPayload();
    } catch (err) {
        showBanner(errorBanner, err.message);
        return;
    }

    try {
        const response = await fetch('/VectorAngle/Calculate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        if (!response.ok) {
            showBanner(errorBanner, data.error || 'Calculation failed.');
            return;
        }

        updateOutputs(data);
        render3DScene(data);
    } catch (err) {
        showBanner(errorBanner, 'Network error while contacting server.');
    }
}

form.addEventListener('submit', (e) => {
    e.preventDefault();
    calculate();
});

btnDemo.addEventListener('click', () => {
    inputs.x1.value = '1';
    inputs.y1.value = '-3';
    inputs.z1.value = '2';
    inputs.x2.value = '3';
    inputs.y2.value = '-5';
    inputs.z2.value = '1';
    calculate();
});

btnResetView.addEventListener('click', () => {
    if (!camera || !controls) return;
    camera.position.copy(defaultCameraPos);
    controls.target.copy(defaultTarget);
    controls.update();
});

initThree();
calculate();
