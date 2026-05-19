class MathEngine {
    static interpolateLagrange(x, points) {
        let result = 0;
        const n = points.length;
        for (let k = 0; k < n; k++) {
            let L_k = 1;
            for (let j = 0; j < n; j++) {
                if (j !== k) {
                    L_k *= (x - points[j].x) / (points[k].x - points[j].x);
                }
            }
            result += points[k].y * L_k;
        }
        return result;
    }

    static solveGaussWithPivot(matrixA, vectorB) {
        const n = matrixA.length;
        let M = [];
        for (let i = 0; i < n; i++) {
            M.push([...matrixA[i], vectorB[i]]);
        }

        for (let i = 0; i < n; i++) {
            let maxRow = i;
            let maxVal = Math.abs(M[i][i]);
            for (let k = i + 1; k < n; k++) {
                if (Math.abs(M[k][i]) > maxVal) {
                    maxVal = Math.abs(M[k][i]);
                    maxRow = k;
                }
            }
            if (maxVal < 1e-12) {
                throw new Error("Система вироджена.");
            }
            if (maxRow !== i) {
                let temp = M[i];
                M[i] = M[maxRow];
                M[maxRow] = temp;
            }
            for (let k = i + 1; k < n; k++) {
                let factor = M[k][i] / M[i][i];
                for (let j = i; j <= n; j++) {
                    M[k][j] -= factor * M[i][j];
                }
            }
        }

        let coefficients = new Array(n).fill(0);
        for (let i = n - 1; i >= 0; i--) {
            let sum = M[i][n];
            for (let j = i + 1; j < n; j++) {
                sum -= M[i][j] * coefficients[j];
            }
            coefficients[i] = sum / M[i][i];
        }
        return coefficients;
    }

    static solveLSM(points, degree) {
        const n = points.length;
        const m = degree;
        const size = m + 1;
        let matrixA = Array.from({ length: size }, () => new Array(size).fill(0));
        let vectorB = new Array(size).fill(0);

        for (let i = 0; i < size; i++) {
            for (let j = 0; j < size; j++) {
                let sumX = 0;
                for (let p = 0; p < n; p++) {
                    sumX += Math.pow(points[p].x, i + j);
                }
                matrixA[i][j] = sumX;
            }
            let sumY = 0;
            for (let p = 0; p < n; p++) {
                sumY += Math.pow(points[p].x, i) * points[p].y;
            }
            vectorB[i] = sumY;
        }
        return this.solveGaussWithPivot(matrixA, vectorB);
    }

    static calculateResiduals(points, coefficients) {
        return points.map(point => {
            let yCalculated = 0;
            for (let j = coefficients.length - 1; j >= 0; j--) {
                yCalculated = yCalculated * point.x + coefficients[j];
            }
            let residual = point.y - yCalculated;
            return {
                x: point.x,
                y: point.y,
                yCalculated: Number(yCalculated.toFixed(5)),
                residual: Number(residual.toFixed(5))
            };
        });
    }
}

class RenderEngine {
    static calculateBounds(points, coefficients, currentMode) {
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;

        for (let i = 0; i < points.length; i++) {
            if (points[i].x < minX) minX = points[i].x;
            if (points[i].x > maxX) maxX = points[i].x;
            if (points[i].y < minY) minY = points[i].y;
            if (points[i].y > maxY) maxY = points[i].y;
        }

        if ((currentMode === "Lagrange" || currentMode === "All") && points.length > 1) {
            const steps = 150;
            const stepSize = (maxX - minX) / steps;
            for (let i = 0; i <= steps; i++) {
                let currentX = minX + i * stepSize;
                let lagrangeY = MathEngine.interpolateLagrange(currentX, points);
                if (!isNaN(lagrangeY) && isFinite(lagrangeY)) {
                    if (lagrangeY < minY) minY = lagrangeY;
                    if (lagrangeY > maxY) maxY = lagrangeY;
                }
            }
        }

        let paddingX = (maxX - minX) * 0.15 || 1;
        let paddingY = (maxY - minY) * 0.15 || 1;

        return {
            minX: minX - paddingX,
            maxX: maxX + paddingX,
            minY: minY - paddingY,
            maxY: maxY + paddingY
        };
    }

    static getPixelCoords(x, y, bounds, canvas) {
        const padding = 40;
        const viewWidth = canvas.width - padding * 2;
        const viewHeight = canvas.height - padding * 2;
        const kx = viewWidth / (bounds.maxX - bounds.minX);
        const ky = viewHeight / (bounds.maxY - bounds.minY);
        const px = padding + (x - bounds.minX) * kx;
        const py = canvas.height - padding - (y - bounds.minY) * ky;
        return { x: px, y: py };
    }

    static drawGrid(canvas, bounds, labelsCount = 10) {
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = "#f1f5f9";
        ctx.lineWidth = 1;
        ctx.fillStyle = "#94a3b8";
        ctx.font = "10px sans-serif";

        const stepX = (bounds.maxX - bounds.minX) / labelsCount;
        for (let i = 0; i <= labelsCount; i++) {
            let currX = bounds.minX + i * stepX;
            let pt = this.getPixelCoords(currX, bounds.minY, bounds, canvas);
            ctx.beginPath();
            ctx.moveTo(pt.x, 40);
            ctx.lineTo(pt.x, canvas.height - 40);
            ctx.stroke();
            ctx.fillText(currX.toFixed(1), pt.x - 10, canvas.height - 20);
        }

        const stepY = (bounds.maxY - bounds.minY) / labelsCount;
        for (let i = 0; i <= labelsCount; i++) {
            let currY = bounds.minY + i * stepY;
            let pt = this.getPixelCoords(bounds.minX, currY, bounds, canvas);
            ctx.beginPath();
            ctx.moveTo(40, pt.y);
            ctx.lineTo(canvas.width - 40, pt.y);
            ctx.stroke();
            ctx.fillText(currY.toFixed(1), 10, pt.y + 4);
        }

        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        let origin = this.getPixelCoords(0, 0, bounds, canvas);
        if (origin.x >= 40 && origin.x <= canvas.width - 40) {
            ctx.beginPath(); ctx.moveTo(origin.x, 40); ctx.lineTo(origin.x, canvas.height - 40); ctx.stroke();
        }
        if (origin.y >= 40 && origin.y <= canvas.height - 40) {
            ctx.beginPath(); ctx.moveTo(40, origin.y); ctx.lineTo(canvas.width - 40, origin.y); ctx.stroke();
        }
    }

    static drawBasePoints(canvas, points, bounds, activePointIndex = null) {
        const ctx = canvas.getContext("2d");
        for (let i = 0; i < points.length; i++) {
            let pt = this.getPixelCoords(points[i].x, points[i].y, bounds, canvas);
            ctx.beginPath();
            if (activePointIndex !== null && i === activePointIndex) {
                ctx.arc(pt.x, pt.y, 8, 0, Math.PI * 2);
                ctx.fillStyle = "#ef4444";
            } else {
                ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
                ctx.fillStyle = "#2563eb";
            }
            ctx.fill();
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
    }
}

class AppController {
    constructor(mainCanvasId, residualsCanvasId) {
        this.mainCanvas = document.getElementById(mainCanvasId);
        this.residualsCanvas = document.getElementById(residualsCanvasId);
        this.points = [];
        this.activePoints = [];
        this.mndCoefficients = [];
        this.residuals = [];
        this.bounds = null;
        this.animationFrameId = null;
        this.activePointIndex = null;
        this.tooltip = this.createTooltipElement();

        this.mainCanvas.addEventListener("mousemove", (e) => this.handleMouseMove(e));
        this.mainCanvas.addEventListener("mouseleave", () => this.hideTooltip());
    }

    createTooltipElement() {
        let el = document.getElementById("canvas-tooltip");
        if (!el) {
            el = document.createElement("div");
            el.id = "canvas-tooltip";
            el.style.position = "absolute";
            el.style.background = "rgba(15, 23, 42, 0.95)";
            el.style.color = "#ffffff";
            el.style.padding = "8px 12px";
            el.style.borderRadius = "6px";
            el.style.fontFamily = "sans-serif";
            el.style.fontSize = "12px";
            el.style.pointerEvents = "none";
            el.style.display = "none";
            el.style.zIndex = "1000";
            el.style.boxShadow = "0 2px 4px rgba(0,0,0,0.1)";
            document.body.appendChild(el);
        }
        return el;
    }

    startLagrangeAnimation(points) {
        this.stopAnimations();
        this.points = points;
        this.activePoints = [];
        let index = 0;

        const interval = setInterval(() => {
            if (index >= this.points.length) {
                clearInterval(interval);
                this.activePointIndex = null;
                this.renderCurrentState("Lagrange");
                return;
            }

            this.activePoints.push(this.points[index]);
            this.activePointIndex = index;
            
            this.bounds = RenderEngine.calculateBounds(this.activePoints, null, "Lagrange");
            RenderEngine.drawGrid(this.mainCanvas, this.bounds);
            
            if (this.activePoints.length > 1) {
                this.drawLagrangeCurve(this.activePoints, this.bounds);
            }
            
            RenderEngine.drawBasePoints(this.mainCanvas, this.activePoints, this.bounds, this.activePointIndex);
            index++;
        }, 600);

        this.animationFrameId = interval;
    }

    drawLagrangeCurve(activePoints, bounds) {
        const ctx = this.mainCanvas.getContext("2d");
        ctx.strokeStyle = "#f97316";
        ctx.lineWidth = 2.5;
        ctx.beginPath();

        let first = true;
        for (let px = 40; px <= this.mainCanvas.width - 40; px++) {
            let pct = (px - 40) / (this.mainCanvas.width - 80);
            let mathX = bounds.minX + pct * (bounds.maxX - bounds.minX);
            let mathY = MathEngine.interpolateLagrange(mathX, activePoints);
            let pt = RenderEngine.getPixelCoords(mathX, mathY, bounds, this.mainCanvas);

            if (first) {
                ctx.moveTo(pt.x, pt.y);
                first = false;
            } else {
                ctx.lineTo(pt.x, pt.y);
            }
        }
        ctx.stroke();
    }

    startLSMAnimation(points, degree, mode = "MND") {
        this.stopAnimations();
        this.points = points;
        this.mndCoefficients = MathEngine.solveLSM(points, degree);
        this.residuals = MathEngine.calculateResiduals(points, this.mndCoefficients);
        this.bounds = RenderEngine.calculateBounds(points, this.mndCoefficients, mode);

        let startTime = null;
        const duration = 1200;

        const animate = (timestamp) => {
            if (!startTime) startTime = timestamp;
            let progress = (timestamp - startTime) / duration;
            if (progress > 1) progress = 1;

            RenderEngine.drawGrid(this.mainCanvas, this.bounds);
            
            if (mode === "All") {
                this.drawLagrangeCurve(this.points, this.bounds);
            }
            
            this.drawLSMProgressCurve(this.mndCoefficients, this.bounds, progress);
            this.drawProgressResidualsLines(this.residuals, this.bounds, progress);
            RenderEngine.drawBasePoints(this.mainCanvas, this.points, this.bounds, null);
            this.drawResidualsChart(this.residualsCanvas, this.residuals, this.bounds, progress);

            if (progress < 1) {
                this.animationFrameId = requestAnimationFrame(animate);
            }
        };

        this.animationFrameId = requestAnimationFrame(animate);
    }

    drawLSMProgressCurve(coefficients, bounds, t) {
        const ctx = this.mainCanvas.getContext("2d");
        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 2.5;
        ctx.beginPath();

        let first = true;
        for (let px = 40; px <= this.mainCanvas.width - 40; px++) {
            let pct = (px - 40) / (this.mainCanvas.width - 80);
            let mathX = bounds.minX + pct * (bounds.maxX - bounds.minX);
            
            let finalY = 0;
            for (let j = coefficients.length - 1; j >= 0; j--) {
                finalY = finalY * mathX + coefficients[j];
            }

            let currentY = coefficients[0] + (finalY - coefficients[0]) * t;
            let pt = RenderEngine.getPixelCoords(mathX, currentY, bounds, this.mainCanvas);

            if (first) {
                ctx.moveTo(pt.x, pt.y);
                first = false;
            } else {
                ctx.lineTo(pt.x, pt.y);
            }
        }
        ctx.stroke();
    }

    drawProgressResidualsLines(residuals, bounds, t) {
        const ctx = this.mainCanvas.getContext("2d");
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);

        residuals.forEach(res => {
            let currentYCalculated = res.y - res.residual * t;
            let ptStart = RenderEngine.getPixelCoords(res.x, res.y, bounds, this.mainCanvas);
            let ptEnd = RenderEngine.getPixelCoords(res.x, currentYCalculated, bounds, this.mainCanvas);

            ctx.beginPath();
            ctx.moveTo(ptStart.x, ptStart.y);
            ctx.lineTo(ptEnd.x, ptEnd.y);
            ctx.stroke();
        });
        ctx.setLineDash([]);
    }

    drawResidualsChart(canvas, residuals, bounds, t = 1) {
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        let maxRes = Math.max(...residuals.map(r => Math.abs(r.residual))) || 1;
        let resBounds = {
            minX: bounds.minX,
            maxX: bounds.maxX,
            minY: -maxRes * 1.2,
            maxY: maxRes * 1.2
        };

        RenderEngine.drawGrid(canvas, resBounds, 6);

        residuals.forEach(res => {
            let currentRes = res.residual * t;
            let ptZero = RenderEngine.getPixelCoords(res.x, 0, resBounds, canvas);
            let ptRes = RenderEngine.getPixelCoords(res.x, currentRes, resBounds, canvas);

            ctx.strokeStyle = "#6366f1";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(ptZero.x, ptZero.y);
            ctx.lineTo(ptRes.x, ptRes.y);
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(ptRes.x, ptRes.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = "#4f46e5";
            ctx.fill();
        });
    }

    handleMouseMove(e) {
        if (!this.bounds || this.points.length === 0) return;

        const rect = this.mainCanvas.getBoundingClientRect();
        const mouseX = (e.clientX - rect.left) * (this.mainCanvas.width / rect.width);
        const mouseY = (e.clientY - rect.top) * (this.mainCanvas.height / rect.height);

        let targetPoint = null;
        let targetIndex = null;

        for (let i = 0; i < this.points.length; i++) {
            let pt = RenderEngine.getPixelCoords(this.points[i].x, this.points[i].y, this.bounds, this.mainCanvas);
            let dist = Math.hypot(mouseX - pt.x, mouseY - pt.y);

            if (dist < 10) {
                targetPoint = this.points[i];
                targetIndex = i;
                break;
            }
        }

        if (targetPoint) {
            this.tooltip.style.display = "block";
            this.tooltip.style.left = `${e.pageX + 15}px`;
            this.tooltip.style.top = `${e.pageY + 15}px`;

            let html = `<b>Вузол</b><br>X: ${targetPoint.x.toFixed(2)}<br>Y: ${targetPoint.y.toFixed(2)}`;
            if (this.residuals && this.residuals[targetIndex]) {
                html += `<br><span style='color:#f43f5e'>Похибка: ${this.residuals[targetIndex].residual.toFixed(4)}</span>`;
            }
            this.tooltip.innerHTML = html;
        } else {
            this.hideTooltip();
        }
    }

    hideTooltip() {
        this.tooltip.style.display = "none";
    }

    stopAnimations() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            clearInterval(this.animationFrameId);
            this.animationFrameId = null;
        }
    }

    renderCurrentState(mode) {
        this.bounds = RenderEngine.calculateBounds(this.points, this.mndCoefficients, mode);
        RenderEngine.drawGrid(this.mainCanvas, this.bounds);
        
        if (mode === "Lagrange" || mode === "All") {
            this.drawLagrangeCurve(this.points, this.bounds);
        }
        if (mode === "MND" || mode === "All") {
            this.drawLSMProgressCurve(this.mndCoefficients, this.bounds, 1);
            this.drawProgressResidualsLines(this.residuals, this.bounds, 1);
        }
        
        RenderEngine.drawBasePoints(this.mainCanvas, this.points, this.bounds, null);
        if (this.residuals.length > 0) {
            this.drawResidualsChart(this.residualsCanvas, this.residuals, this.bounds, 1);
        }
    }
}

const DATA_SETS = {
    5: [
        { x: 1, y: 2.1 },
        { x: 2, y: 3.9 },
        { x: 3, y: 6.2 },
        { x: 4, y: 8.1 },
        { x: 5, y: 10.5 }
    ],
    10: [
        { x: 1, y: 1.5 }, { x: 2, y: 2.2 }, { x: 3, y: 4.1 }, { x: 4, y: 3.8 }, { x: 5, y: 5.0 },
        { x: 6, y: 7.3 }, { x: 7, y: 6.9 }, { x: 8, y: 8.8 }, { x: 9, y: 11.2 }, { x: 10, y: 12.5 }
    ],
    20: [
        { x: 1, y: 3.2 }, { x: 2, y: 2.8 }, { x: 3, y: 4.5 }, { x: 4, y: 5.1 }, { x: 5, y: 4.8 },
        { x: 6, y: 6.3 }, { x: 7, y: 7.9 }, { x: 8, y: 8.2 }, { x: 9, y: 7.5 }, { x: 10, y: 9.1 },
        { x: 11, y: 11.4 }, { x: 12, y: 10.8 }, { x: 13, y: 12.3 }, { x: 14, y: 14.1 }, { x: 15, y: 13.5 },
        { x: 16, y: 15.2 }, { x: 17, y: 16.8 }, { x: 18, y: 16.1 }, { x: 19, y: 18.3 }, { x: 20, y: 19.5 }
    ]
};

document.addEventListener("DOMContentLoaded", () => {
    const controller = new AppController("mainCanvas", "residualsCanvas");

    const pointsSelect = document.getElementById("points-count");
    const degreeSelect = document.getElementById("lsm-degree");
    const modeSelect = document.getElementById("render-mode");
    const animateBtn = document.getElementById("btn-animate");

    function updateStaticView() {
        controller.stopAnimations();
        const size = parseInt(pointsSelect.value);
        const degree = parseInt(degreeSelect.value);
        const mode = modeSelect.value;
        const selectedPoints = DATA_SETS[size];

        controller.points = selectedPoints;
        controller.mndCoefficients = MathEngine.solveLSM(selectedPoints, degree);
        controller.residuals = MathEngine.calculateResiduals(selectedPoints, controller.mndCoefficients);
        
        controller.renderCurrentState(mode);
    }

    animateBtn.addEventListener("click", () => {
        const size = parseInt(pointsSelect.value);
        const degree = parseInt(degreeSelect.value);
        const mode = modeSelect.value;
        const selectedPoints = DATA_SETS[size];

        if (mode === "Lagrange") {
            controller.startLagrangeAnimation(selectedPoints);
        } else {
            controller.startLSMAnimation(selectedPoints, degree, mode);
        }
    });

    pointsSelect.addEventListener("change", updateStaticView);
    degreeSelect.addEventListener("change", updateStaticView);
    modeSelect.addEventListener("change", updateStaticView);

    updateStaticView();
});