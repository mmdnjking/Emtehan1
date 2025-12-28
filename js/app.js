const API_URL = 'http://localhost:3000/invoices';
const invoicesContainer = document.getElementById('invoicesContainer');
const invoiceDetail = document.getElementById('invoiceDetail');
const invoiceForm = document.getElementById('invoiceForm');
const modal = document.getElementById('invoiceModal');
const addInvoiceBtn = document.getElementById('addInvoiceBtn');
const cancelBtn = document.getElementById('cancelBtn');
const saveListBtn = document.getElementById('saveListBtn'); // دکمه ذخیره
const totalInvoicesSpan = document.getElementById('totalInvoices');
const selectedCountSpan = document.getElementById('selectedCount');

let invoices = [];
let selectedInvoices = new Set();

async function fetchInvoices() {
    try {
        const response = await fetch(API_URL);
        invoices = await response.json();
        renderInvoices();
        renderSelectedInvoicesTable();
        updateCounters();
    } catch (error) {
        console.error('خطا در دریافت داده‌ها:', error);
    }
}

function renderInvoices() {
    invoicesContainer.innerHTML = '';
    invoices.forEach(invoice => {
        const invoiceItem = document.createElement('div');
        invoiceItem.className = `character ${selectedInvoices.has(invoice.id) ? 'active' : ''}`;
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'invoice-checkbox';
        checkbox.checked = selectedInvoices.has(invoice.id);
        
        checkbox.addEventListener('click', (e) => {
            e.stopPropagation();
        });
        
        checkbox.addEventListener('change', () => {
            toggleInvoice(invoice.id);
        });
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'character-content';
        contentDiv.innerHTML = `
            <div class="invoice-number">${invoice.invoiceNumber}</div>
            <h2 class="character-name">${invoice.customerName}</h2>
            <p class="character-status">
                <span class="${invoice.paid ? 'status-paid' : 'status-pending'}"></span>
                ${invoice.paid ? 'پرداخت شده' : 'پرداخت نشده'}
            </p>
            <p class="invoice-meta">${Number(invoice.amount).toLocaleString()} ریال • ${new Date(invoice.date).toLocaleDateString('fa-IR')}</p>
        `;
        
        invoiceItem.appendChild(checkbox);
        invoiceItem.appendChild(contentDiv);
        invoicesContainer.appendChild(invoiceItem);
    });
}

// ✅ دکمه ذخیره لیست فاکتور
saveListBtn.onclick = () => {
    if (invoices.length === 0) {
        alert('❌ لیست فاکتورها خالی است!');
        return;
    }
    
    // دانلود فایل JSON
    const dataStr = JSON.stringify(invoices, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `فاکتورها_${new Date().toLocaleDateString('fa-IR')}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    alert(`✅ ${invoices.length} فاکتور با موفقیت ذخیره شد!`);
};

function renderSelectedInvoicesTable() {
    const selectedInvoicesData = invoices.filter(inv => selectedInvoices.has(inv.id));
    
    if (selectedInvoicesData.length === 0) {
        invoiceDetail.innerHTML = `
            <div class="invoice-table-container">
                <h2 class="table-title">🛒 فاکتورهای انتخاب‌شده</h2>
                <div class="empty-state">هیچ فاکتوری انتخاب نشده</div>
            </div>
        `;
        return;
    }

    const allItems = [];
    let totalSum = 0;
    
    selectedInvoicesData.forEach(invoice => {
        if (invoice.items && invoice.items.length > 0) {
            invoice.items.forEach(item => {
                const itemTotal = item.price * item.quantity;
                totalSum += itemTotal;
                allItems.push({
                    ...item,
                    invoiceNumber: invoice.invoiceNumber,
                    customerName: invoice.customerName
                });
            });
        } else {
            totalSum += invoice.amount;
            allItems.push({
                id: `inv-${invoice.id}`,
                name: invoice.description || 'بدون آیتم',
                price: invoice.amount,
                quantity: 1,
                productId: '-',
                invoiceNumber: invoice.invoiceNumber,
                customerName: invoice.customerName
            });
        }
    });

    invoiceDetail.innerHTML = `
        <div class="invoice-table-container">
            <div class="invoice-header">
                <h2 class="table-title">🛒 فاکتورهای انتخاب‌شده (${selectedInvoicesData.length})</h2>
                <div class="invoice-summary">
                    <span class="total-amount">جمع کل: ${Number(totalSum).toLocaleString()} ریال</span>
                </div>
            </div>
            
            <div class="table-wrapper">
                <table class="invoice-table">
                    <thead>
                        <tr>
                            <th>شماره فاکتور</th>
                            <th>مشتری</th>
                            <th>شناسه کالا</th>
                            <th>نام کالا</th>
                            <th>فی (ریال)</th>
                            <th>تعداد</th>
                            <th>جمع (ریال)</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${allItems.map((item, index) => `
                            <tr>
                                <td>${item.invoiceNumber}</td>
                                <td>${item.customerName}</td>
                                <td>${item.productId}</td>
                                <td>${item.name}</td>
                                <td>${Number(item.price).toLocaleString()}</td>
                                <td>${item.quantity}</td>
                                <td>${Number(item.price * item.quantity).toLocaleString()}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function toggleInvoice(id) {
    if (selectedInvoices.has(id)) {
        selectedInvoices.delete(id);
    } else {
        selectedInvoices.add(id);
    }
    
    renderInvoices();
    renderSelectedInvoicesTable();
    updateCounters();
}

function updateCounters() {
    totalInvoicesSpan.textContent = invoices.length;
    selectedCountSpan.textContent = selectedInvoices.size;
}

invoiceForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(invoiceForm);
    const newInvoice = {
        customerName: formData.get('customerName'),
        amount: parseInt(formData.get('amount')),
        invoiceNumber: formData.get('invoiceNumber'),
        description: formData.get('description'),
        date: new Date().toISOString(),
        paid: false,
        items: []
    };

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newInvoice)
        });
        const savedInvoice = await response.json();
        invoices.push(savedInvoice);
        renderInvoices();
        renderSelectedInvoicesTable();
        updateCounters();
        modal.style.display = 'none';
        invoiceForm.reset();
    } catch (error) {
        console.error('خطا در ذخیره فاکتور:', error);
    }
});

addInvoiceBtn.onclick = () => modal.style.display = 'block';
cancelBtn.onclick = () => {
    modal.style.display = 'none';
    invoiceForm.reset();
};
window.onclick = (e) => {
    if (e.target === modal) {
        modal.style.display = 'none';
        invoiceForm.reset();
    }
};

document.querySelector('.header-search').addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    const filtered = invoices.filter(inv => 
        inv.customerName.toLowerCase().includes(query) || 
        inv.invoiceNumber.toLowerCase().includes(query)
    );
    
    invoicesContainer.innerHTML = '';
    filtered.forEach(invoice => {
        const invoiceItem = document.createElement('div');
        invoiceItem.className = `character ${selectedInvoices.has(invoice.id) ? 'active' : ''}`;
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'invoice-checkbox';
        checkbox.checked = selectedInvoices.has(invoice.id);
        
        checkbox.addEventListener('click', (e) => {
            e.stopPropagation();
        });
        
        checkbox.addEventListener('change', () => {
            toggleInvoice(invoice.id);
        });
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'character-content';
        contentDiv.innerHTML = `
            <div class="invoice-number">${invoice.invoiceNumber}</div>
            <h2 class="character-name">${invoice.customerName}</h2>
            <p class="character-status">
                <span class="${invoice.paid ? 'status-paid' : 'status-pending'}"></span>
                ${invoice.paid ? 'پرداخت شده' : 'پرداخت نشده'}
            </p>
            <p class="invoice-meta">${Number(invoice.amount).toLocaleString()} ریال • ${new Date(invoice.date).toLocaleDateString('fa-IR')}</p>
        `;
        
        invoiceItem.appendChild(checkbox);
        invoiceItem.appendChild(contentDiv);
        invoicesContainer.appendChild(invoiceItem);
    });
});

fetchInvoices();