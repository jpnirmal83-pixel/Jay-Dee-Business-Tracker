const products = [];
const sales = [];
const costs = [];

const productForm = document.getElementById("productForm");
const productIdField = document.getElementById("productId");
const productNameField = document.getElementById("productName");
const productPriceField = document.getElementById("productPrice");
const targetQtyField = document.getElementById("targetQuantity");
const productTableBody = document.querySelector("#productTable tbody");
const targetTotalValue = document.getElementById("targetTotalValue");
const resetProductFormBtn = document.getElementById("resetProductForm");

const saleForm = document.getElementById("saleForm");
const saleDateField = document.getElementById("saleDate");
const saleProductField = document.getElementById("saleProduct");
const saleQtyField = document.getElementById("saleQuantity");
const salePriceField = document.getElementById("salePrice");
const saleValueField = document.getElementById("saleValue");
const dailySalesTableBody = document.querySelector("#dailySalesTable tbody");
const monthlySalesTableBody = document.querySelector("#monthlySalesTable tbody");
const saleSummaryTotal = document.getElementById("saleSummaryTotal");

const financeStartField = document.getElementById("financeStart");
const financeEndField = document.getElementById("financeEnd");
const costDateField = document.getElementById("costDate");
const costAmountField = document.getElementById("costAmount");
const addCostBtn = document.getElementById("addCostBtn");
const financeSaleTotal = document.getElementById("financeSaleTotal");
const financeCostTotal = document.getElementById("financeCostTotal");
const financeProfitTotal = document.getElementById("financeProfitTotal");
const financeTableBody = document.querySelector("#financeTable tbody");
const clearFinanceFilterBtn = document.getElementById("clearFinanceFilter");

const reportStartField = document.getElementById("reportStart");
const reportEndField = document.getElementById("reportEnd");
const refreshReportBtn = document.getElementById("refreshReport");
const resetReportBtn = document.getElementById("resetReport");
const reportSaleTotal = document.getElementById("reportSaleTotal");
const reportCostTotal = document.getElementById("reportCostTotal");
const reportProfitTotal = document.getElementById("reportProfitTotal");
const reportList = document.getElementById("reportList");
const reportTableBody = document.querySelector("#reportTable tbody");
const exportPdfBtn = document.getElementById("exportPdfBtn");

let barChart;
let pieChart;

document.addEventListener("DOMContentLoaded", () => {
    setToday(saleDateField);
    setToday(costDateField);
    setToday(reportEndField);
    setFirstDayOfMonth(reportStartField);
    setFirstDayOfMonth(financeStartField);
    setToday(financeEndField);

    attachEvents();
    refreshAllViews();
});

function attachEvents() {
    productForm.addEventListener("submit", handleProductSubmit);
    resetProductFormBtn.addEventListener("click", resetProductForm);

    saleForm.addEventListener("submit", handleSaleSubmit);
    saleProductField.addEventListener("change", updateSalePriceDisplay);
    saleQtyField.addEventListener("input", updateSaleValueDisplay);

    addCostBtn.addEventListener("click", handleAddCost);
    financeStartField.addEventListener("change", updateFinanceView);
    financeEndField.addEventListener("change", updateFinanceView);
    clearFinanceFilterBtn.addEventListener("click", clearFinanceFilters);

    refreshReportBtn.addEventListener("click", updateReportView);
    resetReportBtn.addEventListener("click", clearReportFilters);
    exportPdfBtn.addEventListener("click", exportReportToPdf);
}

function handleProductSubmit(event) {
    event.preventDefault();
    const name = productNameField.value.trim();
    const price = Number(productPriceField.value);
    const targetQty = Number(targetQtyField.value);

    if (!name || price < 0 || targetQty < 0) return;

    const id = productIdField.value || crypto.randomUUID();
    const existingIndex = products.findIndex((p) => p.id === id);
    const product = { id, name, price, targetQty };

    if (existingIndex > -1) {
        products[existingIndex] = product;
    } else {
        products.push(product);
    }

    resetProductForm();
    renderProducts();
    syncProductDropdown();
}

function resetProductForm() {
    productForm.reset();
    productIdField.value = "";
}

function renderProducts() {
    productTableBody.innerHTML = "";
    products.forEach((product, idx) => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${idx + 1}</td>
            <td>${product.name}</td>
            <td>${formatCurrency(product.price)}</td>
            <td>${product.targetQty}</td>
            <td>${formatCurrency(product.price * product.targetQty)}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-link text-primary" data-action="edit" data-id="${product.id}">Edit</button>
                <button class="btn btn-sm btn-link text-danger" data-action="delete" data-id="${product.id}">Delete</button>
            </td>
        `;
        productTableBody.appendChild(row);
    });
    productTableBody.querySelectorAll("button").forEach((btn) =>
        btn.addEventListener("click", handleProductAction)
    );
    targetTotalValue.textContent = formatCurrency(
        products.reduce((acc, item) => acc + item.price * item.targetQty, 0)
    );
}

function handleProductAction(event) {
    const { action, id } = event.currentTarget.dataset;
    if (action === "edit") {
        const product = products.find((p) => p.id === id);
        if (!product) return;
        productIdField.value = product.id;
        productNameField.value = product.name;
        productPriceField.value = product.price;
        targetQtyField.value = product.targetQty;
        productNameField.focus();
    } else if (action === "delete") {
        const index = products.findIndex((p) => p.id === id);
        if (index > -1) {
            products.splice(index, 1);
            renderProducts();
            syncProductDropdown();
        }
    }
}

function syncProductDropdown() {
    saleProductField.innerHTML = `<option value="">Select product</option>`;
    products.forEach((product) => {
        const option = document.createElement("option");
        option.value = product.id;
        option.textContent = product.name;
        option.dataset.price = product.price;
        saleProductField.appendChild(option);
    });
    updateSalePriceDisplay();
}

function handleSaleSubmit(event) {
    event.preventDefault();
    const date = saleDateField.value;
    const productId = saleProductField.value;
    const qty = Number(saleQtyField.value);

    if (!date || !productId || qty <= 0) return;
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    sales.push({
        id: crypto.randomUUID(),
        date,
        productId,
        productName: product.name,
        price: product.price,
        qty,
        total: product.price * qty,
    });

    saleForm.reset();
    setToday(saleDateField);
    renderSales();
    updateFinanceView();
    updateReportView();
}

function renderSales() {
    dailySalesTableBody.innerHTML = "";
    sales
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .forEach((sale) => {
            const row = document.createElement("tr");
            row.innerHTML = `
            <td>${sale.date}</td>
            <td>${sale.productName}</td>
            <td>${sale.qty}</td>
            <td>${formatCurrency(sale.price)}</td>
            <td>${formatCurrency(sale.total)}</td>
        `;
            dailySalesTableBody.appendChild(row);
        });

    saleSummaryTotal.textContent = formatCurrency(
        sales.reduce((acc, item) => acc + item.total, 0)
    );

    const monthlyMap = sales.reduce((acc, sale) => {
        const key = sale.date.slice(0, 7);
        if (!acc[key]) acc[key] = { qty: 0, total: 0 };
        acc[key].qty += sale.qty;
        acc[key].total += sale.total;
        return acc;
    }, {});

    monthlySalesTableBody.innerHTML = "";
    Object.entries(monthlyMap)
        .sort((a, b) => (a[0] < b[0] ? 1 : -1))
        .forEach(([month, details]) => {
            const row = document.createElement("tr");
            row.innerHTML = `
            <td>${month}</td>
            <td>${details.qty}</td>
            <td>${formatCurrency(details.total)}</td>
        `;
            monthlySalesTableBody.appendChild(row);
        });
}

function updateSalePriceDisplay() {
    const productId = saleProductField.value;
    const product = products.find((p) => p.id === productId);
    const price = product ? product.price : 0;
    salePriceField.value = price ? formatCurrency(price) : "";
    updateSaleValueDisplay();
}

function updateSaleValueDisplay() {
    const qty = Number(saleQtyField.value) || 0;
    const productId = saleProductField.value;
    const product = products.find((p) => p.id === productId);
    const total = product ? product.price * qty : 0;
    saleValueField.value = total ? formatCurrency(total) : "";
}

function handleAddCost() {
    const date = costDateField.value;
    const amount = Number(costAmountField.value);
    if (!date || amount <= 0) return;

    costs.push({
        id: crypto.randomUUID(),
        date,
        amount,
    });

    costAmountField.value = "";
    updateFinanceView();
    updateReportView();
}

function clearFinanceFilters() {
    financeStartField.value = "";
    financeEndField.value = "";
    updateFinanceView();
}

function updateFinanceView() {
    const filteredSales = filterByDateRange(sales, financeStartField.value, financeEndField.value);
    const filteredCosts = filterByDateRange(costs, financeStartField.value, financeEndField.value);

    const saleTotal = filteredSales.reduce((acc, item) => acc + item.total, 0);
    const costTotal = filteredCosts.reduce((acc, item) => acc + item.amount, 0);
    const profitTotal = saleTotal - costTotal;

    financeSaleTotal.textContent = formatCurrency(saleTotal);
    financeCostTotal.textContent = formatCurrency(costTotal);
    financeProfitTotal.textContent = formatCurrency(profitTotal);

    const dateMap = {};

    filteredSales.forEach((sale) => {
        if (!dateMap[sale.date]) dateMap[sale.date] = { sale: 0, cost: 0 };
        dateMap[sale.date].sale += sale.total;
    });

    filteredCosts.forEach((cost) => {
        if (!dateMap[cost.date]) dateMap[cost.date] = { sale: 0, cost: 0 };
        dateMap[cost.date].cost += cost.amount;
    });

    const rows = Object.entries(dateMap)
        .sort((a, b) => new Date(b[0]) - new Date(a[0]))
        .map(([date, values]) => ({
            date,
            sale: values.sale,
            cost: values.cost,
            profit: values.sale - values.cost,
        }));

    financeTableBody.innerHTML = "";
    rows.forEach((row) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${row.date}</td>
            <td>${formatCurrency(row.sale)}</td>
            <td>${formatCurrency(row.cost)}</td>
            <td class="${row.profit >= 0 ? "text-success" : "text-danger"}">
                ${formatCurrency(row.profit)}
            </td>
        `;
        financeTableBody.appendChild(tr);
    });
}

function updateReportView() {
    const filteredSales = filterByDateRange(sales, reportStartField.value, reportEndField.value);
    const filteredCosts = filterByDateRange(costs, reportStartField.value, reportEndField.value);

    const saleTotal = filteredSales.reduce((acc, item) => acc + item.total, 0);
    const costTotal = filteredCosts.reduce((acc, item) => acc + item.amount, 0);
    const profitTotal = saleTotal - costTotal;

    reportSaleTotal.textContent = formatCurrency(saleTotal);
    reportCostTotal.textContent = formatCurrency(costTotal);
    reportProfitTotal.textContent = formatCurrency(profitTotal);

    reportList.innerHTML = `
        <li class="list-group-item d-flex justify-content-between">
            Total Sales <span>${formatCurrency(saleTotal)}</span>
        </li>
        <li class="list-group-item d-flex justify-content-between">
            Total Costs <span>${formatCurrency(costTotal)}</span>
        </li>
        <li class="list-group-item d-flex justify-content-between">
            Net Profit <span class="${profitTotal >= 0 ? "text-success" : "text-danger"}">${formatCurrency(profitTotal)}</span>
        </li>
    `;

    const reportMap = {};
    filteredSales.forEach((sale) => {
        if (!reportMap[sale.date]) reportMap[sale.date] = { sale: 0, cost: 0 };
        reportMap[sale.date].sale += sale.total;
    });
    filteredCosts.forEach((cost) => {
        if (!reportMap[cost.date]) reportMap[cost.date] = { sale: 0, cost: 0 };
        reportMap[cost.date].cost += cost.amount;
    });

    const sortedReport = Object.entries(reportMap).sort(
        (a, b) => new Date(b[0]) - new Date(a[0])
    );
    reportTableBody.innerHTML = "";
    sortedReport.forEach(([date, values]) => {
        const profit = values.sale - values.cost;
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${date}</td>
            <td>${formatCurrency(values.sale)}</td>
            <td>${formatCurrency(values.cost)}</td>
            <td class="${profit >= 0 ? "text-success" : "text-danger"}">${formatCurrency(profit)}</td>
        `;
        reportTableBody.appendChild(row);
    });

    updateCharts(saleTotal, costTotal, profitTotal);
}

function updateCharts(saleTotal, costTotal, profitTotal) {
    const barCtx = document.getElementById("barChart").getContext("2d");
    const pieCtx = document.getElementById("pieChart").getContext("2d");

    const barData = {
        labels: ["Sale", "Cost", "Profit"],
        datasets: [
            {
                label: "Amount",
                data: [saleTotal, costTotal, profitTotal],
                backgroundColor: ["#4f46e5", "#f97316", "#22c55e"],
            },
        ],
    };

    if (barChart) {
        barChart.data = barData;
        barChart.update();
    } else {
        barChart = new Chart(barCtx, {
            type: "bar",
            data: barData,
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true,
                    },
                },
            },
        });
    }

    const pieData = {
        labels: ["Cost", "Profit"],
        datasets: [
            {
                data: [costTotal, Math.max(profitTotal, 0)],
                backgroundColor: ["#f97316", "#22c55e"],
            },
        ],
    };

    if (pieChart) {
        pieChart.data = pieData;
        pieChart.update();
    } else {
        pieChart = new Chart(pieCtx, {
            type: "pie",
            data: pieData,
        });
    }
}

async function exportReportToPdf() {
    const preview = document.getElementById("reportPreview");
    const canvas = await html2canvas(preview, { scale: 2 });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new window.jspdf.jsPDF("p", "mm", "a4");
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    pdf.addImage(imgData, "PNG", 10, 10, pdfWidth - 20, pdfHeight);
    pdf.save("business-report.pdf");
}

function clearReportFilters() {
    reportStartField.value = "";
    reportEndField.value = "";
    updateReportView();
}

function refreshAllViews() {
    renderProducts();
    syncProductDropdown();
    renderSales();
    updateFinanceView();
    updateReportView();
}

function filterByDateRange(list, start, end) {
    return list.filter((item) => {
        if (!item.date) return false;
        if (start && item.date < start) return false;
        if (end && item.date > end) return false;
        return true;
    });
}

function setToday(input) {
    if (!input) return;
    input.value = new Date().toISOString().split("T")[0];
}

function setFirstDayOfMonth(input) {
    if (!input) return;
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    input.value = firstDay.toISOString().split("T")[0];
}

function formatCurrency(value) {
    return Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
        value || 0
    );
}

