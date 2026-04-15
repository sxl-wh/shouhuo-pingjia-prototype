/**
 * 集团物流3PL服务评价平台 - 原型脚本
 * 包含：页面导航、状态管理、数据存储
 */

// 应用状态
const AppState = {
    // 当前页面
    currentPage: '00-门店工作台',

    // 用户信息
    user: {
        id: 'store_001',
        name: '中心店',
        code: 'SDZZ001',
        avatar: ''
    },

    // 门店数据
    storeData: {
        // 待收车数量
        pendingCheckCount: 5,
        // 待回复数量
        pendingReplyCount: 16,
        // 已完成数量
        completedCount: 142,
        // 评价列表
        evaluationList: [],
        // 收车记录
        vehicleCheckList: [],
        // 物流列表
        logisticsList: []
    },

    // 当前操作的车辆
    currentVehicle: null,

    // 当前评价数据
    currentEvaluation: {
        vehicleId: '',
        vehiclePlate: '',
        warehouse: '',
        loadingNo: '',
        selectedDepartments: [],
        dimensions: {
            dim1: { score: 15, mode: 'ai' },  // 配送时效
            dim2: { score: 40, mode: 'ai' },  // 商品完好
            dim3: { score: 30, mode: 'manual' },  // 配送准确（默认人工）
            dim4: { score: 15, mode: 'manual' }   // 服务规范
        },
        photos: [],
        status: 'draft'  // draft, submitted, replied
    },

    // 物流仓库列表
    warehouses: [
        { id: 'wh_001', name: '威海仓', evalCount: 326, score: 89.2, replyRate: 96, issueRate: 8, trend: 'up' },
        { id: 'wh_002', name: '青岛仓', evalCount: 285, score: 87.5, replyRate: 94, issueRate: 12, trend: 'up' },
        { id: 'wh_003', name: '烟台仓', evalCount: 248, score: 85.8, replyRate: 88, issueRate: 15, trend: 'down' },
        { id: 'wh_004', name: '济南仓', evalCount: 198, score: 83.2, replyRate: 82, issueRate: 18, trend: 'down' },
        { id: 'wh_005', name: '临沂仓', evalCount: 156, score: 80.5, replyRate: 75, issueRate: 22, trend: 'flat' }
    ],

    // 收货工作进度
    receivingProgress: {
        totalLoadings: 156,
        evaluated: 142,
        pendingReply: 16,
        replied: 126
    },

    // 收车检查进度
    checkProgress: {
        totalVehicles: 156,
        checked: 148,
        pendingReview: 8
    }
};

// 页面路由配置
const PageRoutes = {
    '00-门店工作台': 'pages/00-门店工作台.html',
    '01-选择车辆': 'pages/01-选择车辆.html',
    '01-温度检查': 'pages/01-温度检查.html',
    '02-选择收货车辆': 'pages/02-选择收货车辆.html',
    '02-评价发起': 'pages/02-评价发起.html',
    '03-追加评价': 'pages/03-追加评价.html',
    '04-评价列表': 'pages/04-评价列表.html',
    '04-回复详情': 'pages/04-回复详情.html',
    '05-物流待回复': 'pages/05-物流待回复.html',
    '06-移动端看板': 'pages/06-移动端看板.html',
    '07-PC数据看板': 'pages/07-PC数据看板.html'
};

// 初始化
function initApp() {
    // 加载本地存储的数据
    loadState();
    // 绑定导航事件
    bindNavigationEvents();
    // 初始化当前页面
    showPage(AppState.currentPage);
    console.log('应用初始化完成');
}

// 加载状态
function loadState() {
    const savedState = localStorage.getItem('appState');
    if (savedState) {
        try {
            const parsed = JSON.parse(savedState);
            Object.assign(AppState.storeData, parsed.storeData || {});
            Object.assign(AppState.receivingProgress, parsed.receivingProgress || {});
            Object.assign(AppState.checkProgress, parsed.checkProgress || {});
        } catch (e) {
            console.error('加载状态失败:', e);
        }
    }
}

// 保存状态
function saveState() {
    const stateToSave = {
        storeData: AppState.storeData,
        receivingProgress: AppState.receivingProgress,
        checkProgress: AppState.checkProgress
    };
    localStorage.setItem('appState', JSON.stringify(stateToSave));
}

// 导航到页面
function navigateTo(pageName, params = {}) {
    AppState.currentPage = pageName;

    // 保存参数
    if (Object.keys(params).length > 0) {
        AppState.currentParams = params;
    }

    showPage(pageName);
    saveState();
}

// 显示页面
function showPage(pageName) {
    const pagePath = PageRoutes[pageName];
    if (!pagePath) {
        console.error('页面不存在:', pageName);
        return;
    }

    // 加载页面内容
    fetch(pagePath)
        .then(response => response.text())
        .then(html => {
            document.getElementById('app').innerHTML = html;
            // 触发页面初始化
            onPageLoaded(pageName);
        })
        .catch(error => {
            console.error('加载页面失败:', error);
            // 如果是file协议，尝试直接显示
            document.getElementById('app').innerHTML = `
                <div class="page-container">
                    <div class="p-4 text-center text-gray-500">
                        <p>页面加载失败，请确保在服务器环境下运行</p>
                        <p class="text-sm mt-2">或直接打开: ${pagePath}</p>
                    </div>
                </div>
            `;
        });
}

// 页面加载完成后
function onPageLoaded(pageName) {
    // 隐藏加载状态
    hideLoading();

    // 根据页面类型执行初始化
    switch (pageName) {
        case '00-门店工作台':
            initWorkbenchPage();
            break;
        case '01-选择车辆':
            initSelectVehiclePage();
            break;
        case '01-温度检查':
            initCheckPage();
            break;
        case '02-选择收货车辆':
            initSelectReceivePage();
            break;
        case '02-评价发起':
            initEvaluationPage();
            break;
        case '03-追加评价':
            initAppendEvaluationPage();
            break;
        case '04-评价列表':
            initEvaluationListPage();
            break;
        case '04-回复详情':
            initReplyDetailPage();
            break;
        case '05-物流待回复':
            initLogisticsReplyPage();
            break;
        case '06-移动端看板':
            initDashboardPage();
            break;
        case '07-PC数据看板':
            initPCDashboardPage();
            break;
    }

    // 绑定通用事件
    bindCommonEvents();
}

// 绑定导航事件
function bindNavigationEvents() {
    // 返回按钮
    document.addEventListener('click', function(e) {
        if (e.target.closest('.back-btn')) {
            history.back();
        }
    });
}

// 绑定通用事件
function bindCommonEvents() {
    // 底部导航切换
    document.querySelectorAll('.bottom-nav-item').forEach(item => {
        item.addEventListener('click', function() {
            const page = this.dataset.page;
            if (page) {
                navigateTo(page);
            }
        });
    });
}

// ==================== 页面初始化函数 ====================

// 门店工作台
function initWorkbenchPage() {
    // 更新统计数据
    updateText('pending-check-count', AppState.checkProgress.totalVehicles - AppState.checkProgress.checked);
    updateText('pending-reply-count', AppState.receivingProgress.pendingReply);
    updateText('completed-count', AppState.receivingProgress.evaluated);
}

// 选择车辆（收车）
function initSelectVehiclePage() {
    const vehicleList = [
        { id: 'v1', plate: '鲁K66666', warehouse: '威海仓', loadingNo: 'WZZB20250401001', temp: '正常', status: 'pending' },
        { id: 'v2', plate: '鲁K77777', warehouse: '烟台仓', loadingNo: 'WZZB20250401002', temp: '正常', status: 'pending' },
        { id: 'v3', plate: '鲁K88888', warehouse: '青岛仓', loadingNo: 'WZZB20250401003', temp: '偏高', status: 'pending' }
    ];

    renderVehicleList('vehicle-list', vehicleList, 'check');
}

// 选择收货车辆
function initSelectReceivePage() {
    const vehicleList = [
        { id: 'v1', plate: '鲁K66666', warehouse: '威海仓', loadingNo: 'WZZB20250401001', driver: '赵师傅', status: 'checked', departments: ['冻品组', '水果组', '干货组'], evaluatedDepts: ['冻品组'] },
        { id: 'v2', plate: '鲁K77777', warehouse: '烟台仓', loadingNo: 'WZZB20250401002', driver: '王师傅', status: 'checked', departments: ['日配组', '饮料组'], evaluatedDepts: [] }
    ];

    renderVehicleList('vehicle-list', vehicleList, 'evaluate');
}

// 温度检查
function initCheckPage() {
    const params = AppState.currentParams || {};
    AppState.currentVehicle = params.vehicle || {
        id: 'v1', plate: '鲁K66666', warehouse: '威海仓', loadingNo: 'WZZB20250401001'
    };

    updateText('vehicle-plate', AppState.currentVehicle.plate);
    updateText('loading-no', AppState.currentVehicle.loadingNo);
    updateText('warehouse', AppState.currentVehicle.warehouse);
}

// 评价发起
function initEvaluationPage() {
    const params = AppState.currentParams || {};
    if (params.vehicle) {
        AppState.currentVehicle = params.vehicle;
    }

    updateText('vehicle-plate', AppState.currentVehicle?.plate || '鲁K66666');
    updateText('loading-no', AppState.currentVehicle?.loadingNo || 'WZZB20250401001');

    // 初始化柜组选择
    initDepartmentSelect();

    // 初始化模式切换
    initModeToggle();

    // 初始化评分计算
    initScoreCalculation();
}

// 追加评价
function initAppendEvaluationPage() {
    updateText('original-score', '92');
    updateText('current-score', '92');
}

// 评价列表
function initEvaluationListPage() {
    const list = [
        { id: 'e1', plate: '鲁K66666', loadingNo: 'WZZB20250401001', score: 92, status: 'replied', date: '2026-04-01', replyContent: '已确认问题，将加强配送管理' },
        { id: 'e2', plate: '鲁K77777', loadingNo: 'WZZB20250401002', score: 85, status: 'pending', date: '2026-04-01' },
        { id: 'e3', plate: '鲁K88888', loadingNo: 'WZZB20250401003', score: 78, status: 'replied', date: '2026-03-31', replyContent: '非常抱歉给您带来不便' }
    ];

    renderEvaluationList('evaluation-list', list);
}

// 回复详情
function initReplyDetailPage() {
    const params = AppState.currentParams || {};
    const evaluation = params.evaluation || {
        id: 'e1', plate: '鲁K66666', loadingNo: 'WZZB20250401001',
        score: 92, status: 'replied', date: '2026-04-01',
        replyContent: '已确认问题，将加强配送管理',
        replyTime: '2026-04-01 14:30'
    };

    updateText('eval-plate', evaluation.plate);
    updateText('eval-loading-no', evaluation.loadingNo);
    updateText('eval-score', evaluation.score);
    updateText('eval-date', evaluation.date);
    updateText('reply-content', evaluation.replyContent);
    updateText('reply-time', evaluation.replyTime);
}

// 物流待回复
function initLogisticsReplyPage() {
    const list = [
        { id: 'e1', store: '中心店', plate: '鲁K66666', loadingNo: 'WZZB20250401001', score: 78, status: 'pending', date: '2026-04-01', issues: ['商品破损', '包装破损'] },
        { id: 'e2', store: '中心店', plate: '鲁K88888', loadingNo: 'WZZB20250401003', score: 65, status: 'pending', date: '2026-04-01', issues: ['漏发商品', '数量不足'] },
        { id: 'e3', store: '东门店', plate: '鲁K99999', loadingNo: 'WZZB20250401004', score: 82, status: 'replied', date: '2026-03-31', replyContent: '已补发商品' }
    ];

    renderLogisticsList('logistics-list', list);
}

// 移动端看板
function initDashboardPage() {
    // 更新收货进度
    updateText('total-loadings', AppState.receivingProgress.totalLoadings);
    updateText('evaluated-count', AppState.receivingProgress.evaluated);
    updateText('pending-reply', AppState.receivingProgress.pendingReply);
    updateText('replied-count', AppState.receivingProgress.replied);

    // 更新收车进度
    updateText('total-vehicles', AppState.checkProgress.totalVehicles);
    updateText('checked-count', AppState.checkProgress.checked);
    updateText('pending-review', AppState.checkProgress.pendingReview);

    // 渲染仓库排名
    renderWarehouseRanking('warehouse-ranking');
}

// PC数据看板
function initPCDashboardPage() {
    // PC版数据看板初始化
    console.log('PC数据看板初始化');
}

// ==================== 渲染函数 ====================

// 渲染车辆列表
function renderVehicleList(containerId, vehicles, action) {
    const container = document.getElementById(containerId);
    if (!container) return;

    let html = '';
    vehicles.forEach(v => {
        const statusClass = v.status === 'checked' ? 'badge-success' : 'badge-warning';
        const statusText = v.status === 'checked' ? '已检查' : '待检查';

        let deptHtml = '';
        if (v.departments) {
            deptHtml = `
                <div class="mt-2">
                    <div class="text-xs text-gray-500 mb-1">关联柜组</div>
                    <div class="flex flex-wrap gap-1">
                        ${v.departments.map(d => {
                            const isEvaluated = v.evaluatedDepts && v.evaluatedDepts.includes(d);
                            return `<span class="px-2 py-0.5 rounded text-xs ${isEvaluated ? 'bg-success/10 text-success' : 'bg-brand/10 text-brand'}">${d}${isEvaluated ? ' ✓' : ''}</span>`;
                        }).join('')}
                    </div>
                </div>
            `;
        }

        let actionBtn = '';
        if (action === 'check') {
            actionBtn = `<button class="btn btn-primary" onclick="navigateToCheck('${v.id}')">收车检查</button>`;
        } else if (action === 'evaluate') {
            const canEvaluate = v.status === 'checked';
            actionBtn = `<button class="btn ${canEvaluate ? 'btn-primary' : 'btn-outline'}" ${canEvaluate ? '' : 'disabled'} onclick="navigateToEvaluate('${v.id}')">评价</button>`;
        }

        html += `
            <div class="card">
                <div class="flex justify-between items-start mb-2">
                    <div class="flex items-center">
                        <div class="w-10 h-10 rounded-lg flex items-center justify-center mr-3" style="background: ${action === 'check' ? '#EFF6FF' : '#F0FDF4'}">
                            <i class="fas ${action === 'check' ? 'fa-snowflake' : 'fa-truck'}" style="color: ${action === 'check' ? '#3B82F6' : '#0D904F'}"></i>
                        </div>
                        <div>
                            <div class="font-medium">${v.plate}</div>
                            <div class="text-xs text-gray-400">${v.loadingNo}</div>
                        </div>
                    </div>
                    <span class="badge ${statusClass}">${statusText}</span>
                </div>
                <div class="text-xs text-gray-500 flex items-center gap-3">
                    <span><i class="fas fa-warehouse mr-1"></i>${v.warehouse}</span>
                    ${v.temp ? `<span><i class="fas fa-thermometer-half mr-1"></i>${v.temp}</span>` : ''}
                    ${v.driver ? `<span><i class="fas fa-user mr-1"></i>${v.driver}</span>` : ''}
                </div>
                ${deptHtml}
                <div class="mt-3 flex justify-between items-center">
                    <span class="text-xs text-gray-400">${v.warehouse} → 中心店</span>
                    ${actionBtn}
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

// 渲染评价列表
function renderEvaluationList(containerId, evaluations) {
    const container = document.getElementById(containerId);
    if (!container) return;

    let html = '';
    evaluations.forEach(e => {
        const statusConfig = {
            'pending': { class: 'badge-warning', text: '待回复' },
            'replied': { class: 'badge-success', text: '已回复' }
        };
        const status = statusConfig[e.status] || statusConfig['pending'];

        html += `
            <div class="card pointer" onclick="navigateToReplyDetail('${e.id}')">
                <div class="flex justify-between items-start mb-2">
                    <div class="flex items-center">
                        <div class="w-10 h-10 rounded-lg flex items-center justify-center mr-3 bg-brand/10">
                            <i class="fas fa-truck text-brand"></i>
                        </div>
                        <div>
                            <div class="font-medium">${e.plate}</div>
                            <div class="text-xs text-gray-400">${e.loadingNo}</div>
                        </div>
                    </div>
                    <div class="text-right">
                        <div class="text-xl font-bold text-brand">${e.score}</div>
                        <span class="badge ${status.class}">${status.text}</span>
                    </div>
                </div>
                <div class="text-xs text-gray-400">${e.date}</div>
                ${e.replyContent ? `<div class="mt-2 text-sm text-gray-600 p-2 bg-gray-50 rounded">${e.replyContent}</div>` : ''}
            </div>
        `;
    });

    container.innerHTML = html;
}

// 渲染物流列表
function renderLogisticsList(containerId, list) {
    const container = document.getElementById(containerId);
    if (!container) return;

    let html = '';
    list.forEach(item => {
        const statusConfig = {
            'pending': { class: 'badge-warning', text: '待回复' },
            'replied': { class: 'badge-success', text: '已回复' }
        };
        const status = statusConfig[item.status] || statusConfig['pending'];

        html += `
            <div class="card">
                <div class="flex justify-between items-start mb-2">
                    <div>
                        <div class="font-medium">${item.store}</div>
                        <div class="text-xs text-gray-400">${item.loadingNo}</div>
                    </div>
                    <span class="badge ${status.class}">${status.text}</span>
                </div>
                <div class="flex items-center gap-3 mb-2">
                    <span class="text-lg font-bold">${item.plate}</span>
                    <span class="text-xl font-bold text-brand">${item.score}</span>
                </div>
                <div class="flex flex-wrap gap-1 mb-2">
                    ${item.issues.map(i => `<span class="tag">${i}</span>`).join('')}
                </div>
                <div class="flex justify-between items-center mt-3">
                    <span class="text-xs text-gray-400">${item.date}</span>
                    <button class="btn btn-primary btn-sm" onclick="showReplyModal('${item.id}')">回复</button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

// 渲染仓库排名
function renderWarehouseRanking(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    let html = `
        <div class="flex items-center justify-between py-2 border-b text-xs text-gray-400">
            <span class="w-10">排名</span>
            <span class="flex-1">仓库</span>
            <span class="w-14 text-center">评价数</span>
            <span class="w-14 text-right">评分</span>
            <span class="w-14 text-right">回复率</span>
            <span class="w-14 text-right">问题率</span>
            <span class="w-10 text-right">趋势</span>
        </div>
    `;

    AppState.warehouses.forEach((w, index) => {
        const rankClass = index === 0 ? 'rank-1' : index === 1 ? 'rank-2' : index === 2 ? 'rank-3' : 'rank-default';
        const replyRateColor = w.replyRate >= 90 ? 'text-success' : w.replyRate >= 80 ? 'text-warning' : 'text-danger';
        const trendIcon = w.trend === 'up' ? 'fa-arrow-up text-success' : w.trend === 'down' ? 'fa-arrow-down text-danger' : 'fa-minus text-gray-400';

        html += `
            <div class="flex items-center justify-between py-3 border-b border-gray-50 text-xs">
                <span class="w-10"><span class="rank-badge ${rankClass}">${index + 1}</span></span>
                <span class="flex-1 font-medium text-gray-800">${w.name}</span>
                <span class="w-14 text-center text-gray-600">${w.evalCount}</span>
                <span class="w-14 text-right font-medium text-brand">${w.score}</span>
                <span class="w-14 text-right ${replyRateColor}">${w.replyRate}%</span>
                <span class="w-14 text-right text-gray-500">${w.issueRate}%</span>
                <span class="w-10 text-right"><i class="fas ${trendIcon}"></i></span>
            </div>
        `;
    });

    container.innerHTML = html;
}

// ==================== 柜组选择 ====================

let departmentSelectOpen = false;

function initDepartmentSelect() {
    const departments = ['冻品组', '水果组', '干货组', '日配组', '乳品组', '饮料组', '粮油组', '调味组', '零食组', '洗护组', '生鲜组', '熟食组', '糕点组', '文具组', '家电组', '厨具组'];

    const container = document.getElementById('options-list');
    if (!container) return;

    container.innerHTML = departments.map(d => `
        <label class="flex items-center p-2 rounded hover:bg-gray-50 cursor-pointer">
            <input type="checkbox" class="w-4 h-4 text-brand rounded mr-3" value="${d}" onchange="updateSelectedDepartments()">
            <span class="text-sm text-gray-700">${d}</span>
        </label>
    `).join('');
}

function toggleDepartmentSelect() {
    const panel = document.getElementById('dropdown-panel');
    const arrow = document.getElementById('dropdown-arrow');
    departmentSelectOpen = !departmentSelectOpen;

    if (departmentSelectOpen) {
        panel.classList.remove('hidden');
        arrow.style.transform = 'rotate(180deg)';
    } else {
        panel.classList.add('hidden');
        arrow.style.transform = 'rotate(0deg)';
    }
}

function updateSelectedDepartments() {
    const checked = document.querySelectorAll('#options-list input[type="checkbox"]:checked');
    const tagsContainer = document.getElementById('selected-tags');
    const selectedText = document.getElementById('selected-text');
    const count = checked.length;

    AppState.currentEvaluation.selectedDepartments = Array.from(checked).map(cb => cb.value);

    if (count > 0) {
        selectedText.innerHTML = `已选择 <span class="text-brand font-medium">${count}</span> 个柜组`;
        selectedText.className = 'text-sm text-gray-700';
        tagsContainer.innerHTML = Array.from(checked).map(cb => {
            const label = cb.nextElementSibling.textContent;
            return `<span class="inline-flex items-center px-2 py-1 bg-brand/10 text-brand rounded text-xs">${label}</span>`;
        }).join('');
    } else {
        selectedText.innerHTML = '请选择柜组（可多选）';
        selectedText.className = 'text-sm text-gray-500';
        tagsContainer.innerHTML = '';
    }
}

function filterDepartments(query) {
    const options = document.querySelectorAll('#options-list label');
    options.forEach(label => {
        const text = label.querySelector('span').textContent.toLowerCase();
        label.style.display = text.includes(query.toLowerCase()) ? '' : 'none';
    });
}

function selectAllDepartments() {
    const checkboxes = document.querySelectorAll('#options-list input[type="checkbox"]');
    checkboxes.forEach(cb => {
        if (cb.closest('label').style.display !== 'none') {
            cb.checked = true;
        }
    });
    updateSelectedDepartments();
}

// ==================== 模式切换 ====================

function initModeToggle() {
    // 默认设置为人工模式
    switchMode('dim3', 'manual');
    switchMode('dim4', 'manual');
}

function switchMode(dim, mode) {
    const buttons = document.querySelectorAll(`[data-dim="${dim}"] .mode-btn`);
    const contents = document.querySelectorAll(`.mode-content[data-dim="${dim}"]`);

    buttons.forEach(btn => {
        if (btn.dataset.mode === mode) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    contents.forEach(content => {
        if (content.dataset.mode === mode) {
            content.classList.remove('hidden');
        } else {
            content.classList.add('hidden');
        }
    });

    AppState.currentEvaluation.dimensions[dim].mode = mode;
}

// ==================== 评分计算 ====================

function initScoreCalculation() {
    // 初始化各项评分
    calcDim1Score();
    calcDim2Score();
    calcDim3Score();
}

function calcDim1Score() {
    const arrivalInput = document.getElementById('arrival-time');
    if (!arrivalInput) return;

    const expectedTime = '14:30';
    const arrivalTime = arrivalInput.value || expectedTime;

    const [expectedH, expectedM] = expectedTime.split(':').map(Number);
    const [arrivalH, arrivalM] = arrivalTime.split(':').map(Number);

    const expectedMinutes = expectedH * 60 + expectedM;
    const arrivalMinutes = arrivalH * 60 + arrivalM;

    const diff = arrivalMinutes - expectedMinutes;
    let score = 15;

    if (diff > 0) {
        score = diff > 120 ? 0 : Math.max(0, 15 - Math.floor(diff / 30) * 3);
    }

    const scoreEl = document.getElementById('dim1-score');
    if (scoreEl) {
        scoreEl.textContent = score;
        scoreEl.className = score === 15 ? 'text-lg font-bold text-success' : 'text-lg font-bold text-warning';
    }

    AppState.currentEvaluation.dimensions.dim1.score = score;
    updateTotalScore();
}

function calcDim2Score() {
    const damaged = parseInt(document.getElementById('dim2_破损数量')?.value) || 0;
    const packaging = parseInt(document.getElementById('dim2_包装问题')?.value) || 0;
    const quality = parseInt(document.getElementById('dim2_质量问题')?.value) || 0;

    const damagedScore = damaged > 10 ? 0 : 10 - damaged;
    const packagingScore = packaging > 5 ? 0 : 5 - packaging;
    const qualityScore = quality > 3 ? 0 : 15 - quality * 5;
    const coldChainScore = 10; // 冷链固定10分

    const total = damagedScore + coldChainScore + packagingScore + qualityScore;

    // 更新显示
    if (document.getElementById('dim2_破损扣分')) document.getElementById('dim2_破损扣分').textContent = damaged > 10 ? 10 : damaged;
    if (document.getElementById('dim2_破损得分')) document.getElementById('dim2_破损得分').textContent = damagedScore;

    if (document.getElementById('dim2_包装扣分')) document.getElementById('dim2_包装扣分').textContent = packaging > 5 ? 5 : packaging;
    if (document.getElementById('dim2_包装得分')) document.getElementById('dim2_包装得分').textContent = packagingScore;

    if (document.getElementById('dim2_质量扣分')) document.getElementById('dim2_质量扣分').textContent = quality > 3 ? 15 : quality * 5;
    if (document.getElementById('dim2_质量得分')) document.getElementById('dim2_质量得分').textContent = qualityScore;

    const totalEl = document.getElementById('dim2_total');
    if (totalEl) totalEl.textContent = total;

    AppState.currentEvaluation.dimensions.dim2.score = total;
    updateTotalScore();
}

function calcDim3Score() {
    const wrong = parseInt(document.getElementById('dim3_错发数量')?.value) || 0;
    const missing = parseInt(document.getElementById('dim3_漏发数量')?.value) || 0;

    const wrongScore = wrong > 5 ? 0 : 15 - wrong * 2;
    const missingScore = missing > 5 ? 0 : 15 - missing * 3;
    const total = wrongScore + missingScore;

    if (document.getElementById('dim3_错发扣分')) document.getElementById('dim3_错发扣分').textContent = wrong > 5 ? 15 : wrong * 2;
    if (document.getElementById('dim3_错发得分')) document.getElementById('dim3_错发得分').textContent = wrongScore;

    if (document.getElementById('dim3_漏发扣分')) document.getElementById('dim3_漏发扣分').textContent = missing > 5 ? 15 : missing * 3;
    if (document.getElementById('dim3_漏发得分')) document.getElementById('dim3_漏发得分').textContent = missingScore;

    const totalEl = document.getElementById('dim3_total');
    if (totalEl) totalEl.textContent = total;

    AppState.currentEvaluation.dimensions.dim3.score = total;
    updateTotalScore();
}

function updateTotalScore() {
    const dims = AppState.currentEvaluation.dimensions;
    const total = dims.dim1.score + dims.dim2.score + dims.dim3.score + dims.dim4.score;

    const totalEl = document.getElementById('total-score');
    if (totalEl) {
        totalEl.textContent = total;
    }
}

// ==================== 照片上传 ====================

let photoCount = 0;
const maxPhotos = 9;

function addPhoto() {
    if (photoCount >= maxPhotos) {
        alert('最多只能上传9张图片');
        return;
    }

    const container = document.getElementById('photo-upload');
    const addBtn = document.getElementById('add-photo-btn');
    if (!container) return;

    const newPhoto = document.createElement('div');
    newPhoto.className = 'photo-item';
    newPhoto.innerHTML = `
        <i class="fas fa-image text-gray-300 text-2xl"></i>
        <div class="photo-remove" onclick="removePhoto(this)">
            <i class="fas fa-times"></i>
        </div>
    `;

    container.insertBefore(newPhoto, addBtn);
    photoCount++;

    if (photoCount >= maxPhotos) {
        addBtn.style.display = 'none';
    }

    AppState.currentEvaluation.photos.push({ id: Date.now() });
}

function removePhoto(btn) {
    btn.parentElement.remove();
    photoCount--;

    const addBtn = document.getElementById('add-photo-btn');
    if (addBtn) addBtn.style.display = '';

    AppState.currentEvaluation.photos.pop();
}

// ==================== 导航函数 ====================

function navigateToCheck(vehicleId) {
    const vehicles = [
        { id: 'v1', plate: '鲁K66666', warehouse: '威海仓', loadingNo: 'WZZB20250401001' },
        { id: 'v2', plate: '鲁K77777', warehouse: '烟台仓', loadingNo: 'WZZB20250401002' },
        { id: 'v3', plate: '鲁K88888', warehouse: '青岛仓', loadingNo: 'WZZB20250401003' }
    ];
    const vehicle = vehicles.find(v => v.id === vehicleId);
    navigateTo('01-温度检查', { vehicle });
}

function navigateToEvaluate(vehicleId) {
    const vehicles = [
        { id: 'v1', plate: '鲁K66666', warehouse: '威海仓', loadingNo: 'WZZB20250401001' },
        { id: 'v2', plate: '鲁K77777', warehouse: '烟台仓', loadingNo: 'WZZB20250401002' }
    ];
    const vehicle = vehicles.find(v => v.id === vehicleId);
    navigateTo('02-评价发起', { vehicle });
}

function navigateToReplyDetail(evaluationId) {
    const evaluations = [
        { id: 'e1', plate: '鲁K66666', loadingNo: 'WZZB20250401001', score: 92, status: 'replied', date: '2026-04-01', replyContent: '已确认问题，将加强配送管理', replyTime: '2026-04-01 14:30' },
        { id: 'e2', plate: '鲁K77777', loadingNo: 'WZZB20250401002', score: 85, status: 'pending', date: '2026-04-01' },
        { id: 'e3', plate: '鲁K88888', loadingNo: 'WZZB20250401003', score: 78, status: 'replied', date: '2026-03-31', replyContent: '非常抱歉给您带来不便' }
    ];
    const evaluation = evaluations.find(e => e.id === evaluationId);
    navigateTo('04-回复详情', { evaluation });
}

// ==================== 提交评价 ====================

function submitEvaluation() {
    // 验证
    if (AppState.currentEvaluation.selectedDepartments.length === 0) {
        alert('请选择评价柜组');
        return;
    }

    // 保存评价
    const evaluation = {
        ...AppState.currentEvaluation,
        id: 'eval_' + Date.now(),
        submitTime: new Date().toISOString(),
        status: 'submitted'
    };

    AppState.storeData.evaluationList.push(evaluation);

    // 更新进度
    AppState.receivingProgress.evaluated++;
    AppState.receivingProgress.pendingReply++;

    saveState();

    alert('评价提交成功！');

    // 返回首页
    navigateTo('00-门店工作台');
}

// ==================== 工具函数 ====================

function updateText(elementId, text) {
    const el = document.getElementById(elementId);
    if (el) el.textContent = text;
}

function showLoading() {
    const loader = document.getElementById('loading');
    if (loader) loader.classList.remove('hidden');
}

function hideLoading() {
    const loader = document.getElementById('loading');
    if (loader) loader.classList.add('hidden');
}

// ==================== 初始化 ====================

document.addEventListener('DOMContentLoaded', initApp);
