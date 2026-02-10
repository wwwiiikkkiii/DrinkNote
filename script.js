// 数据存储键
const STORAGE_KEY = 'milkTeaRecords';

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    initForm();
    loadRecords();
    updateStats();
    updateBrandStats();
});

// 初始化表单
function initForm() {
    const form = document.getElementById('teaForm');
    const hasDrunkRadios = document.querySelectorAll('input[name="hasDrunk"]');
    const detailsSection = document.getElementById('detailsSection');
    const dateInput = document.getElementById('date');

    // 设置默认日期为今天
    dateInput.valueAsDate = new Date();

    // 监听是否喝了奶茶的选择
    hasDrunkRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            if (this.value === 'yes') {
                detailsSection.classList.remove('hidden');
            } else {
                detailsSection.classList.add('hidden');
            }
        });
    });

    // 表单提交
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        handleFormSubmit();
    });

    // 清空所有记录
    document.getElementById('clearAll').addEventListener('click', function() {
        if (confirm('确定要清空所有记录吗？此操作不可恢复！')) {
            localStorage.removeItem(STORAGE_KEY);
            loadRecords();
            updateStats();
            updateBrandStats();
        }
    });
}

// 处理表单提交
function handleFormSubmit() {
    const hasDrunk = document.querySelector('input[name="hasDrunk"]:checked').value;
    const date = document.getElementById('date').value;

    const record = {
        id: Date.now(),
        date: date,
        hasDrunk: hasDrunk === 'yes'
    };

    if (hasDrunk === 'yes') {
        const brand = document.getElementById('brand').value.trim();
        const drinkName = document.getElementById('drinkName').value.trim();
        const price = parseFloat(document.getElementById('price').value) || 0;
        const note = document.getElementById('note').value.trim();

        if (!brand) {
            alert('请输入品牌名称');
            return;
        }

        record.brand = brand;
        record.drinkName = drinkName;
        record.price = price;
        record.note = note;
    }

    // 保存记录
    saveRecord(record);

    // 重置表单
    document.getElementById('teaForm').reset();
    document.getElementById('date').valueAsDate = new Date();
    document.getElementById('detailsSection').classList.remove('hidden');
    document.querySelector('input[name="hasDrunk"][value="yes"]').checked = true;

    // 刷新显示
    loadRecords();
    updateStats();
    updateBrandStats();

    // 显示提示
    showToast('记录已保存！');
}

// 保存记录到本地存储
function saveRecord(record) {
    const records = getRecords();
    records.unshift(record);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

// 获取所有记录
function getRecords() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

// 删除记录
function deleteRecord(id) {
    if (confirm('确定要删除这条记录吗？')) {
        let records = getRecords();
        records = records.filter(r => r.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
        loadRecords();
        updateStats();
        updateBrandStats();
        showToast('记录已删除');
    }
}

// 加载并显示记录
function loadRecords() {
    const records = getRecords();
    const recordsList = document.getElementById('recordsList');

    if (records.length === 0) {
        recordsList.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🧋</div>
                <p>还没有记录哦，快来添加第一条吧！</p>
            </div>
        `;
        return;
    }

    recordsList.innerHTML = records.map(record => {
        if (!record.hasDrunk) {
            return `
                <div class="record-item no-drink">
                    <div class="record-header">
                        <div class="record-brand">今天没喝奶茶</div>
                    </div>
                    <div class="record-meta">
                        <span>${formatDate(record.date)}</span>
                    </div>
                    <button class="btn-delete" onclick="deleteRecord(${record.id})">删除</button>
                </div>
            `;
        }

        return `
            <div class="record-item">
                <div class="record-header">
                    <div class="record-brand">${escapeHtml(record.brand)}</div>
                    <div class="record-price">¥${record.price.toFixed(2)}</div>
                </div>
                ${record.drinkName ? `<div class="record-drink-name">${escapeHtml(record.drinkName)}</div>` : ''}
                ${record.note ? `<div class="record-note">💭 ${escapeHtml(record.note)}</div>` : ''}
                <div class="record-meta">
                    <span>${formatDate(record.date)}</span>
                </div>
                <button class="btn-delete" onclick="deleteRecord(${record.id})">删除</button>
            </div>
        `;
    }).join('');
}

// 更新统计数据
function updateStats() {
    const records = getRecords();
    const drunkRecords = records.filter(r => r.hasDrunk);
    
    const totalCups = drunkRecords.length;
    const totalAmount = drunkRecords.reduce((sum, record) => sum + (record.price || 0), 0);

    document.getElementById('totalCups').textContent = totalCups;
    document.getElementById('totalAmount').textContent = totalAmount.toFixed(2);
}

// 更新品牌统计
function updateBrandStats() {
    const records = getRecords();
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    // 筛选本月记录
    const monthRecords = records.filter(record => {
        if (!record.hasDrunk) return false;
        const recordDate = new Date(record.date);
        return recordDate.getMonth() === currentMonth && 
               recordDate.getFullYear() === currentYear;
    });

    // 统计各品牌
    const brandMap = {};
    monthRecords.forEach(record => {
        const brand = record.brand;
        if (!brandMap[brand]) {
            brandMap[brand] = {
                count: 0,
                amount: 0
            };
        }
        brandMap[brand].count++;
        brandMap[brand].amount += record.price || 0;
    });

    // 转换为数组并排序
    const brandStats = Object.entries(brandMap)
        .map(([name, data]) => ({
            name,
            count: data.count,
            amount: data.amount
        }))
        .sort((a, b) => b.count - a.count);

    // 显示统计
    const brandStatsContainer = document.getElementById('brandStats');
    
    if (brandStats.length === 0) {
        brandStatsContainer.innerHTML = `
            <div class="empty-state">
                <p style="font-size: 14px;">本月还没有消费记录</p>
            </div>
        `;
        return;
    }

    const maxCount = brandStats[0].count;
    
    brandStatsContainer.innerHTML = brandStats.map(stat => `
        <div class="brand-stat-item">
            <div class="brand-stat-header">
                <span class="brand-name">${escapeHtml(stat.name)}</span>
                <span class="brand-count">${stat.count}杯 / ¥${stat.amount.toFixed(2)}</span>
            </div>
            <div class="brand-bar">
                <div class="brand-bar-fill" style="width: ${(stat.count / maxCount * 100)}%"></div>
            </div>
        </div>
    `).join('');
}

// 格式化日期
function formatDate(dateStr) {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const yesterdayOnly = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());

    if (dateOnly.getTime() === todayOnly.getTime()) {
        return '今天';
    } else if (dateOnly.getTime() === yesterdayOnly.getTime()) {
        return '昨天';
    } else {
        const month = date.getMonth() + 1;
        const day = date.getDate();
        return `${month}月${day}日`;
    }
}

// 转义HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// 显示提示消息
function showToast(message) {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 15px 30px;
        border-radius: 10px;
        font-size: 16px;
        z-index: 9999;
        animation: fadeInOut 2s ease-in-out;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);

    // 添加动画样式
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeInOut {
            0% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
            20% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
            80% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
            100% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
        }
    `;
    document.head.appendChild(style);

    setTimeout(() => {
        document.body.removeChild(toast);
        document.head.removeChild(style);
    }, 2000);
}
