// 数据存储键
const STORAGE_KEY = 'milkTeaRecords';

// 当前日历显示的年月
let currentCalendarYear = new Date().getFullYear();
let currentCalendarMonth = new Date().getMonth();
let selectedDate = null;

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    initCalendar();
    initForm();
    loadRecords();
    updateStats();
});

// 初始化日历
function initCalendar() {
    // 默认选中今天
    const today = new Date();
    selectedDate = formatDateString(today);
    
    renderCalendar();
    updateDateDetail();

    // 月份切换
    document.getElementById('prevMonth').addEventListener('click', function() {
        currentCalendarMonth--;
        if (currentCalendarMonth < 0) {
            currentCalendarMonth = 11;
            currentCalendarYear--;
        }
        renderCalendar();
    });

    document.getElementById('nextMonth').addEventListener('click', function() {
        currentCalendarMonth++;
        if (currentCalendarMonth > 11) {
            currentCalendarMonth = 0;
            currentCalendarYear++;
        }
        renderCalendar();
    });
}

// 初始化表单
function initForm() {
    const form = document.getElementById('teaForm');
    const btnDrunk = document.getElementById('btnDrunk');
    const btnNotDrunk = document.getElementById('btnNotDrunk');
    const btnCancel = document.getElementById('btnCancel');

    // 点击"喝了"按钮
    btnDrunk.addEventListener('click', function() {
        form.style.display = 'flex';
        document.querySelector('.quick-actions').style.display = 'none';
    });

    // 点击"没喝"按钮
    btnNotDrunk.addEventListener('click', function() {
        saveNotDrinkRecord();
    });

    // 取消按钮
    btnCancel.addEventListener('click', function() {
        form.style.display = 'none';
        document.querySelector('.quick-actions').style.display = 'flex';
        form.reset();
    });

    // 表单提交
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        handleFormSubmit();
    });
}

// 保存"没喝"记录
function saveNotDrinkRecord() {
    const record = {
        id: Date.now(),
        date: selectedDate,
        hasDrunk: false
    };

    saveRecord(record);
    showToast('记录已保存！');
}

// 处理表单提交
function handleFormSubmit() {
    const brand = document.getElementById('brand').value.trim();
    const drinkName = document.getElementById('drinkName').value.trim();
    const price = parseFloat(document.getElementById('price').value) || 0;
    const note = document.getElementById('note').value.trim();

    if (!brand) {
        alert('请输入品牌名称');
        return;
    }

    const record = {
        id: Date.now(),
        date: selectedDate,
        hasDrunk: true,
        brand: brand,
        drinkName: drinkName,
        price: price,
        note: note
    };

    saveRecord(record);

    // 重置表单
    document.getElementById('teaForm').reset();
    document.getElementById('teaForm').style.display = 'none';
    document.querySelector('.quick-actions').style.display = 'flex';

    showToast('记录已保存！');
}

// 保存记录到本地存储
function saveRecord(record) {
    const records = getRecords();
    records.unshift(record);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    
    // 刷新显示
    loadRecords();
    updateStats();
    renderCalendar();
    updateDateDetail();
}

// 获取所有记录
function getRecords() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

// 删除记录（确保全局可访问）
window.deleteRecord = function(id) {
    if (confirm('确定要删除这条记录吗？')) {
        let records = getRecords();
        records = records.filter(r => r.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
        loadRecords();
        updateStats();
        renderCalendar();
        updateDateDetail();
        showToast('记录已删除');
    }
}

// 渲染日历
function renderCalendar() {
    const calendarGrid = document.getElementById('calendarGrid');
    const calendarTitle = document.getElementById('calendarTitle');
    
    // 更新标题
    calendarTitle.textContent = `${currentCalendarYear}年${currentCalendarMonth + 1}月`;
    
    // 获取当月第一天和最后一天
    const firstDay = new Date(currentCalendarYear, currentCalendarMonth, 1);
    const lastDay = new Date(currentCalendarYear, currentCalendarMonth + 1, 0);
    
    // 获取第一天是星期几（0=周日）
    const firstDayOfWeek = firstDay.getDay();
    
    // 获取当月天数
    const daysInMonth = lastDay.getDate();
    
    // 获取上月天数
    const prevMonthLastDay = new Date(currentCalendarYear, currentCalendarMonth, 0);
    const daysInPrevMonth = prevMonthLastDay.getDate();
    
    // 获取所有记录
    const records = getRecords();
    const recordsByDate = {};
    records.forEach(record => {
        if (!recordsByDate[record.date]) {
            recordsByDate[record.date] = [];
        }
        recordsByDate[record.date].push(record);
    });
    
    // 生成日历HTML
    let html = '';
    
    // 星期标题
    const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
    weekdays.forEach(day => {
        html += `<div class="calendar-day weekday-header">${day}</div>`;
    });
    
    // 上月的日期（填充）
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
        const day = daysInPrevMonth - i;
        html += `<div class="calendar-day other-month"><span class="calendar-day-number">${day}</span></div>`;
    }
    
    // 当月的日期
    const today = new Date();
    const todayStr = formatDateString(today);
    
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(currentCalendarYear, currentCalendarMonth, day);
        const dateStr = formatDateString(date);
        const hasRecord = recordsByDate[dateStr] && recordsByDate[dateStr].length > 0;
        const isToday = dateStr === todayStr;
        const isSelected = dateStr === selectedDate;
        
        let classes = 'calendar-day';
        if (hasRecord) classes += ' has-record';
        if (isToday) classes += ' today';
        if (isSelected) classes += ' selected';
        
        html += `
            <div class="${classes}" data-date="${dateStr}" onclick="selectDate('${dateStr}')">
                <span class="calendar-day-number">${day}</span>
                ${hasRecord ? '<div class="calendar-day-indicator"></div>' : ''}
            </div>
        `;
    }
    
    // 下月的日期（填充）
    const remainingCells = 42 - (firstDayOfWeek + daysInMonth);
    for (let day = 1; day <= remainingCells; day++) {
        html += `<div class="calendar-day other-month"><span class="calendar-day-number">${day}</span></div>`;
    }
    
    calendarGrid.innerHTML = html;
}

// 选择日期（确保全局可访问）
window.selectDate = function(dateStr) {
    selectedDate = dateStr;
    renderCalendar();
    updateDateDetail();
}

// 更新日期详情和表单
function updateDateDetail() {
    const date = new Date(selectedDate);
    const displayDate = `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
    
    // 更新标题
    document.getElementById('detailDateTitle').textContent = displayDate;
    
    // 获取当天记录
    const records = getRecords();
    const dateRecords = records.filter(r => r.date === selectedDate);
    const todayRecordsContainer = document.getElementById('todayRecords');
    
    // 显示已有记录
    if (dateRecords.length === 0) {
        todayRecordsContainer.innerHTML = '';
    } else {
        let html = '';
        dateRecords.forEach(record => {
            if (!record.hasDrunk) {
                html += `
                    <div class="today-record-item no-drink">
                        <div class="today-record-brand">没喝奶茶</div>
                        <button class="btn-delete-small" onclick="deleteRecord(${record.id})">删除</button>
                    </div>
                `;
            } else {
                html += `
                    <div class="today-record-item">
                        <div class="today-record-header">
                            <span class="today-record-brand">${escapeHtml(record.brand)}</span>
                            <span class="today-record-price">¥${record.price.toFixed(2)}</span>
                        </div>
                        ${record.drinkName ? `<div class="today-record-drink">${escapeHtml(record.drinkName)}</div>` : ''}
                        ${record.note ? `<div class="today-record-note">💭 ${escapeHtml(record.note)}</div>` : ''}
                        <button class="btn-delete-small" onclick="deleteRecord(${record.id})">删除</button>
                    </div>
                `;
            }
        });
        todayRecordsContainer.innerHTML = html;
    }
    
    // 重置表单状态
    document.getElementById('teaForm').style.display = 'none';
    document.getElementById('teaForm').reset();
    document.querySelector('.quick-actions').style.display = 'flex';
}

// 格式化日期为字符串 (YYYY-MM-DD)
function formatDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// 加载并显示历史记录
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
                        <div class="record-brand">没喝奶茶</div>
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
    
    // 计算本月花费
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthRecords = drunkRecords.filter(record => {
        const recordDate = new Date(record.date);
        return recordDate.getMonth() === currentMonth && 
               recordDate.getFullYear() === currentYear;
    });
    const monthAmount = monthRecords.reduce((sum, record) => sum + (record.price || 0), 0);

    document.getElementById('totalCups').textContent = totalCups;
    document.getElementById('totalAmount').textContent = totalAmount.toFixed(2);
    document.getElementById('monthAmount').textContent = monthAmount.toFixed(2);
}

// 格式化日期显示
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
