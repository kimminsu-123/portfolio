// Chart.js 막대 그래프 (index.html 연구 섹션, 프로젝트 페이지 공용)
const hasChartJs = typeof Chart !== 'undefined';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const rootStyle = getComputedStyle(document.documentElement);
const token = name => rootStyle.getPropertyValue(name).trim();

const chartColors = {
    accent: token('--accent-primary'),
    muted: token('--chart-muted'),
    grid: token('--chart-grid'),
    axis: token('--border-strong'),
    text: token('--text-secondary'),
    textMuted: token('--text-muted'),
    textStrong: token('--text-primary')
};

const ARCH_LABELS = ['MonoBehaviour', 'ECS + Job', 'ECS + Job + Burst'];
const ARCH_LABELS_TC2 = [['MonoBehaviour', '250개'], ['ECS + Job', '1,000개'], ['ECS + Job + Burst', '4,000개']];
const EMPHASIS_LAST = [chartColors.muted, chartColors.muted, chartColors.accent];
const PHYSICS_LABELS = ['1단계 SphereCast', '2단계 총알별 Job', '3단계 일괄 처리'];
const formatNumber = (v, digits = 1) => v.toLocaleString('ko-KR', { maximumFractionDigits: digits });

const CHART_DEFS = {
    frameTime: {
        labels: ARCH_LABELS, data: [3507.4, 280.1, 27.1], colors: EMPHASIS_LAST,
        format: v => formatNumber(v) + ' ms', tick: v => formatNumber(v, 0)
    },
    throttle: {
        labels: ARCH_LABELS_TC2, data: [10, 2.5, 5.5], colors: EMPHASIS_LAST, max: 15,
        format: v => formatNumber(v) + '분', tick: v => v + '분'
    },
    thermalFps: {
        labels: ARCH_LABELS_TC2, data: [16.0, 16.6, 21.6], colors: EMPHASIS_LAST, max: 35,
        format: v => v.toFixed(1) + ' FPS', tick: v => v,
        target: { value: 30, label: '목표 30 FPS' }
    },
    battery: {
        labels: ARCH_LABELS_TC2, data: [6, 9, 10], colors: EMPHASIS_LAST, max: 12,
        format: v => v + '%', tick: v => v + '%'
    },
    frames: {
        labels: ARCH_LABELS_TC2, data: [14416, 14999, 19474], colors: EMPHASIS_LAST,
        format: v => formatNumber(v, 0), tick: v => (v >= 1000 ? v / 1000 + 'K' : v)
    },
    distoriaTime: {
        labels: PHYSICS_LABELS, data: [17.5, 563, 17], colors: EMPHASIS_LAST, max: 1500,
        format: v => formatNumber(v) + ' ms', tick: v => formatNumber(v, 0), compact: true
    },
    distoriaTime5000: {
        labels: PHYSICS_LABELS, data: [410, 1398, 40.5], colors: EMPHASIS_LAST, max: 1500,
        format: v => formatNumber(v) + ' ms', tick: v => formatNumber(v, 0), compact: true
    }
};

const valueLabelPlugin = def => ({
    id: 'valueLabels',
    afterDatasetsDraw(chart) {
        const { ctx } = chart;
        const meta = chart.getDatasetMeta(0);
        const card = chart.canvas.closest('.chart-card');
        const surface = card ? getComputedStyle(card).backgroundColor : chartColors.grid;
        const fontSize = chart.width < 360 ? 12 : 13;
        ctx.save();
        ctx.font = `600 ${fontSize}px 'Pretendard Variable', Pretendard, sans-serif`;
        ctx.textBaseline = 'middle';
        meta.data.forEach((bar, i) => {
            const text = def.format(def.data[i]);
            const x = bar.x + 8;
            const w = ctx.measureText(text).width;
            ctx.fillStyle = surface;
            ctx.fillRect(x - 3, bar.y - fontSize * 0.75, w + 6, fontSize * 1.5);
            ctx.fillStyle = chartColors.textStrong;
            ctx.fillText(text, x, bar.y);
        });
        ctx.restore();
    }
});

const targetLinePlugin = target => ({
    id: 'targetLine',
    beforeDatasetsDraw(chart) {
        const { ctx, chartArea } = chart;
        const x = chart.scales.x.getPixelForValue(target.value);
        ctx.save();
        ctx.strokeStyle = chartColors.textMuted;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x, chartArea.top);
        ctx.lineTo(x, chartArea.bottom);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = "500 12px 'Pretendard Variable', Pretendard, sans-serif";
        ctx.fillStyle = chartColors.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(target.label, x, chartArea.top - 4);
        ctx.restore();
    }
});

function renderChart(canvas) {
    if (!hasChartJs || Chart.getChart(canvas)) return;
    const def = CHART_DEFS[canvas.dataset.chart];
    if (!def) return;

    const plugins = [valueLabelPlugin(def)];
    if (def.target) plugins.push(targetLinePlugin(def.target));

    new Chart(canvas, {
        type: 'bar',
        data: {
            labels: def.labels,
            datasets: [{
                data: def.data,
                backgroundColor: def.colors,
                hoverBackgroundColor: def.colors,
                borderRadius: 4,
                borderSkipped: 'start',
                barThickness: def.compact ? 16 : 20
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            animation: reduceMotion ? false : { duration: 900, easing: 'easeOutQuart' },
            layout: { padding: { left: 4, right: 76, top: def.target ? 20 : 4 } },
            scales: {
                x: {
                    beginAtZero: true,
                    max: def.max,
                    grid: { color: chartColors.grid, lineWidth: 1, drawTicks: false },
                    border: { display: false },
                    ticks: { color: chartColors.textMuted, padding: 6, maxTicksLimit: 5, font: { size: 12 }, callback: def.tick }
                },
                y: {
                    grid: { display: false },
                    border: { color: chartColors.axis },
                    ticks: {
                        color: chartColors.text,
                        padding: 8,
                        font: ctx => ({ size: def.compact || ctx.chart.width < 360 ? 12 : 13, weight: '500' })
                    }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: chartColors.textStrong,
                    titleColor: '#fffdf9',
                    bodyColor: '#efebe3',
                    padding: 10,
                    cornerRadius: 6,
                    displayColors: false,
                    callbacks: {
                        title: items => [].concat(items[0].label).join(' '),
                        label: item => def.format(item.raw)
                    }
                }
            }
        },
        plugins
    });
}

function destroyCharts(root) {
    if (!hasChartJs) return;
    root.querySelectorAll('canvas[data-chart]').forEach(canvas => {
        const chart = Chart.getChart(canvas);
        if (chart) chart.destroy();
    });
}

if (hasChartJs) {
    Chart.defaults.font.family = "'Pretendard Variable', Pretendard, -apple-system, 'Malgun Gothic', sans-serif";

    const chartObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                renderChart(entry.target);
                chartObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.3 });

    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(() => {
        document.querySelectorAll('main canvas[data-chart]').forEach(c => chartObserver.observe(c));
    });
} else {
    document.querySelectorAll('.chart-table').forEach(d => { d.open = true; });
    document.querySelectorAll('.chart-canvas').forEach(c => { c.style.display = 'none'; });
}
