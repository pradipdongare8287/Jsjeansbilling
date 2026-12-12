
const STORAGE_KEY = "jsJeansBillingData";

let savedProducts = [];
let billProducts = [];
let billHistory = [];
let savedBillSignature = "";

let currentBillNumber = "BILL-" + Date.now();
// =================================
// HTML ELEMENTS
// =================================

const masterProductForm = document.getElementById("masterProductForm");
const sizePriceContainer = document.getElementById("sizePriceContainer");
const addSizeBtn = document.getElementById("addSizeBtn");

const productSelect = document.getElementById("productSelect");
const sizeSelect = document.getElementById("sizeSelect");
const productRate = document.getElementById("productRate");
const productQty = document.getElementById("productQty");
const productForm = document.getElementById("productForm");

const billItems = document.getElementById("billItems");
const grandTotal = document.getElementById("grandTotal");

const exportBackupBtn = document.getElementById("exportBackupBtn");
const importBackupBtn = document.getElementById("importBackupBtn");
const backupFile = document.getElementById("backupFile");

const saveBillBtn = document.getElementById("saveBillBtn");
const paymentMode = document.getElementById("paymentMode");

const downloadExcelBtn = document.getElementById("downloadExcelBtn");


// =================================
// HTML ESCAPE
// =================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function(char) {

        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[char];

    });

}


// =================================
// LOAD DATA
// =================================


function loadData() {

    try {

        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));

        if (data) {

            // LOAD SAVED PRODUCTS
            savedProducts = Array.isArray(data.products)
                ? data.products
                : [];

            // CLEAR PREVIOUS RUNNING BILL
            billProducts = [];

            // LOAD OLD BILL HISTORY
            billHistory = Array.isArray(data.billHistory)
                ? data.billHistory
                : [];

            // CLEAR PREVIOUS BILL SIGNATURE
            savedBillSignature = "";

        } else {

            savedProducts = [];
            billProducts = [];
            billHistory = [];
            savedBillSignature = "";

        }

    } catch (error) {

        console.error("Data loading error:", error);

        savedProducts = [];
        billProducts = [];
        billHistory = [];
        savedBillSignature = "";

    }

}



// =================================
// SAVE DATA
// =================================

function saveData() {

    localStorage.setItem(STORAGE_KEY, JSON.stringify({

        products: savedProducts,
        billProducts: billProducts,
        billHistory: billHistory,
        savedBillSignature: savedBillSignature

    }));

}


// =================================
// CREATE BILL SIGNATURE
// =================================

function createBillSignature() {

    return JSON.stringify({

        products: billProducts,
        paymentMode: paymentMode.value

    });

}


// =================================
// ADD SIZE ROW
// =================================


function addSizeRow() {

    const row = document.createElement("div");

    row.className = "size-price-row";

    row.innerHTML = `
        <input type="text" class="productSize"
               placeholder="साईज (M, L, 32)" required>

        <input type="number" class="productPrice"
               placeholder="किंमत ₹" min="0.01"
               step="0.01" required>

        <input type="number" class="productStock"
               placeholder="स्टॉक संख्या" min="0"
               step="1" required>
    `;

    sizePriceContainer.appendChild(row);

}



// =================================
// ADD SIZE BUTTON
// =================================

addSizeBtn.addEventListener("click", function() {

    addSizeRow();

});


// =================================
// SAVE PRODUCT + ADD EXISTING SIZE
// =================================


addSizeBtn.addEventListener("click", function() {

    addSizeRow();

});


masterProductForm.addEventListener("submit", function(e) {

    e.preventDefault();

    const name = document.getElementById("masterProductName").value.trim();

    if (!name) {
        alert("Enter product name!");
        return;
    }

    const rows = sizePriceContainer.querySelectorAll(".size-price-row");

    const newSizes = [];

    const usedSizes = new Set();

    for (const row of rows) {

        const size = row.querySelector(".productSize").value.trim();

        const price = Number(row.querySelector(".productPrice").value);

        const stockInput = row.querySelector(".productStock");
        const stock = Number(stockInput.value);

        if (
            !size ||
            !Number.isFinite(price) ||
            price <= 0 ||
            stockInput.value.trim() === "" ||
            !Number.isInteger(stock) ||
            stock < 0
        ) {
            alert("Enter valid size, price and stock!");
            return;
        }

        if (usedSizes.has(size.toLowerCase())) {
            alert("Duplicate size found in this form!");
            return;
        }

        usedSizes.add(size.toLowerCase());

        newSizes.push({

            size: size,
            price: price,
            stock: stock

        });

    }


    // FIND EXISTING PRODUCT

    const existingProduct = savedProducts.find(

        p => p.name.toLowerCase() === name.toLowerCase()

    );


    if (existingProduct) {

        // CHECK DUPLICATE SIZE

        for (const newSize of newSizes) {

            const alreadyExists = existingProduct.sizes.some(

                s => s.size.toLowerCase() === newSize.size.toLowerCase()

            );

            if (alreadyExists) {

                alert("Size " + newSize.size + " already exists!");

                return;

            }

        }


        // ADD NEW SIZES

        existingProduct.sizes.push(...newSizes);

        alert("New sizes added to existing product successfully!");

    } else {

        // CREATE NEW PRODUCT

        savedProducts.push({

            id: Date.now().toString() + Math.random().toString(36).slice(2),

            name: name,

            sizes: newSizes

        });

        alert("New product added successfully!");

    }


    saveData();

    displayProducts();

    masterProductForm.reset();

    sizePriceContainer.innerHTML = "";

    addSizeRow();

});



// =================================
// DISPLAY PRODUCTS
// =================================

function displayProducts() {

    // BILLING PRODUCT DROPDOWN

    productSelect.innerHTML = `
        <option value="">Select Product</option>
    `;

    savedProducts.forEach(product => {

        const option = document.createElement("option");

        option.value = product.id;

        option.textContent = product.name;

        productSelect.appendChild(option);

    });

}

// =================================
// PRODUCT SELECTION
// =================================


productSelect.addEventListener("change", function() {

    const product = savedProducts.find(
        p => p.id === this.value
    );

    sizeSelect.innerHTML = `
        <option value="">Select Size</option>
    `;

    productRate.value = "";

    if (!product) {
        sizeSelect.disabled = true;
        return;
    }

    product.sizes.forEach(item => {

        const option = document.createElement("option");

        option.value = item.size;

        option.textContent =
            item.size +
            " | ₹" + Number(item.price).toFixed(2) +
            " | Stock: " + (item.stock ?? 0);

        sizeSelect.appendChild(option);

    });

    sizeSelect.disabled = false;

});

// =================================
// SIZE SELECTION
// =================================

sizeSelect.addEventListener("change", function() {

    const product = savedProducts.find(

        p => p.id === productSelect.value

    );


    if (!product) return;


    const selectedSize = product.sizes.find(

        s => s.size === this.value

    );


    productRate.value = selectedSize

        ? selectedSize.price

        : "";

});


// =================================
// ADD PRODUCT TO BILL
// =================================

productForm.addEventListener("submit", function(e) {

    e.preventDefault();


    const product = savedProducts.find(

        p => p.id === productSelect.value

    );


    const size = sizeSelect.value;

    const qty = Number(productQty.value);

    const rate = Number(productRate.value);


    if (

        !product ||
        !size ||
        !Number.isFinite(qty) ||
        qty <= 0 ||
        !Number.isFinite(rate) ||
        rate <= 0

    ) {

        alert("Please select product, size, rate and quantity!");

        return;

    }


    billProducts.push({

    productId: product.id,

    name: product.name,

    size: size,

    rate: rate,

    qty: qty

});


    // BILL MADHYE BADAL ZALA

    savedBillSignature = "";


    saveData();

    displayBill();

    productForm.reset();


    sizeSelect.innerHTML = `

        <option value="">Select Size</option>

    `;

    sizeSelect.disabled = true;

    productRate.value = "";

});


// =================================
// DISPLAY BILL
// =================================


function displayBill() {

    document.getElementById("invoiceNumber").textContent = currentBillNumber;

    billItems.innerHTML = "";

    

    let total = 0;


    if (billProducts.length === 0) {

        billItems.innerHTML = `

            <tr>

                <td colspan="6" class="empty">

                    No products added yet.

                </td>

            </tr>

        `;


        grandTotal.textContent = "₹0.00";
        calculateSplitPayment();
        return;

    }


    billProducts.forEach((item, index) => {

        const amount = Number(item.rate) * Number(item.qty);

        total += amount;


        const row = document.createElement("tr");


        row.innerHTML = `

            <td>${index + 1}</td>

            <td>
                ${escapeHTML(item.name)} - ${escapeHTML(item.size)}
            </td>

            <td>₹${Number(item.rate).toFixed(2)}</td>

            <td>${item.qty}</td>

            <td>₹${amount.toFixed(2)}</td>

            <td class="no-print">

                <button
                    type="button"
                    onclick="deleteProduct(${index})"
                >
                    Delete
                </button>

            </td>

        `;


        billItems.appendChild(row);

    });


    grandTotal.textContent = "₹" + total.toFixed(2);

}



 // =================================
 // SPLIT PAYMENT CALCULATION
 // =================================

const cashAmountInput = document.getElementById("cashAmount");
const remainingAmountDisplay = document.getElementById("remainingAmount");

function calculateSplitPayment() {

    const totalText = document.getElementById("grandTotal").textContent;

    const total = Number(totalText.replace(/[₹,\s]/g, "")) || 0;

    let cash = Number(cashAmountInput.value) || 0;

    if (cash < 0) cash = 0;

    const remaining = total - cash;

    remainingAmountDisplay.textContent =
        "₹" + Math.max(0, remaining).toFixed(2);
}

cashAmountInput.addEventListener("input", calculateSplitPayment);


// =================================
// DELETE BILL ITEM
// =================================

window.deleteProduct = function(index) {

    billProducts.splice(index, 1);

    savedBillSignature = "";

    saveData();

    displayBill();

};


// =================================
// CLEAR BILL
// =================================

document.getElementById("clearBtn").addEventListener("click", function() {

    if (!billProducts.length) return;


    if (confirm("Are you sure you want to clear the bill?")) {

        billProducts = [];

        savedBillSignature = "";

        saveData();

        displayBill();

    }

});


// =================================
// PRINT BILL
// =================================



document.getElementById("printBtn").addEventListener("click", function() {

    // CHECK PAYMENT MODE FIRST
    const selectedPaymentMode = document.getElementById("paymentMode").value;

    if (!selectedPaymentMode) {
        alert("Please select Payment Mode before printing bill!");
        return;
    }

    // AUTOMATICALLY SAVE BILL
    if (saveCurrentBill()) {

        // PRINT BILL
        window.print();

        // CLEAR OLD BILL AFTER PRINT
        billProducts = [];
        currentBillNumber = "BILL-" + Date.now();

        savedBillSignature = "";

        // RESET PAYMENT MODE
        document.getElementById("paymentMode").value = "";

        // SAVE AND REFRESH
        saveData();

        displayBill();
    }

});


// =================================
// 80MM ROLL PRINT SYSTEM
// =================================


document.getElementById("rollPrintBtn").addEventListener("click", function() {

    const selectedPaymentMode = document.getElementById("paymentMode").value;

    if (!selectedPaymentMode) {
        alert("Please select Payment Mode before printing bill!");
        return;
    }

    if (saveCurrentBill()) {

        const rollCSS = document.createElement("link");

        rollCSS.rel = "stylesheet";
        rollCSS.href = "/RollPrint.css";

        document.body.classList.add("roll-print-mode");

        rollCSS.onload = function() {

            window.addEventListener("afterprint", function() {

                document.body.classList.remove("roll-print-mode");
                rollCSS.remove();

                billProducts = [];
                currentBillNumber = "BILL-" + Date.now();
                savedBillSignature = "";

                document.getElementById("paymentMode").value = "";

                saveData();
                displayBill();

            }, { once: true });

            window.print();
        };

        document.head.appendChild(rollCSS);
    }

});




// =================================
// NEW BILL / RESET
// =================================

document.getElementById("resetBtn").addEventListener("click", function() {

    if (confirm("Start a new bill?")) {

        billProducts = [];

        savedBillSignature = "";

        saveData();

        displayBill();

        productForm.reset();


        sizeSelect.innerHTML = `

            <option value="">Select Size</option>

        `;

        sizeSelect.disabled = true;

        productRate.value = "";

    }

});




// =================================
// SAVE BILL TO HISTORY
// =================================




function saveCurrentBill() {

    // CHECK EMPTY BILL
    if (billProducts.length === 0) {
        alert("Please add products before saving bill!");
        return false;
    }

    // CREATE UNIQUE BILL SIGNATURE
    const currentSignature = createBillSignature();

    // CHECK DUPLICATE BILL
    if (currentSignature === savedBillSignature) {
        alert("This bill is already saved!");
        return false;
    }

    // CALCULATE TOTAL
    const total = billProducts.reduce((sum, item) => {
        return sum + (Number(item.rate) * Number(item.qty));
    }, 0);

    // GET PAYMENT DETAILS
    const cash = Number(cashAmountInput.value) || 0;
    const remaining = total - cash;
    const selectedPaymentMode = paymentMode.value;

    // VALIDATE CASH AMOUNT
    if (cash < 0 || cash > total) {
        alert("Please enter a valid Cash Amount!");
        return false;
    }

    // VALIDATE REMAINING PAYMENT MODE
    if (remaining > 0 && !selectedPaymentMode) {
        alert("Please select Remaining Payment Mode!");
        return false;
    }


    // CHECK PRODUCT STOCK
    const stockRequirements = new Map();

    for (const item of billProducts) {

        const product = savedProducts.find(p =>
            p.id === item.productId
        );

        if (!product) {
            alert("Product not found: " + item.name);
            return false;
        }

        const selectedSize = product.sizes.find(s =>
            s.size.toLowerCase() === item.size.toLowerCase()
        );

        if (!selectedSize) {
            alert("Size not found: " + item.size);
            return false;
        }

        const key = product.id + "_" + selectedSize.size;

        const current = stockRequirements.get(key);

        if (current) {
            current.qty += Number(item.qty);
        } else {
            stockRequirements.set(key, {
                product: product,
                size: selectedSize,
                qty: Number(item.qty)
            });
        }

    }


    // VALIDATE AVAILABLE STOCK
    for (const requirement of stockRequirements.values()) {

        const availableStock = Number(requirement.size.stock ?? 0);

        if (requirement.qty > availableStock) {

            alert(
                requirement.product.name +
                " (" + requirement.size.size + ") मध्ये फक्त " +
                availableStock + " Stock उपलब्ध आहे!"
            );

            return false;
        }

    }


    // REDUCE STOCK
    for (const requirement of stockRequirements.values()) {

        requirement.size.stock -= requirement.qty;

    }

        // SAVE STOCK AFTER ORDER
    const billProductsWithStock = billProducts.map(item => {

        const product = savedProducts.find(p =>
            p.id === item.productId
        );

        const selectedSize = product?.sizes.find(s =>
            s.size.toLowerCase() === item.size.toLowerCase()
        );

        return {
            ...item,
            stockAfter: selectedSize ? selectedSize.stock : 0
        };

    });


    // CREATE BILL
    const bill = {

        billNumber: currentBillNumber,

        billDate: new Date().toISOString(),

        products: JSON.parse(JSON.stringify(billProductsWithStock)),

        total: total,

        cashAmount: cash,

        remainingAmount: remaining,

        paymentMode: remaining > 0 ? selectedPaymentMode : "NONE"

    };


    // SAVE BILL IN HISTORY
    billHistory.push(bill);


    // SHOW SAME BILL NUMBER ON PRINTED BILL
    const invoiceNumberElement = document.getElementById("invoiceNumber");

    if (invoiceNumberElement) {
        invoiceNumberElement.textContent = bill.billNumber;
    }


    // SAVE SIGNATURE
    savedBillSignature = currentSignature;

    saveData();

    return true;

}



// MANUAL SAVE BUTTON
saveBillBtn.addEventListener("click", function() {

    if (saveCurrentBill()) {
        alert("Bill saved successfully!");
    }

});




// // =====================VALIDATION PAYMENT STAUS===========================


// document.getElementById("printBtn").addEventListener("click", function () {

//     const selectedPaymentMode = document.getElementById("paymentMode").value;

//     if (!selectedPaymentMode) {
//         alert("Please select Payment Mode before printing bill!");
//         return;
//     }

//     saveCurrentBill();
//     window.print();

// });


// =================================
// JSON BACKUP DOWNLOAD
// =================================



exportBackupBtn.addEventListener("click", function() {

    const backup = {

        app: "JS_JEANS_BILLING",

        version: 2,

        backupDate: new Date().toISOString(),

        products: savedProducts

    };

    const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "JS_Jeans_Backup.json";

    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

});




// =================================
// JSON BACKUP IMPORT
// =================================

importBackupBtn.addEventListener("click", function() {
    backupFile.click();
});

backupFile.addEventListener("change", function() {

    const file = this.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function(e) {

        try {

            const backup = JSON.parse(e.target.result);

            if (
                backup.app !== "JS_JEANS_BILLING" ||
                !Array.isArray(backup.products)
            ) {
                alert("Invalid backup file!");
                return;
            }

            if (!confirm("Restore products backup? Current bill will be cleared.")) {
                return;
            }

            // RESTORE PRODUCTS
            savedProducts = backup.products;

            // CLEAR CURRENT BILL
            billProducts = [];

            savedBillSignature = "";

            // SAVE UPDATED DATA
            saveData();

            // REFRESH DISPLAY
            displayProducts();
            displayBill();

            alert("मेन शाखेकडून बॅकअप यशस्वी मिळवला!");

        } catch (error) {

            alert("Unable to read backup file!");
            console.error(error);

        }

        backupFile.value = "";

    };

    reader.readAsText(file);

});




// =================================
// INITIAL LOAD
// =================================

loadData();

displayProducts();

displayBill();

sizeSelect.disabled = true;


if (sizePriceContainer.children.length === 0) {

    addSizeRow();

}


// =================================
// DOWNLOAD TODAY'S SALES IN EXCEL
// =================================


downloadExcelBtn.addEventListener("click", async function () {

    try {

        // CHECK EXCELJS
        if (typeof ExcelJS === "undefined") {
            alert("ExcelJS library is not loaded!");
            return;
        }

        // TODAY DATE - IST
        const now = new Date();

        const today = new Date(
            now.toLocaleString("en-US", {
                timeZone: "Asia/Kolkata"
            })
        );

        const todayKey =
            today.getFullYear() + "-" +
            String(today.getMonth() + 1).padStart(2, "0") + "-" +
            String(today.getDate()).padStart(2, "0");


        // GET BILL DATE KEY
        function getBillDateKey(rawDate) {

            const value = String(rawDate || "");

            if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
                return value.substring(0, 10);
            }

            const match = value.match(
                /^(\d{1,2})\/(\d{1,2})\/(\d{4})/
            );

            if (match) {
                return (
                    match[3] + "-" +
                    match[2].padStart(2, "0") + "-" +
                    match[1].padStart(2, "0")
                );
            }

            return "";
        }


        // CONVERT DATE TO IST EXCEL DATE
        function getExcelDate(rawDate) {

            const date = new Date(rawDate);

            if (isNaN(date.getTime())) {
                return "";
            }

            const parts = new Intl.DateTimeFormat("en-US", {
                timeZone: "Asia/Kolkata",
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hourCycle: "h23"
            }).formatToParts(date);

            const getPart = type =>
                Number(parts.find(p => p.type === type)?.value || 0);

            return new Date(
                getPart("year"),
                getPart("month") - 1,
                getPart("day"),
                getPart("hour"),
                getPart("minute"),
                getPart("second")
            );
        }


        // TODAY'S BILLS
        const todayBills = billHistory.filter(bill =>
            getBillDateKey(bill.billDate) === todayKey
        );

        if (todayBills.length === 0) {
            alert("Today's bills are not available!");
            return;
        }


        // CREATE WORKBOOK
        const workbook = new ExcelJS.Workbook();

        workbook.creator = "JS JEANS";
        workbook.subject = "Daily Sales Report";
        workbook.title = "JS JEANS Daily Sales";


        // CREATE SHEET
        const worksheet = workbook.addWorksheet("Today's Sales");


        // HEADERS
        const headers = [
            "Bill No",
            "Bill Date",
            "Cash Amount",
            "Remaining Amount",
            "Total Customer Payment",
            "Remaining Payment Mode",
            "Product Name",
            "Size",
            "Rate",
            "Qty",
            "Stock After Order",
            "Total Amount",
            "Total Customer Bill"
        ];


        // COLUMN WIDTH
        worksheet.columns = [
            { width: 24 },
            { width: 23 },
            { width: 17 },
            { width: 19 },
            { width: 23 },
            { width: 24 },
            { width: 22 },
            { width: 10 },
            { width: 13 },
            { width: 10 },
            { width: 19 },
            { width: 17 },
            { width: 17 }
        ];


        // HEADER ROW
        const headerRow = worksheet.addRow(headers);

        headerRow.height = 32;

        headerRow.eachCell(cell => {

            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: "FF17365D" }
            };

            cell.font = {
                name: "Arial",
                bold: true,
                size: 11,
                color: { argb: "FFFFFFFF" }
            };

            cell.alignment = {
                horizontal: "center",
                vertical: "middle",
                wrapText: true
            };

            cell.border = {
                bottom: {
                    style: "medium",
                    color: { argb: "FFFFFFFF" }
                }
            };

        });


        // BILL COLORS
        const billColors = [
            "FFE8F1FF",
            "FFE8F5E9",
            "FFFFF4D6"
        ];


        let totalProductSale = 0;
        let totalCollectAmount = 0;
        let totalCashAmount = 0;
        let totalRemainingAmount = 0;


        // BILL ROW GROUPS
        const billRowGroups = [];


        // ADD BILL DATA
        todayBills.forEach((bill, billIndex) => {

            let cash = Number(bill.cashAmount) || 0;
            let remaining = Number(bill.remainingAmount) || 0;

            const billTotal = Number(bill.total) || 0;


            // PAYMENT VALIDATION
            if (Math.abs(cash + remaining - billTotal) > 0.001) {

                if (bill.paymentMode === "CASH") {
                    cash = billTotal;
                    remaining = 0;
                } else {
                    cash = 0;
                    remaining = billTotal;
                }

            }


            const products = Array.isArray(bill.products)
                ? bill.products
                : [];


            const billStartRow = worksheet.rowCount + 1;


            // ADD PRODUCTS
            products.forEach((product, index) => {

                const qty = Number(product.qty) || 0;
                const rate = Number(product.rate) || 0;

                const amount = qty * rate;

                totalProductSale += qty;


                const row = worksheet.addRow([

                    bill.billNumber || "",

                    getExcelDate(bill.billDate),

                    index === 0 ? cash : "",

                    index === 0 ? remaining : "",

                    index === 0 ? cash + remaining : "",

                    index === 0 ? (bill.paymentMode || "") : "",

                    product.name || "",

                    product.size || "",

                    rate,

                    qty,

                    product.stockAfter ?? "",

                    amount,

                    index === 0 ? billTotal : ""

                ]);


                row.height = 23;


                // ALTERNATE BILL COLOR
                const fillColor = billColors[billIndex % 3];


                row.eachCell({ includeEmpty: true }, (cell, colNumber) => {

                    cell.fill = {
                        type: "pattern",
                        pattern: "solid",
                        fgColor: {
                            argb: colNumber === 2
                                ? "FFFFFFFF"
                                : fillColor
                        }
                    };

                    cell.font = {
                        name: "Arial",
                        size: 10,
                        color: { argb: "FF263238" }
                    };

                    cell.alignment = {
                        horizontal: "center",
                        vertical: "middle"
                    };

                    cell.border = {
                        top: {
                            style: "thin",
                            color: { argb: "FFD0D7DE" }
                        },
                        bottom: {
                            style: "thin",
                            color: { argb: "FFD0D7DE" }
                        },
                        left: {
                            style: "thin",
                            color: { argb: "FFD0D7DE" }
                        },
                        right: {
                            style: "thin",
                            color: { argb: "FFD0D7DE" }
                        }
                    };

                });


                // PAYMENT COLUMNS
                [3, 4, 5].forEach(col => {

                    const cell = row.getCell(col);

                    cell.fill = {
                        type: "pattern",
                        pattern: "solid",
                        fgColor: { argb: "FFEAF2F8" }
                    };

                });


                // STOCK GREEN
                const stockCell = row.getCell(11);

                stockCell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: { argb: "FFC6EFCE" }
                };

                stockCell.font = {
                    bold: true,
                    color: { argb: "FF006100" }
                };


                // BILL TOTAL GOLD
                const billTotalCell = row.getCell(13);

                if (billTotalCell.value !== null &&
                    billTotalCell.value !== "") {

                    billTotalCell.fill = {
                        type: "pattern",
                        pattern: "solid",
                        fgColor: { argb: "FFFFF2CC" }
                    };

                    billTotalCell.font = {
                        bold: true,
                        color: { argb: "FF7F6000" }
                    };

                }


                // CURRENCY FORMAT
                [3, 4, 5, 9, 12, 13].forEach(col => {
                    row.getCell(col).numFmt = '₹#,##0.00';
                });


                // DATE FORMAT
                row.getCell(2).numFmt = "dd-mm-yyyy hh:mm AM/PM";

            });


            const billEndRow = worksheet.rowCount;

            if (products.length > 0) {

                billRowGroups.push({
                    start: billStartRow,
                    end: billEndRow
                });

            }


            // BILL END BORDER
            if (products.length > 0) {

                for (let col = 1; col <= 13; col++) {

                    worksheet.getRow(billEndRow).getCell(col).border = {
                        bottom: {
                            style: "medium",
                            color: { argb: "FF536B85" }
                        }
                    };

                }

            }


            // ONLY ONE SMALL EMPTY ROW AFTER EACH BILL
            const blankRow = worksheet.addRow(
                new Array(13).fill(null)
            );

            blankRow.height = 9;


            totalCollectAmount += billTotal;
            totalCashAmount += cash;
            totalRemainingAmount += remaining;

        });


        // GRAND TOTAL ROW
        const totalRow = worksheet.addRow([

            "",
            "",
            totalCashAmount,
            totalRemainingAmount,
            totalCashAmount + totalRemainingAmount,
            "",
            "TOTAL PRODUCT SALE",
            "",
            "",
            totalProductSale,
            "",
            totalCollectAmount,
            totalCollectAmount

        ]);


        totalRow.height = 32;


        // GRAND TOTAL DESIGN
        totalRow.eachCell({ includeEmpty: true }, cell => {

            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: "FF17365D" }
            };

            cell.font = {
                name: "Arial",
                bold: true,
                size: 11,
                color: { argb: "FFFFFFFF" }
            };

            cell.alignment = {
                horizontal: "center",
                vertical: "middle"
            };

            cell.border = {
                top: {
                    style: "medium",
                    color: { argb: "FF0B2545" }
                },
                bottom: {
                    style: "medium",
                    color: { argb: "FF0B2545" }
                }
            };

        });


        // GRAND TOTAL CURRENCY
        [3, 4, 5, 12, 13].forEach(col => {
            totalRow.getCell(col).numFmt = '₹#,##0.00';
        });


        // FILTER - GRAND TOTAL EXCLUDED
        const filterEndRow = totalRow.number - 1;

            worksheet.autoFilter = {
                from: {
                    row: 1,
                    column: 1
                },
                to: {
                    row: filterEndRow,
                    column: 13
                }
            };

        // SHEET PASSWORD PROTECTION
        await worksheet.protect("JS1313", {
            autoFilter: true,
            sort: true,
            selectLockedCells: true,
            selectUnlockedCells: true
        });

        // FREEZE HEADER
        // worksheet.views = [
        //     {
        //         state: "frozen",
        //         ySplit: 1
        //     }
        // ];


        // DOWNLOAD EXCEL
        const buffer = await workbook.xlsx.writeBuffer();

        const blob = new Blob(
            [buffer],
            {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download =
            "JS_JEANS_TODAY_SALES_" +
            todayKey +
            ".xlsx";

        document.body.appendChild(link);

        link.click();

        document.body.removeChild(link);

        URL.revokeObjectURL(url);


    } catch (error) {

        console.error("Excel Export Error:", error);

        alert("Excel Export Error: " + error.message);

    }

});

// =================================
// DISPLAY TODAY'S DATE ON INVOICE
// =================================

const billDateElement = document.getElementById("billDate");

if (billDateElement) {

    billDateElement.textContent = new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });

}



// ADMIN CODE SYSTEM

const adminCodeInput = document.getElementById("adminCodeInput");
const adminCodeBtn = document.getElementById("adminCodeBtn");
const adminCodeError = document.getElementById("adminCodeError");

const adminCodeSection = document.getElementById("adminCodeSection");
const productManagementSection = document.getElementById("productManagementSection");
const adminLogoutBtn = document.getElementById("adminLogoutBtn");

adminCodeBtn.addEventListener("click", function () {

    const now = new Date();

    const todayDate = String(now.getDate()).padStart(2, "0");
    const currentMinute = String(now.getMinutes()).padStart(2, "0");

    const correctCode = "JS" + todayDate + currentMinute;

    if (adminCodeInput.value === correctCode) {

        adminCodeSection.style.display = "none";
        productManagementSection.style.display = "block";

        adminCodeError.textContent = "";
        adminCodeInput.value = "";

    } else {

        adminCodeError.textContent = "Wrong Admin Code!";
    }

});

adminLogoutBtn.addEventListener("click", function () {

    productManagementSection.style.display = "none";
    adminCodeSection.style.display = "block";

    adminCodeInput.value = "";
    adminCodeError.textContent = "";

});
