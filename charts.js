/* =============================================
   FinSight – Chart Rendering
   Pie Chart + Bar Chart using Chart.js
   ============================================= */

'use strict';

let pieChartInstance = null;
let barChartInstance = null;

// ─────────────────────────────────────────────
//  Shared Chart Defaults
// ─────────────────────────────────────────────
Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
Chart.defaults.color = '#94a3b8';

const GRID_COLOR = 'rgba(255,255,255,0.05)';
const TICK_COLOR = '#475569';

// ─────────────────────────────────────────────
//  Destroy existing charts
// ─────────────────────────────────────────────
function destroyCharts() {
    if (pieChartInstance) { pieChartInstance.destroy(); pieChartInstance = null; }
    if (barChartInstance) { barChartInstance.destroy(); barChartInstance = null; }
}

// ─────────────────────────────────────────────
//  Main render function (called from app.js)
// ─────────────────────────────────────────────
function renderCharts(categoryTotals, transactions) {
    destroyCharts();
    renderPieChart(categoryTotals);
    renderBarChart(transactions);
}

// ─────────────────────────────────────────────
//  Pie / Doughnut Chart – Category Breakdown
// ─────────────────────────────────────────────
function renderPieChart(categoryTotals) {
    const sorted = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
    const labels = sorted.map(([name]) => name);
    const data = sorted.map(([, amt]) => parseFloat(amt.toFixed(2)));
    const colors = labels.map(name => {
        const cat = window.CATEGORY_RULES.find(c => c.name === name);
        return cat ? cat.color : window.OTHER_CATEGORY.color;
    });

    const ctx = document.getElementById('pieChart').getContext('2d');
    pieChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data,
                backgroundColor: colors.map(c => hexToRgba(c, 0.85)),
                borderColor: colors.map(c => hexToRgba(c, 1)),
                borderWidth: 2,
                hoverBorderWidth: 3,
                hoverOffset: 12,
                hoverBackgroundColor: colors.map(c => hexToRgba(c, 1)),
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            animation: {
                animateRotate: true,
                duration: 900,
                easing: 'easeInOutQuart',
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 14,
                        boxWidth: 12,
                        boxHeight: 12,
                        borderRadius: 4,
                        useBorderRadius: true,
                        font: { size: 11, weight: '600' },
                        color: '#94a3b8',
                    },
                },
                tooltip: {
                    backgroundColor: 'rgba(15,17,38,0.95)',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1,
                    padding: 12,
                    titleFont: { size: 13, weight: '700' },
                    bodyFont: { size: 12 },
                    callbacks: {
                        label: ctx => {
                            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                            const pct = ((ctx.parsed / total) * 100).toFixed(1);
                            return `  $${ctx.parsed.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}  (${pct}%)`;
                        },
                    },
                },
            },
        },
    });
}

// ─────────────────────────────────────────────
//  Bar Chart – Weekly Spending Trends
// ─────────────────────────────────────────────
function renderBarChart(transactions) {
    const { labels, data } = window.getWeeklySpending(transactions);

    // Build gradient
    const ctx = document.getElementById('barChart').getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 320);
    gradient.addColorStop(0, 'rgba(99,102,241,0.85)');
    gradient.addColorStop(0.6, 'rgba(168,85,247,0.55)');
    gradient.addColorStop(1, 'rgba(168,85,247,0.08)');

    const borderGrad = ctx.createLinearGradient(0, 0, 0, 320);
    borderGrad.addColorStop(0, '#6366f1');
    borderGrad.addColorStop(1, '#a855f7');

    barChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Weekly Spend',
                data,
                backgroundColor: gradient,
                borderColor: borderGrad,
                borderWidth: 2,
                borderRadius: 8,
                borderSkipped: false,
                hoverBackgroundColor: 'rgba(99,102,241,0.95)',
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 900,
                easing: 'easeInOutQuart',
            },
            scales: {
                x: {
                    grid: { color: GRID_COLOR, drawBorder: false },
                    ticks: { color: TICK_COLOR, font: { size: 11, weight: '600' } },
                    border: { display: false },
                },
                y: {
                    grid: { color: GRID_COLOR, drawBorder: false },
                    ticks: {
                        color: TICK_COLOR,
                        font: { size: 11 },
                        callback: val => '$' + val.toLocaleString(),
                    },
                    border: { display: false },
                },
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(15,17,38,0.95)',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1,
                    padding: 12,
                    titleFont: { size: 13, weight: '700' },
                    bodyFont: { size: 12 },
                    callbacks: {
                        label: ctx => `  Total: $${ctx.parsed.y.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`,
                    },
                },
            },
        },
    });
}

// ─────────────────────────────────────────────
//  Utility: hex → rgba
// ─────────────────────────────────────────────
function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
}

// Expose to app.js
window.renderCharts = renderCharts;
window.destroyCharts = destroyCharts;
