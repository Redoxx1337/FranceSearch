// ============================================================
// STATE
// ============================================================
let currentType = 'phone';
let currentQuery = '';
let lastData = null;
let historyData = [];
let typeIndex = 0;

const types = [
    { value: 'phone', label: '📱 Phone' },
    { value: 'fio', label: '👤 FIO' },
    { value: 'email', label: '✉️ Email' },
    { value: 'ip', label: '🌐 IP' },
    { value: 'domain', label: '🔗 Domain' },
    { value: 'sherlock', label: '🕵️ Sherlock' },
    { value: 'vk', label: '📸 VK' },
    { value: 'github', label: '🐙 GitHub' },
    { value: 'telegram', label: '💬 Telegram' },
    { value: 'nick', label: '🏷️ Nick' },
    { value: 'inn', label: '📄 INN' },
    { value: 'passport', label: '🛂 Passport' },
    { value: 'auto', label: '🚗 Auto' },
];

// ============================================================
// THEME
// ============================================================
function applyTheme(theme) {
    if (theme === 'light') {
        document.body.classList.add('light');
    } else {
        document.body.classList.remove('light');
    }
    localStorage.setItem('ft_theme', theme);
}

function loadTheme() {
    const saved = localStorage.getItem('ft_theme');
    if (saved === 'light') {
        document.body.classList.add('light');
        document.getElementById('themeSelect').value = 'light';
    } else {
        document.body.classList.remove('light');
        document.getElementById('themeSelect').value = 'dark';
    }
}

// ============================================================
// LANGUAGE
// ============================================================
function applyLang(lang) {
    localStorage.setItem('ft_lang', lang);
    updateLang();
}

function loadLang() {
    const saved = localStorage.getItem('ft_lang');
    if (saved) {
        document.getElementById('langSelect').value = saved;
    }
    updateLang();
}

function updateLang() {
    const lang = document.getElementById('langSelect').value;
    const input = document.getElementById('searchInput');
    const badge = document.getElementById('typeBadge');

    if (lang === 'en') {
        input.placeholder = 'Phone, Email, IP, Domain, Login...';
        document.querySelector('.tabs .tab[data-tab="results"]').textContent = '📊 Results';
        document.querySelector('.tabs .tab[data-tab="history"]').textContent = '📂 History';
        document.querySelector('.footer').textContent = 'France Tool v2.0 · All data from open sources';
        document.querySelector('.empty-history').textContent = 'History is empty';
        document.querySelector('.results-panel .empty').textContent = 'Enter a query and click 🔍';
        document.querySelector('.success-msg .highlight').textContent = 'results';
        document.querySelector('.success-msg .highlight').onclick = () => switchTab('results');
        document.querySelector('.modal-content h2').textContent = '⚙️ Settings';
        document.querySelector('.modal-content .field label').textContent = '🌙 Theme';
        document.querySelector('.modal-content .field:last-child label').textContent = '🌐 Language';
        document.querySelector('.btn-support-dark').textContent = '☕ Support';
        document.querySelector('.btn-save').textContent = 'Close';
        // Обновляем badge
        const type = types.find(t => t.value === currentType);
        if (type) badge.textContent = type.label;
    } else {
        input.placeholder = 'Телефон, Email, IP, Домен, Логин...';
        document.querySelector('.tabs .tab[data-tab="results"]').textContent = '📊 Результаты';
        document.querySelector('.tabs .tab[data-tab="history"]').textContent = '📂 История';
        document.querySelector('.footer').textContent = 'France Tool v2.0 · Все данные из открытых источников';
        document.querySelector('.empty-history').textContent = 'История пуста';
        document.querySelector('.results-panel .empty').textContent = 'Введите запрос и нажмите 🔍';
        document.querySelector('.success-msg .highlight').textContent = 'результаты';
        document.querySelector('.success-msg .highlight').onclick = () => switchTab('results');
        document.querySelector('.modal-content h2').textContent = '⚙️ Настройки';
        document.querySelector('.modal-content .field label').textContent = '🌙 Тема';
        document.querySelector('.modal-content .field:last-child label').textContent = '🌐 Язык';
        document.querySelector('.btn-support-dark').textContent = '☕ Поддержать';
        document.querySelector('.btn-save').textContent = 'Закрыть';
        const type = types.find(t => t.value === currentType);
        if (type) badge.textContent = type.label;
    }
}

// ============================================================
// TYPE CYCLE
// ============================================================
function cycleType() {
    typeIndex = (typeIndex + 1) % types.length;
    currentType = types[typeIndex].value;
    document.getElementById('typeBadge').textContent = types[typeIndex].label;
}

function setType(value) {
    currentType = value;
    const type = types.find(t => t.value === value);
    if (type) {
        document.getElementById('typeBadge').textContent = type.label;
    }
}

// ============================================================
// TABS
// ============================================================
function switchTab(tab) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));

    document.querySelector(`.tab[data-tab="${tab}"]`).classList.add('active');
    document.getElementById(`panel${tab.charAt(0).toUpperCase() + tab.slice(1)}`).classList.add('active');

    if (tab === 'history') {
        renderHistory();
    }
}

// ============================================================
// SETTINGS
// ============================================================
function toggleSettings() {
    document.getElementById('settingsModal').classList.toggle('show');
}

function closeSettings() {
    document.getElementById('settingsModal').classList.remove('show');
}

// ============================================================
// SEARCH
// ============================================================
async function doSearch() {
    const query = document.getElementById('searchInput').value.trim();
    if (!query) {
        alert('Введите запрос');
        return;
    }

    currentQuery = query;

    const resultsPanel = document.getElementById('resultsPanel');
    resultsPanel.innerHTML = '<div class="empty">⏳ Поиск...</div>';

    // Скрываем успешное сообщение
    document.getElementById('successMsg').classList.remove('show');

    try {
        const response = await fetch('/api/search', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                query: query,
                type: currentType
            })
        });

        const data = await response.json();

        if (!data.success || !data.results || Object.keys(data.results).length === 0) {
            resultsPanel.innerHTML = '<div class="empty">❌ Ничего не найдено</div>';
            addHistory(query, currentType, false);
            return;
        }

        // Успешно!
        document.getElementById('successMsg').classList.add('show');

        const entities = data.entities || {};
        const links = data.links || [];
        const rawData = data.results || {};

        lastData = {
            query: query,
            type: currentType,
            entities: entities,
            links: links,
            results: rawData
        };

        addHistory(query, currentType, true);

        // Переключаемся на вкладку результатов
        switchTab('results');

        renderResults(query, entities, links, rawData);

    } catch (e) {
        resultsPanel.innerHTML = `<div class="empty">❌ Ошибка: ${e.message}</div>`;
        addHistory(query, currentType, false);
    }
}

// ============================================================
// RENDER RESULTS
// ============================================================
function renderResults(query, entities, links, rawData) {
    const panel = document.getElementById('resultsPanel');
    const total = Object.values(entities).reduce((a, b) => a + b.length, 0);

    let html = '';

    // Статистика
    const sources = Object.keys(rawData).filter(s => rawData[s] && !rawData[s].error);
    html +=
        `<div style="color:#666;font-size:13px;margin-bottom:12px;">Найдено: ${total} сущностей, ${links.length} связей</div>`;

    // Сущности
    const labels = {
        phones: '📱 Телефоны',
        emails: '✉️ Email',
        urls: '🔗 URL',
        ips: '🌐 IP',
        names: '👤 Имена',
        socials: '🌍 Соцсети',
        addresses: '📍 Адреса'
    };
    const classes = {
        phones: 'phone',
        emails: 'email',
        urls: 'url',
        ips: 'ip',
        names: 'name'
    };

    for (const [key, label] of Object.entries(labels)) {
        if (entities[key] && entities[key].length > 0) {
            html += `<div class="section-title">${label} (${entities[key].length})</div>`;
            entities[key].slice(0, 30).forEach(item => {
                const cls = classes[key] || '';
                html += `<div class="entry"><span class="value ${cls}">${escapeHtml(item)}</span></div>`;
            });
        }
    }

    // Chain
    if (links.length > 0) {
        html += `<div class="report-section"><div class="section-title">🔗 Цепочка связей (${links.length})</div>`;
        links.slice(0, 50).forEach(link => {
            html +=
                `<div class="chain-row"><span class="src">${escapeHtml(link.source)}</span><span class="arr">→</span><span class="tgt">${escapeHtml(link.target)}</span><span class="typ">${escapeHtml(link.type)}</span></div>`;
        });
        if (links.length > 50) {
            html +=
                `<div style="color:#555;font-size:12px;padding:4px 0;">... и ещё ${links.length - 50}</div>`;
        }
        html += `</div>`;
    }

    // Кнопки отчёта
    html += `
            <div class="report-bar">
                <button class="btn" onclick="downloadReport()">📥 HTML Отчёт</button>
                <button class="btn btn-secondary" onclick="downloadJSON()">📊 JSON</button>
            </div>
        `;

    panel.innerHTML = html;
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================================
// HISTORY
// ============================================================
function addHistory(query, type, success) {
    const entry = {
        time: new Date().toLocaleString(),
        query: query,
        type: type,
        success: success
    };
    historyData.unshift(entry);
    if (historyData.length > 100) historyData.pop();
    localStorage.setItem('ft_history', JSON.stringify(historyData));
}

function loadHistory() {
    const saved = localStorage.getItem('ft_history');
    if (saved) {
        try {
            historyData = JSON.parse(saved);
        } catch (e) {
            historyData = [];
        }
    }
}

function renderHistory() {
    const list = document.getElementById('historyList');
    if (historyData.length === 0) {
        list.innerHTML = '<div class="empty-history">История пуста</div>';
        return;
    }

    let html = '';
    historyData.slice(0, 50).forEach(item => {
        const statusClass = item.success ? 'success' : 'fail';
        const statusText = item.success ? '✅ Успешно' : '❌ Ошибка';
        const typeLabel = types.find(t => t.value === item.type)?.label || item.type;
        html += `
                <div class="history-item">
                    <span class="time">${item.time}</span>
                    <span class="query">${escapeHtml(item.query)}</span>
                    <span class="type">${typeLabel}</span>
                    <span class="status ${statusClass}">${statusText}</span>
                </div>
            `;
    });

    list.innerHTML = html;
}

// ============================================================
// DOWNLOAD REPORT
// ============================================================
function downloadReport() {
    if (!lastData) { alert('Сначала выполните поиск'); return; }
    const data = lastData;
    const now = new Date().toISOString().replace(/[:.]/g, '-');

    const html = generateReportHTML(data);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report_${data.query}_${now}.html`;
    a.click();
    URL.revokeObjectURL(url);
}

function downloadJSON() {
    if (!lastData) { alert('Сначала выполните поиск'); return; }
    const data = lastData;
    const now = new Date().toISOString().replace(/[:.]/g, '-');
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `data_${data.query}_${now}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

// ============================================================
// GENERATE REPORT HTML
// ============================================================
function generateReportHTML(data) {
    const now = new Date().toLocaleString();

    let entitiesHTML = '';
    const labels = { phones: '📱 Телефоны', emails: '✉️ Email', urls: '🔗 URL', ips: '🌐 IP', names: '👤 Имена',
        socials: '🌍 Соцсети', addresses: '📍 Адреса' };
    for (const [key, label] of Object.entries(labels)) {
        if (data.entities[key] && data.entities[key].length > 0) {
            entitiesHTML += `<div class="section"><h2>${label} (${data.entities[key].length})</h2><div class="grid">`;
            data.entities[key].slice(0, 30).forEach(item => {
                entitiesHTML += `<div class="item"><div class="val">${escapeHtml(item)}</div></div>`;
            });
            entitiesHTML += '</div></div>';
        }
    }

    let linksHTML = '';
    if (data.links && data.links.length > 0) {
        linksHTML += `<div class="section"><h2>🔗 Цепочка связей (${data.links.length})</h2><div class="chain">`;
        data.links.slice(0, 50).forEach(link => {
            linksHTML +=
                `<div class="chain-row"><span class="src">${escapeHtml(link.source)}</span><span class="arrow">→</span><span class="tgt">${escapeHtml(link.target)}</span><span class="typ">${escapeHtml(link.type)}</span></div>`;
        });
        linksHTML += '</div></div>';
    }

    return `<!DOCTYPE html>
            <html><head><meta charset="UTF-8"><title>France Tool Report</title>
            <style>
            *{margin:0;padding:0;box-sizing:border-box}
            body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#0a0a0a;color:#e0e0e0;padding:30px}
            .container{max-width:1200px;margin:0 auto;background:#0d0d0d;border-radius:16px;padding:30px;border:1px solid #1a1a1a}
            .header{border-bottom:2px solid #1a1a1a;padding-bottom:20px;margin-bottom:30px;display:flex;justify-content:space-between;flex-wrap:wrap}
            .header h1{font-size:24px;font-weight:600;color:#fff}
            .header h1 span{color:#4a9eff}
            .header .meta{color:#666;font-size:13px}
            .section{margin-bottom:25px;background:#111;border-radius:10px;padding:18px 20px;border:1px solid #181818}
            .section h2{font-size:14px;font-weight:600;color:#666;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;border-bottom:1px solid #181818;padding-bottom:10px}
            .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}
            .item{background:#151515;padding:10px 14px;border-radius:6px;font-size:13px;border-left:3px solid #4a9eff;word-break:break-all}
            .item .val{color:#e0e0e0;font-weight:500}
            .chain{background:#0a0a0a;border-radius:8px;padding:14px;border:1px solid #151515}
            .chain-row{display:flex;align-items:center;gap:12px;padding:6px 0;border-bottom:1px solid #111;font-size:13px}
            .chain-row:last-child{border-bottom:none}
            .chain-row .src{color:#4a9eff;font-weight:600}
            .chain-row .arrow{color:#333;font-weight:300;font-size:20px}
            .chain-row .tgt{color:#ffd93d;font-weight:600}
            .chain-row .typ{color:#444;font-size:9px;text-transform:uppercase;background:#151515;padding:1px 10px;border-radius:10px;margin-left:auto}
            .footer{margin-top:25px;padding-top:16px;border-top:2px solid #1a1a1a;color:#333;font-size:11px;text-align:right}
            </style>
            </head>
            <body>
            <div class="container">
            <div class="header"><h1>🔗 <span>FRANCE TOOL</span> Report</h1><div class="meta">${data.type.toUpperCase()} · ${escapeHtml(data.query)} · ${now}</div></div>
            <div class="section"><h2>Запрос</h2><div style="font-size:15px;color:#fff;">${escapeHtml(data.query)}</div><div style="color:#555;font-size:12px;margin-top:4px;">Тип: ${data.type.toUpperCase()}</div></div>
            ${entitiesHTML}
            ${linksHTML}
            <div class="footer">France Tool v2.0 · ${now}</div>
            </div>
            </body></html>`;
}

// ============================================================
// ENTER KEY
// ============================================================
document.getElementById('searchInput').addEventListener('keydown', function(e) {
    if (e.key === 'Enter') doSearch();
});

// ============================================================
// INIT
// ============================================================
window.onload = function() {
    loadTheme();
    loadLang();
    loadHistory();
    renderHistory();

    // Устанавливаем первый тип
    const type = types[0];
    document.getElementById('typeBadge').textContent = type.label;
    currentType = type.value;

    document.getElementById('searchInput').focus();
};