(() => {
    const form = document.getElementById('section-form');
    const btnDemo = document.getElementById('btn-demo');
    const canvas = document.getElementById('section-canvas');
    const ctx = canvas.getContext('2d');
    const cursorCoords = document.getElementById('cursor-coords');

    const internalResultEl = document.getElementById('internal-result');
    const internalFormulaEl = document.getElementById('internal-formula');
    const externalResultEl = document.getElementById('external-result');
    const externalFormulaEl = document.getElementById('external-formula');
    const warningBanner = document.getElementById('warning-banner');
    const errorBanner = document.getElementById('error-banner');

    const inputs = {
        x1: document.getElementById('x1'),
        y1: document.getElementById('y1'),
        x2: document.getElementById('x2'),
        y2: document.getElementById('y2'),
        m1: document.getElementById('m1'),
        m2: document.getElementById('m2')
    };

    let currentData = null;
    let viewport = null;

    function fmt(val) {
        if (val === null || val === undefined || !Number.isFinite(val)) return '—';
        const rounded = Math.abs(val) < 1e-9 ? 0 : Number(val.toFixed(4));
        return String(rounded);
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

    function readPayload() {
        const payload = {
            x1: parseFloat(inputs.x1.value),
            y1: parseFloat(inputs.y1.value),
            x2: parseFloat(inputs.x2.value),
            y2: parseFloat(inputs.y2.value),
            m1: parseFloat(inputs.m1.value),
            m2: parseFloat(inputs.m2.value)
        };

        for (const [key, val] of Object.entries(payload)) {
            if (!Number.isFinite(val)) {
                throw new Error(`Invalid numeric value for "${key}".`);
            }
        }
        return payload;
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
            const response = await fetch('/SectionRatio/Calculate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await response.json();
            if (!response.ok) {
                showBanner(errorBanner, data.error || 'Calculation failed.');
                return;
            }

            currentData = data;
            updateResults(data);
            renderCanvas();
        } catch (err) {
            showBanner(errorBanner, 'Network error while contacting server.');
        }
    }

    function updateResults(data) {
        const warnings = [];
        const { pointP: p, pointQ: q, m1, m2 } = data;

        if (data.isInternalUndefined || !data.internalPoint) {
            internalResultEl.textContent = 'Undefined (m1 + m2 = 0)';
            internalFormulaEl.textContent = data.internalMessage || 'Division by zero.';
            if (data.internalMessage) warnings.push(data.internalMessage);
        } else {
            const r = data.internalPoint;
            internalResultEl.textContent = `R(${fmt(r.x)}, ${fmt(r.y)})`;
            internalFormulaEl.textContent =
                `x = (${fmt(m1)}*${fmt(q.x)} + ${fmt(m2)}*${fmt(p.x)}) / (${fmt(m1)} + ${fmt(m2)}) = ${fmt(r.x)}`;
        }

        if (data.isExternalUndefined || !data.externalPoint) {
            externalResultEl.textContent = 'Undefined (m1 = m2)';
            externalFormulaEl.textContent = data.externalMessage || 'Point lies at infinity.';
            if (data.externalMessage) warnings.push(data.externalMessage);
        } else {
            const rExt = data.externalPoint;
            externalResultEl.textContent = `R'(${fmt(rExt.x)}, ${fmt(rExt.y)})`;
            externalFormulaEl.textContent =
                `x = (${fmt(m1)}*${fmt(q.x)} - ${fmt(m2)}*${fmt(p.x)}) / (${fmt(m1)} - ${fmt(m2)}) = ${fmt(rExt.x)}`;
        }

        showBanner(warningBanner, warnings.join(' '));
    }

    function niceStep(rawStep) {
        const exp = Math.floor(Math.log10(rawStep));
        const pow = Math.pow(10, exp);
        const frac = rawStep / pow;
        if (frac <= 1.2) return 1 * pow;
        if (frac <= 2.5) return 2 * pow;
        if (frac <= 5.5) return 5 * pow;
        return 10 * pow;
    }

    function computeViewport(width, height, data) {
        const pts = [];
        if (data) {
            pts.push(data.pointP, data.pointQ);
            if (data.internalPoint) pts.push(data.internalPoint);
            if (data.externalPoint) pts.push(data.externalPoint);
        } else {
            pts.push({ x: -2, y: -2 }, { x: 10, y: 10 });
        }

        let minX = Math.min(...pts.map(pt => pt.x));
        let maxX = Math.max(...pts.map(pt => pt.x));
        let minY = Math.min(...pts.map(pt => pt.y));
        let maxY = Math.max(...pts.map(pt => pt.y));

        const baseSpan = Math.max(maxX - minX, maxY - minY, 2);

        // Include origin when reasonably close to keep coordinate context clear
        if (minX > 0 && minX <= baseSpan * 1.5) minX = 0;
        if (maxX < 0 && -maxX <= baseSpan * 1.5) maxX = 0;
        if (minY > 0 && minY <= baseSpan * 1.5) minY = 0;
        if (maxY < 0 && -maxY <= baseSpan * 1.5) maxY = 0;

        const spanX = Math.max(maxX - minX, 4);
        const spanY = Math.max(maxY - minY, 4);
        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;

        const padLeft = 64;
        const padRight = 64;
        const padTop = 54;
        const padBottom = 68;
        const usableW = Math.max(width - padLeft - padRight, 100);
        const usableH = Math.max(height - padTop - padBottom, 100);

        const scaleX = usableW / (spanX * 1.18);
        const scaleY = usableH / (spanY * 1.18);
        const scale = Math.min(scaleX, scaleY);

        const originScreenX = padLeft + usableW / 2 - cx * scale;
        const originScreenY = padTop + usableH / 2 + cy * scale;

        return {
            width,
            height,
            scale,
            originScreenX,
            originScreenY,
            toScreenX: (x) => originScreenX + x * scale,
            toScreenY: (y) => originScreenY - y * scale,
            toWorldX: (sx) => (sx - originScreenX) / scale,
            toWorldY: (sy) => (originScreenY - sy) / scale
        };
    }

    function drawRoundedRect(x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    function drawPointLabel(sx, sy, text, color, sideX, sideY, width, height) {
        ctx.font = '600 12.5px "JetBrains Mono", Consolas, monospace';
        const metrics = ctx.measureText(text);
        const padX = 8;
        const boxW = metrics.width + padX * 2;
        const boxH = 24;

        let bx = sx + sideX * 16 - (sideX < 0 ? boxW : sideX === 0 ? boxW / 2 : 0);
        let by = sy + sideY * 16 - (sideY < 0 ? boxH : sideY === 0 ? boxH / 2 : 0);

        bx = Math.max(10, Math.min(width - boxW - 10, bx));
        by = Math.max(10, Math.min(height - boxH - 48, by));

        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.4;
        ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
        drawRoundedRect(bx, by, boxW, boxH, 6);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, bx + padX, by + boxH / 2 + 0.5);
        ctx.restore();
    }

    function drawMarker(sx, sy, fillColor, radius, hasHalo) {
        if (hasHalo) {
            ctx.beginPath();
            ctx.arc(sx, sy, radius + 6, 0, Math.PI * 2);
            ctx.fillStyle = fillColor + '26';
            ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(sx, sy, radius + 2, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fillStyle = fillColor;
        ctx.fill();
    }

    function renderCanvas() {
        const rect = canvas.parentElement.getBoundingClientRect();
        const width = Math.max(rect.width, 320);
        const height = Math.max(rect.height, 420);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        // Background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);

        viewport = computeViewport(width, height, currentData);
        const { scale, toScreenX, toScreenY, toWorldX, toWorldY } = viewport;

        const worldMinX = toWorldX(0);
        const worldMaxX = toWorldX(width);
        const worldMinY = toWorldY(height);
        const worldMaxY = toWorldY(0);

        const step = niceStep(75 / scale);

        // Grid lines
        ctx.strokeStyle = '#eef2f6';
        ctx.lineWidth = 1;
        ctx.beginPath();

        const startX = Math.floor(worldMinX / step) * step;
        for (let x = startX; x <= worldMaxX; x += step) {
            const sx = Math.round(toScreenX(x)) + 0.5;
            ctx.moveTo(sx, 0);
            ctx.lineTo(sx, height);
        }

        const startY = Math.floor(worldMinY / step) * step;
        for (let y = startY; y <= worldMaxY; y += step) {
            const sy = Math.round(toScreenY(y)) + 0.5;
            ctx.moveTo(0, sy);
            ctx.lineTo(width, sy);
        }
        ctx.stroke();

        // Coordinate axes
        const axisX = toScreenY(0);
        const axisY = toScreenX(0);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (axisX >= 0 && axisX <= height) {
            ctx.moveTo(0, axisX);
            ctx.lineTo(width, axisX);
        }
        if (axisY >= 0 && axisY <= width) {
            ctx.moveTo(axisY, 0);
            ctx.lineTo(axisY, height);
        }
        ctx.stroke();

        // Axis ticks and numeric labels
        ctx.font = '500 11px "JetBrains Mono", Consolas, monospace';
        ctx.fillStyle = '#64748b';
        const clampedAxisX = Math.max(18, Math.min(height - 26, axisX));
        const clampedAxisY = Math.max(24, Math.min(width - 28, axisY));

        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (let x = startX; x <= worldMaxX; x += step) {
            if (Math.abs(x) < step * 0.01) continue;
            const sx = toScreenX(x);
            if (sx < 26 || sx > width - 26) continue;
            ctx.fillText(fmt(x), sx, clampedAxisX + 6);
        }

        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        for (let y = startY; y <= worldMaxY; y += step) {
            if (Math.abs(y) < step * 0.01) continue;
            const sy = toScreenY(y);
            if (sy < 18 || sy > height - 42) continue;
            ctx.fillText(fmt(y), clampedAxisY - 7, sy);
        }

        // Axis X / Y arrows and letters
        ctx.font = '700 12px "Inter", sans-serif';
        ctx.fillStyle = '#475569';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText('X', width - 12, clampedAxisX - 6);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('Y', clampedAxisY + 8, 10);

        if (!currentData) return;

        const { pointP: p, pointQ: q, internalPoint: r, externalPoint: rExt } = currentData;
        const sp = { x: toScreenX(p.x), y: toScreenY(p.y) };
        const sq = { x: toScreenX(q.x), y: toScreenY(q.y) };

        // Dashed extension line to External point R'
        if (rExt) {
            const srExt = { x: toScreenX(rExt.x), y: toScreenY(rExt.y) };
            const distToP = Math.hypot(srExt.x - sp.x, srExt.y - sp.y);
            const distToQ = Math.hypot(srExt.x - sq.x, srExt.y - sq.y);
            const anchor = distToQ <= distToP ? sq : sp;

            ctx.save();
            ctx.setLineDash([8, 6]);
            ctx.strokeStyle = '#e11d48';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(anchor.x, anchor.y);
            ctx.lineTo(srExt.x, srExt.y);
            ctx.stroke();
            ctx.restore();
        }

        // Solid line segment PQ
        ctx.save();
        ctx.strokeStyle = '#4f46e5';
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sq.x, sq.y);
        ctx.stroke();
        ctx.restore();

        // Compute perpendicular label sides so badges do not collide with the line
        const dx = sq.x - sp.x;
        const dy = sq.y - sp.y;
        const len = Math.hypot(dx, dy) || 1;
        // Normal pointing visually "above-left" or perpendicular
        let nx = -dy / len;
        let ny = dx / len;
        if (ny > 0) {
            nx = -nx;
            ny = -ny;
        }
        const sideAboveX = Math.abs(nx) < 0.25 ? 0 : Math.sign(nx);
        const sideAboveY = Math.abs(ny) < 0.25 ? -1 : Math.sign(ny);
        const sideBelowX = -sideAboveX || 1;
        const sideBelowY = -sideAboveY || 1;

        // Draw markers
        drawMarker(sp.x, sp.y, '#4f46e5', 6, false);
        drawMarker(sq.x, sq.y, '#0891b2', 6, false);

        if (r) {
            const sr = { x: toScreenX(r.x), y: toScreenY(r.y) };
            drawMarker(sr.x, sr.y, '#059669', 7.5, true);
            drawPointLabel(sr.x, sr.y, `R(${fmt(r.x)}, ${fmt(r.y)}) · Internal`, '#047857', sideAboveX, sideAboveY, width, height);
        }

        if (rExt) {
            const srExt = { x: toScreenX(rExt.x), y: toScreenY(rExt.y) };
            drawMarker(srExt.x, srExt.y, '#e11d48', 7.5, true);
            drawPointLabel(srExt.x, srExt.y, `R'(${fmt(rExt.x)}, ${fmt(rExt.y)}) · External`, '#be123c', sideAboveX, sideAboveY, width, height);
        }

        drawPointLabel(sp.x, sp.y, `P(${fmt(p.x)}, ${fmt(p.y)})`, '#3730a3', sideBelowX, sideBelowY, width, height);
        drawPointLabel(sq.x, sq.y, `Q(${fmt(q.x)}, ${fmt(q.y)})`, '#0e7490', sideBelowX, sideBelowY, width, height);
    }

    canvas.addEventListener('mousemove', (e) => {
        if (!viewport) return;
        const rect = canvas.getBoundingClientRect();
        const wx = viewport.toWorldX(e.clientX - rect.left);
        const wy = viewport.toWorldY(e.clientY - rect.top);
        cursorCoords.textContent = `Cursor: (${wx.toFixed(2)}, ${wy.toFixed(2)})`;
    });

    canvas.addEventListener('mouseleave', () => {
        cursorCoords.textContent = 'Hover canvas for (x, y)';
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        calculate();
    });

    btnDemo.addEventListener('click', () => {
        inputs.x1.value = '2';
        inputs.y1.value = '3';
        inputs.x2.value = '8';
        inputs.y2.value = '9';
        inputs.m1.value = '2';
        inputs.m2.value = '1';
        calculate();
    });

    window.addEventListener('resize', () => {
        renderCanvas();
    });

    // Initial render with default demo values
    calculate();
})();
