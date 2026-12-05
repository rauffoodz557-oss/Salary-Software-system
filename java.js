let currentViewMonth = '';
let employees = [];
let savedRecords = {};

class Employee {
    constructor(empId, name, salaryPerMonth, gender, workingDays, previousDue = 0, overtimeHours = 0, advanceTaken = 0, papadDeduction = 0, isMonthSalaryFinalized = false) {
        this.empId = empId;
        this.name = name;
        this.salaryPerMonth = salaryPerMonth;
        this.gender = gender;
        this.workingDays = workingDays;
        this.previousDue = previousDue;
        this.overtimeHours = overtimeHours;
        this.advanceTaken = advanceTaken;
        this.papadDeduction = papadDeduction;
        this.isMonthSalaryFinalized = isMonthSalaryFinalized;
    }

    calculateOvertimePay() {
        const dailySalary = this.salaryPerMonth / 30;
        const hourlySalary = dailySalary / 8;
        return this.overtimeHours * hourlySalary;
    }

    calculateGrossSalary() {
        const dailySalary = this.salaryPerMonth / 30;
        const salaryForWorkingDays = dailySalary * this.workingDays;
        return salaryForWorkingDays + this.calculateOvertimePay();
    }

    calculateTotalDeductions() {
        return this.previousDue + this.advanceTaken + this.papadDeduction;
    }

    calculateFinalAmounts() {
        const grossSalary = this.calculateGrossSalary();
        const totalDeductions = this.calculateTotalDeductions();

        let netSalary = 0;
        let dueAmount = 0;

        if (grossSalary > totalDeductions) {
            netSalary = grossSalary - totalDeductions;
        } else {
            dueAmount = totalDeductions - grossSalary;
            netSalary = 0;
        }

        return { netSalary, dueAmount, grossSalary, totalDeductions };
    }
}

function loadDataFromLocalStorage() {
    const storedEmployees = localStorage.getItem('currentEmployeesData');
    if (storedEmployees) {
        employees = JSON.parse(storedEmployees).map(empData => new Employee(
            empData.empId, empData.name, empData.salaryPerMonth, empData.gender,
            empData.workingDays, empData.previousDue, empData.overtimeHours,
            empData.advanceTaken, empData.papadDeduction, empData.isMonthSalaryFinalized
        ));
    } else {
        employees = [];
    }

    const storedRecords = localStorage.getItem('savedSalaryRecords');
    if (storedRecords) {
        savedRecords = JSON.parse(storedRecords);
        for (const monthYear in savedRecords) {
            savedRecords[monthYear] = savedRecords[monthYear].map(empData => new Employee(
                empData.empId, empData.name, empData.salaryPerMonth, empData.gender,
                empData.workingDays, empData.previousDue, empData.overtimeHours,
                empData.advanceTaken, empData.papadDeduction, empData.isMonthSalaryFinalized
            ));
        }
    } else {
        savedRecords = {};
    }
}

function saveDataToLocalStorage() {
    localStorage.setItem('currentEmployeesData', JSON.stringify(employees));
    localStorage.setItem('savedSalaryRecords', JSON.stringify(savedRecords));
}

const monthYearInput = document.getElementById('current-month-year');

function setCurrentMonthYear() {
    const today = new Date();
    const year = today.getFullYear();
    const month = (today.getMonth() + 1).toString().padStart(2, '0');
    const formattedDate = `${year}-${month}`;
    if (monthYearInput) {
        monthYearInput.value = formattedDate;
    }
}

function generateNewEmployeeId() {
    let maxId = 0;
    if (employees.length > 0) {
        maxId = Math.max(...employees.map(emp => emp.empId));
    }
    document.getElementById('emp-id').value = maxId + 1;
    document.getElementById('emp-id').readOnly = true;
}

function showSection(sectionId) {
    document.querySelectorAll('.attendance-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');

    document.querySelectorAll('.nav-button').forEach(button => {
        button.classList.remove('active');
    });
    const clickedNavButton = document.querySelector(`.nav-button[onclick="showSection('${sectionId}')"]`);
    if (clickedNavButton) {
        clickedNavButton.classList.add('active');
    }

    document.querySelectorAll('.export-btn, .print-btn, .import-btn').forEach(button => {
        button.style.display = 'none';
    });

    if (sectionId === 'male-section') {
        document.querySelectorAll('.male-btn').forEach(button => {
            button.style.display = 'inline-block';
        });
        document.getElementById('import-male-btn').style.display = 'inline-block';
        renderEmployees('male');
    } else if (sectionId === 'female-section') {
        document.querySelectorAll('.female-btn').forEach(button => {
            button.style.display = 'inline-block';
        });
        document.getElementById('import-female-btn').style.display = 'inline-block';
        renderEmployees('female');
    } else if (sectionId === 'add-employee-section' || sectionId === 'saved-records-section') {
        document.getElementById('import-male-btn').style.display = 'inline-block';
        document.getElementById('import-female-btn').style.display = 'inline-block';
        if (sectionId === 'add-employee-section') {
            generateNewEmployeeId();
        } else {
            renderSavedRecordsList();
        }
    }

    localStorage.setItem('lastActiveSection', sectionId);
}

function renderEmployees(gender) {
    const table = document.getElementById(`${gender}-attendance-table`);
    const tableHead = table.querySelector('thead tr');
    const tableBody = table.getElementsByTagName('tbody')[0];
    const tableFoot = table.querySelector('tfoot tr');

    tableBody.innerHTML = '';

    const filteredEmployees = employees.filter(emp => emp.gender === gender);

    let dueAmountHeaderExists = Array.from(tableHead.cells).some(th => th.innerText.trim() === 'بنام رقم');
    if (!dueAmountHeaderExists) {
        const netSalaryHeaderIndex = Array.from(tableHead.cells).findIndex(th => th.innerText.trim() === 'موجودہ تنخواہ');
        if (netSalaryHeaderIndex !== -1) {
            const newHeader = document.createElement('th');
            newHeader.innerText = 'بنام رقم';
            tableHead.insertBefore(newHeader, tableHead.cells[netSalaryHeaderIndex + 1]);
        }
    }

    let totalOvertimePaySum = 0;
    let totalGrossSalarySum = 0;
    let totalPreviousDueSum = 0;
    let totalAdvanceSum = 0;
    let totalPapadSum = 0;
    let totalDeductionsSum = 0;
    let totalNetSalarySum = 0;
    let totalDueAmountSum = 0;

    filteredEmployees.forEach(emp => {
        const row = tableBody.insertRow();
        const { netSalary, dueAmount, grossSalary, totalDeductions } = emp.calculateFinalAmounts();
        const overtimePay = emp.calculateOvertimePay();

        totalOvertimePaySum += overtimePay;
        totalGrossSalarySum += grossSalary;
        totalPreviousDueSum += emp.previousDue;
        totalAdvanceSum += emp.advanceTaken;
        totalPapadSum += emp.papadDeduction;
        totalDeductionsSum += totalDeductions;
        totalNetSalarySum += netSalary;
        totalDueAmountSum += dueAmount;

        row.insertCell(0).innerText = emp.empId;
        row.insertCell(1).innerText = emp.name.toUpperCase();
        row.insertCell(2).innerText = emp.workingDays.toFixed(2);
        row.insertCell(3).innerText = emp.salaryPerMonth.toFixed(2);
        row.insertCell(4).innerText = overtimePay.toFixed(2);
        row.insertCell(5).innerText = grossSalary.toFixed(2);
        row.insertCell(6).innerText = emp.previousDue.toFixed(2);
        row.insertCell(7).innerText = emp.advanceTaken.toFixed(2);
        row.insertCell(8).innerText = emp.papadDeduction.toFixed(2);
        row.insertCell(9).innerText = totalDeductions.toFixed(2);
        row.insertCell(10).innerText = netSalary.toFixed(2);
        row.insertCell(11).innerText = dueAmount.toFixed(2);

        const actionsCell = row.insertCell(12);
        actionsCell.classList.add('no-print');

        const editButton = document.createElement('button');
        editButton.innerText = 'ایڈٹ کریں';
        editButton.classList.add('edit-button');
        editButton.onclick = () => openEditModal(emp.empId);
        actionsCell.appendChild(editButton);

        const deleteButton = document.createElement('button');
        deleteButton.innerText = 'ڈیلیٹ کریں';
        deleteButton.classList.add('delete-button');
        deleteButton.onclick = () => deleteEmployee(emp.empId, emp.name, emp.gender);
        actionsCell.appendChild(deleteButton);

        if (emp.isMonthSalaryFinalized) {
            const tickSpan = document.createElement('span');
            tickSpan.innerHTML = ' &#10003;';
            tickSpan.style.color = 'green';
            tickSpan.style.fontWeight = 'bold';
            tickSpan.style.fontSize = '1.2em';
            tickSpan.style.marginLeft = '5px';
            actionsCell.appendChild(tickSpan);
        }
    });

    const footCells = Array.from(tableFoot.cells);
    const headerTexts = Array.from(tableHead.querySelectorAll('th:not(.no-print)')).map(th => th.innerText.trim());

    document.getElementById(`${gender}-total-overtime-sum`).innerText = totalOvertimePaySum.toFixed(2);
    document.getElementById(`${gender}-total-gross-salary-sum`).innerText = totalGrossSalarySum.toFixed(2);
    document.getElementById(`${gender}-total-previous-due-sum`).innerText = totalPreviousDueSum.toFixed(2);
    document.getElementById(`${gender}-total-advance-sum`).innerText = totalAdvanceSum.toFixed(2);
    document.getElementById(`${gender}-total-papad-sum`).innerText = totalPapadSum.toFixed(2);
    document.getElementById(`${gender}-total-deductions-sum-footer`).innerText = totalDeductionsSum.toFixed(2);
    document.getElementById(`${gender}-total-net-salary-sum`).innerText = totalNetSalarySum.toFixed(2);

    const dueAmountFooterCellIndex = footCells.length - 2;
    if (footCells[dueAmountFooterCellIndex]) {
        footCells[dueAmountFooterCellIndex].innerText = totalDueAmountSum.toFixed(2);
    }

    const firstFooterTh = tableFoot.querySelector('th:first-child');
    if (firstFooterTh) {
        const countBeforeFirstSum = headerTexts.indexOf('اوور ٹائم');
        if (countBeforeFirstSum !== -1) {
            firstFooterTh.setAttribute('colspan', countBeforeFirstSum);
        } else {
            firstFooterTh.setAttribute('colspan', 4);
        }
    }
}

document.getElementById('add-employee-form').addEventListener('submit', function(event) {
    event.preventDefault();

    const empId = parseInt(document.getElementById('emp-id').value);
    const empName = document.getElementById('emp-name').value;
    const empSalary = parseFloat(document.getElementById('emp-salary').value);
    const empGender = document.getElementById('emp-gender').value;
    const empWorkingDays = parseFloat(document.getElementById('emp-working-days').value);
    const empPreviousDue = parseFloat(document.getElementById('emp-previous-due').value || 0);
    const empOvertime = parseFloat(document.getElementById('emp-overtime').value || 0);
    const empAdvance = parseFloat(document.getElementById('emp-advance').value || 0);
    const empPapad = parseFloat(document.getElementById('emp-papad').value || 0);

    const idExists = employees.some(emp => emp.empId === empId);
    if (idExists) {
        alert("یہ ملازم ID پہلے سے موجود ہے۔ براہ کرم ایک منفرد ID درج کریں۔");
        return;
    }

    const newEmployee = new Employee(empId, empName, empSalary, empGender, empWorkingDays, empPreviousDue, empOvertime, empAdvance, empPapad, false);
    employees.push(newEmployee);
    saveDataToLocalStorage();

    alert(`${newEmployee.name} کو کامیابی سے شامل کر دیا گیا ہے!`);
    this.reset();
    generateNewEmployeeId();

    if (empGender === 'male') {
        showSection('male-section');
    } else {
        showSection('female-section');
    }
});

// Edit Modal Functions + Live Calculation
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-employee-form');

function updateEditModalLiveCalculation() {
    const workingDays = parseFloat(document.getElementById('edit-working-days').value) || 0;
    const salaryPerMonth = parseFloat(document.getElementById('edit-salary').value) || 0;
    const overtimeHours = parseFloat(document.getElementById('edit-overtime').value) || 0;
    const previousDue = parseFloat(document.getElementById('edit-previous-due').value) || 0;
    const advanceTaken = parseFloat(document.getElementById('edit-advance').value) || 0;
    const papadDeduction = parseFloat(document.getElementById('edit-papad').value) || 0;

    const dailySalary = salaryPerMonth / 30;
    const daysSalary = dailySalary * workingDays;
    const overtimePay = overtimeHours * (dailySalary / 8);
    const grossSalary = daysSalary + overtimePay;
    const totalDeductions = previousDue + advanceTaken + papadDeduction;
    const netSalary = grossSalary > totalDeductions ? grossSalary - totalDeductions : 0;

    const daysSalaryInput = document.getElementById('edit-days-salary');
    const netSalaryInput = document.getElementById('edit-live-net-salary');

    if (daysSalaryInput) {
        daysSalaryInput.value = daysSalary.toFixed(2);
    }
    if (netSalaryInput) {
        netSalaryInput.value = netSalary.toFixed(2);
    }
}

['edit-working-days', 'edit-salary', 'edit-overtime', 'edit-previous-due', 'edit-advance', 'edit-papad'].forEach(id => {
    const inputEl = document.getElementById(id);
    if (inputEl) {
        inputEl.addEventListener('input', updateEditModalLiveCalculation);
    }
});

function openEditModal(empId) {
    const employee = employees.find(emp => emp.empId === empId);
    if (employee) {
        document.getElementById('edit-emp-id').value = employee.empId;
        document.getElementById('edit-emp-name').value = employee.name;
        document.getElementById('edit-working-days').value = employee.workingDays;
        document.getElementById('edit-salary').value = employee.salaryPerMonth;
        document.getElementById('edit-overtime').value = employee.overtimeHours;
        document.getElementById('edit-previous-due').value = employee.previousDue;
        document.getElementById('edit-advance').value = employee.advanceTaken;
        document.getElementById('edit-papad').value = employee.papadDeduction;
        updateEditModalLiveCalculation();
        editModal.style.display = 'block';
    }
}

function closeEditModal() {
    editModal.style.display = 'none';
}

window.onclick = function(event) {
    if (event.target == editModal) {
        closeEditModal();
    }
};

editForm.addEventListener('submit', function(event) {
    event.preventDefault();

    const empIdToUpdate = parseInt(document.getElementById('edit-emp-id').value);
    const updatedName = document.getElementById('edit-emp-name').value;
    const updatedWorkingDays = parseFloat(document.getElementById('edit-working-days').value);
    const updatedSalary = parseFloat(document.getElementById('edit-salary').value);
    const updatedOvertime = parseFloat(document.getElementById('edit-overtime').value);
    const updatedPreviousDue = parseFloat(document.getElementById('edit-previous-due').value);
    const updatedAdvance = parseFloat(document.getElementById('edit-advance').value);
    const updatedPapad = parseFloat(document.getElementById('edit-papad').value);

    const employeeIndex = employees.findIndex(emp => emp.empId === empIdToUpdate);

    if (employeeIndex !== -1) {
        employees[employeeIndex].name = updatedName;
        employees[employeeIndex].workingDays = updatedWorkingDays;
        employees[employeeIndex].salaryPerMonth = updatedSalary;
        employees[employeeIndex].overtimeHours = updatedOvertime;
        employees[employeeIndex].previousDue = updatedPreviousDue;
        employees[employeeIndex].advanceTaken = updatedAdvance;
        employees[employeeIndex].papadDeduction = updatedPapad;
        employees[employeeIndex].isMonthSalaryFinalized = true;

        saveDataToLocalStorage();
        alert(`${employees[employeeIndex].name} کی معلومات کامیابی سے اپ ڈیٹ ہو گئی ہیں۔`);
        closeEditModal();

        renderEmployees(employees[employeeIndex].gender);
    } else {
        alert("ملازم نہیں ملا۔");
    }
});

function deleteEmployee(empId, empName, empGender) {
    if (confirm(`کیا آپ واقعی ${empName} (ID: ${empId}) کو ڈیلیٹ کرنا چاہتے ہیں؟ یہ کارروائی واپس نہیں لی جا سکتی۔`)) {
        employees = employees.filter(emp => emp.empId !== empId);
        saveDataToLocalStorage();
        alert(`${empName} کو کامیابی سے ڈیلیٹ کر دیا گیا ہے۔`);
        renderEmployees(empGender);
    }
}

function getTableDataForExport(tableId) {
    const table = document.getElementById(tableId);
    const tableHead = table.querySelector('thead tr');
    let data = [];
    const headers = [];
    table.querySelectorAll('thead th:not(.no-print)').forEach(th => {
        headers.push(th.innerText.trim());
    });
    if (!headers.includes('بنام رقم')) {
        const netSalaryHeaderIndex = headers.indexOf('موجودہ تنخواہ');
        if (netSalaryHeaderIndex !== -1) {
            const newHeader = document.createElement('th');
            newHeader.innerText = 'بنام رقم';
            tableHead.insertBefore(newHeader, tableHead.cells[netSalaryHeaderIndex + 1]);
        }
    }
    if (!headers.includes('جنس')) {
        const nameIndex = headers.indexOf('نام');
        if (nameIndex !== -1) {
            headers.splice(nameIndex + 1, 0, 'جنس');
        } else {
            headers.push('جنس');
        }
    }
    if (!headers.includes('مکمل شدہ')) {
        headers.push('مکمل شدہ');
    }
    data.push(headers);
    let genderToFilter = '';
    if (tableId === 'male-attendance-table') {
        genderToFilter = 'male';
    } else if (tableId === 'female-attendance-table') {
        genderToFilter = 'female';
    }
    const filteredEmployees = employees.filter(emp => emp.gender === genderToFilter);
    const headerMap = {};
    headers.forEach((header, index) => {
        headerMap[header] = index;
    });
    filteredEmployees.forEach(emp => {
        const rowData = new Array(headers.length).fill('');
        const { netSalary, dueAmount, grossSalary, totalDeductions } = emp.calculateFinalAmounts();
        if (headerMap['شمار'] !== undefined) rowData[headerMap['شمار']] = emp.empId;
        if (headerMap['نام'] !== undefined) rowData[headerMap['نام']] = emp.name;
        if (headerMap['جنس'] !== undefined) rowData[headerMap['جنس']] = emp.gender;
        if (headerMap['کام کے دن'] !== undefined) rowData[headerMap['کام کے دن']] = emp.workingDays.toFixed(2);
        if (headerMap['تنخواہ'] !== undefined) rowData[headerMap['تنخواہ']] = emp.salaryPerMonth.toFixed(2);
        if (headerMap['اوور ٹائم'] !== undefined) rowData[headerMap['اوور ٹائم']] = emp.overtimeHours.toFixed(2);
        if (headerMap['کل تنخواہ (اوور ٹائم کے ساتھ)'] !== undefined) rowData[headerMap['کل تنخواہ (اوور ٹائم کے ساتھ)']] = grossSalary.toFixed(2);
        if (headerMap['سابقہ بنام'] !== undefined) rowData[headerMap['سابقہ بنام']] = emp.previousDue.toFixed(2);
        if (headerMap['ایڈوانس'] !== undefined) rowData[headerMap['ایڈوانس']] = emp.advanceTaken.toFixed(2);
        if (headerMap['پاپڑ'] !== undefined) rowData[headerMap['پاپڑ']] = emp.papadDeduction.toFixed(2);
        if (headerMap['کل کٹوتی'] !== undefined) rowData[headerMap['کل کٹوتی']] = totalDeductions.toFixed(2);
        if (headerMap['موجودہ تنخواہ'] !== undefined) rowData[headerMap['موجودہ تنخواہ']] = netSalary.toFixed(2);
        if (headerMap['بنام رقم'] !== undefined) rowData[headerMap['بنام رقم']] = dueAmount.toFixed(2);
        if (headerMap['مکمل شدہ'] !== undefined) rowData[headerMap['مکمل شدہ']] = emp.isMonthSalaryFinalized ? 'Yes' : 'No';

        data.push(rowData);
    });

    return data;
}

function exportTable(tableId, format) {
    const data = getTableDataForExport(tableId);

    if (data.length <= 1) {
        alert('کوئی ڈیٹا ایکسپورٹ کرنے کے لیے موجود نہیں ہے۔');
        return;
    }

    let fileContent;
    let mimeType;
    let filename;

    let gender = '';
    if (tableId === 'male-attendance-table') {
        gender = 'مرد';
    } else if (tableId === 'female-attendance-table') {
        gender = 'خواتین';
    }

    const monthYear = document.getElementById('current-month-year').value || 'Unknown';
    const cleanMonthYear = monthYear.replace('-', '_');

    if (format === 'excel') {
        fileContent = data.map(row => row.join(',')).join('\n');
        fileContent = '\ufeff' + fileContent;
        mimeType = 'text/csv;charset=utf-8;';
        filename = `${gender}_Salary_Record_${cleanMonthYear}.csv`;
    } else if (format === 'text') {
        fileContent = data.map(row => row.join('\t')).join('\n');
        mimeType = 'text/plain;charset=utf-8;';
        filename = `${gender}_Salary_Record_${cleanMonthYear}.txt`;
    } else if (format === 'word') {
        let htmlTable = '<html><head><meta charset="utf-8"></head><body>';
        htmlTable += `<h1>${gender} ملازمین کی تنخواہ کا ریکارڈ - ${monthYear}</h1>`;
        htmlTable += '<table border="1" style="border-collapse: collapse;">';

        htmlTable += '<thead><tr>';
        data[0].forEach(header => {
            htmlTable += `<th style="padding: 8px;">${header}</th>`;
        });
        htmlTable += '</tr></thead><tbody>';

        for (let i = 1; i < data.length; i++) {
            htmlTable += '<tr>';
            data[i].forEach(cell => {
                htmlTable += `<td style="padding: 8px;">${cell}</td>`;
            });
            htmlTable += '</tr>';
        }

        htmlTable += '</tbody></table></body></html>';
        fileContent = htmlTable;
        mimeType = 'application/msword';
        filename = `${gender}_Salary_Record_${cleanMonthYear}.doc`;
    } else {
        alert('غلط فائل فارمیٹ۔');
        return;
    }

    const blob = new Blob([fileContent], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function handleImportFile(event, gender) {
    const file = event.target.files[0];
    if (!file) {
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        const text = e.target.result;
        try {
            const importedData = parseCsvData(text, gender);
            if (importedData.length > 0) {
                employees = employees.filter(emp => emp.gender !== gender);
                employees.push(...importedData);
                saveDataToLocalStorage();
                alert(`تمام ${gender === 'male' ? 'مرد' : 'خواتین'} ملازمین کا ڈیٹا کامیابی سے اپ ڈیٹ ہو گیا ہے۔`);
                renderEmployees(gender);
            } else {
                alert("امپورٹ کرنے کے لیے کوئی ڈیٹا نہیں ملا یا فارمیٹ غلط ہے۔");
            }
        } catch (error) {
            console.error("CSV parsing error:", error);
            alert("فائل پڑھنے میں مسئلہ ہے۔ براہ کرم یقینی بنائیں کہ یہ ایک درست CSV فائل ہے۔");
        }
    };
    reader.readAsText(file);
}

function parseCsvData(text, gender) {
    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    if (lines.length === 0) return [];

    const headers = lines[0].split(',').map(h => h.trim());
    const dataLines = lines.slice(1);
    const importedEmployees = [];

    dataLines.forEach(line => {
        const values = line.split(',').map(v => v.trim());
        const empData = {};
        headers.forEach((header, index) => {
            empData[header] = values[index];
        });

        if (
            empData['شمار'] !== undefined &&
            empData['نام'] !== undefined &&
            empData['تنخواہ'] !== undefined &&
            empData['جنس'] !== undefined
        ) {
            const newEmployee = new Employee(
                parseInt(empData['شمار']),
                empData['نام'],
                parseFloat(empData['تنخواہ']),
                empData['جنس'],
                parseFloat(empData['کام کے دن'] || 0),
                parseFloat(empData['سابقہ بنام'] || 0),
                parseFloat(empData['اوور ٹائم'] || 0),
                parseFloat(empData['ایڈوانس'] || 0),
                parseFloat(empData['پاپڑ کی کٹوتی'] || 0),
                empData['مکمل شدہ'] === 'Yes'
            );
            if (newEmployee.gender === gender) {
                importedEmployees.push(newEmployee);
            }
        }
    });

    return importedEmployees;
}

function printTable(tableId) {
    const table = document.getElementById(tableId);
    if (!table) return;

    const printWindow = window.open('', '', 'height=600,width=800');
    printWindow.document.write('<html><head><title>Print Table</title>');

    printWindow.document.write(`
        <style>
            body { font-family: 'Arial', sans-serif; direction: rtl; text-align: right; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #000; padding: 8px; text-align: right; }
            th { background-color: #f2f2f2; }
            .no-print { display: none; }
        </style>
    `);

    printWindow.document.write('</head><body>');
    printWindow.document.write('<h1>تنخواہ کا ریکارڈ</h1>');
    printWindow.document.write(table.outerHTML);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.print();
}

function saveCurrentMonthData() {
    const monthYear = document.getElementById('current-month-year').value;
    if (!monthYear) {
        alert("براہ کرم مہینہ اور سال منتخب کریں۔");
        return;
    }

    const maleEmployees = employees.filter(emp => emp.gender === 'male');
    const femaleEmployees = employees.filter(emp => emp.gender === 'female');

    const allMaleFinalized = maleEmployees.every(emp => emp.isMonthSalaryFinalized);
    const allFemaleFinalized = femaleEmployees.every(emp => emp.isMonthSalaryFinalized);

    if (!allMaleFinalized || !allFemaleFinalized) {
        if (!confirm("کیا آپ واقعی تنخواہوں کو حتمی شکل دیے بغیر محفوظ کرنا چاہتے ہیں؟")) {
            return;
        }
    }

    savedRecords[monthYear] = JSON.parse(JSON.stringify(employees));
    saveDataToLocalStorage();
    alert(`موجودہ مہینے (${monthYear}) کا ڈیٹا کامیابی سے محفوظ ہو گیا ہے۔`);
    renderSavedRecordsList();
}

function renderSavedRecordsList() {
    const list = document.getElementById('saved-records-list');
    if (!list) return;
    list.innerHTML = '';
    const sortedMonths = Object.keys(savedRecords).sort().reverse();
    sortedMonths.forEach(monthYear => {
        const li = document.createElement('li');
        li.innerHTML = `<span>${monthYear}</span>`;

        const viewButton = document.createElement('button');
        viewButton.innerText = 'دیکھیں';
        viewButton.onclick = () => viewSavedRecord(monthYear);
        li.appendChild(viewButton);

        const deleteButton = document.createElement('button');
        deleteButton.innerText = 'ڈیلیٹ کریں';
        deleteButton.onclick = () => deleteSavedRecord(monthYear);
        li.appendChild(deleteButton);

        list.appendChild(li);
    });
}

function viewSavedRecord(monthYear) {
    if (!savedRecords[monthYear]) {
        alert('یہ ریکارڈ نہیں ملا۔');
        return;
    }

    const recordModal = document.getElementById('record-modal');
    const recordContent = document.getElementById('record-content');
    currentViewMonth = monthYear;
    recordContent.innerHTML = `<h3>${monthYear} کا محفوظ شدہ ریکارڈ</h3>`;

    const tableHtml = `
        <table border="1" style="width: 100%; border-collapse: collapse;">
            <thead>
                <tr>
                    <th>شمار</th>
                    <th>نام</th>
                    <th>کام کے دن</th>
                    <th>تنخواہ</th>
                    <th>اوور ٹائم</th>
                    <th>کل تنخواہ</th>
                    <th>سابقہ بنام</th>
                    <th>ایڈوانس</th>
                    <th>پاپڑ</th>
                    <th>کل کٹوتی</th>
                    <th>موجودہ تنخواہ</th>
                    <th>بنام رقم</th>
                </tr>
            </thead>
            <tbody>
                ${savedRecords[monthYear].map(emp => {
                    const { netSalary, dueAmount, grossSalary, totalDeductions } = emp.calculateFinalAmounts();
                    const overtimePay = emp.calculateOvertimePay();
                    return `
                        <tr>
                            <td>${emp.empId}</td>
                            <td>${emp.name}</td>
                            <td>${emp.workingDays.toFixed(2)}</td>
                            <td>${emp.salaryPerMonth.toFixed(2)}</td>
                            <td>${overtimePay.toFixed(2)}</td>
                            <td>${grossSalary.toFixed(2)}</td>
                            <td>${emp.previousDue.toFixed(2)}</td>
                            <td>${emp.advanceTaken.toFixed(2)}</td>
                            <td>${emp.papadDeduction.toFixed(2)}</td>
                            <td>${totalDeductions.toFixed(2)}</td>
                            <td>${netSalary.toFixed(2)}</td>
                            <td>${dueAmount.toFixed(2)}</td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;

    recordContent.innerHTML += tableHtml;
    recordModal.style.display = 'block';
}

function closeRecordModal() {
    const recordModal = document.getElementById('record-modal');
    recordModal.style.display = 'none';
}

function deleteSavedRecord(monthYear) {
    if (confirm(`کیا آپ واقعی ${monthYear} کے ریکارڈ کو ڈیلیٹ کرنا چاہتے ہیں؟ یہ کارروائی واپس نہیں لی جا سکتی۔`)) {
        delete savedRecords[monthYear];
        saveDataToLocalStorage();
        alert(`ماہ ${monthYear} کا ریکارڈ کامیابی سے ڈیلیٹ کر دیا گیا ہے۔`);
        renderSavedRecordsList();
    }
}

function resetFinalizedStatus() {
    employees.forEach(emp => {
        emp.isMonthSalaryFinalized = false;
    });
    saveDataToLocalStorage();
    renderEmployees('male');
    renderEmployees('female');
}

if (monthYearInput) {
    monthYearInput.addEventListener('change', resetFinalizedStatus);
}

function login() {
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const errorMessage = document.getElementById('login-error-message');

    if (usernameInput.value === 'Nasir' && passwordInput.value === '321') {
        document.getElementById('login-modal').style.display = 'none';
        document.querySelector('.nav-bar').style.display = 'flex';
        document.querySelector('.header').style.display = 'block';
        document.querySelector('.controls').style.display = 'flex';
        document.getElementById('male-section').classList.add('active');

        const lastSection = localStorage.getItem('lastActiveSection');
        if (lastSection) {
            showSection(lastSection);
        } else {
            showSection('male-section');
        }
    } else {
        errorMessage.innerText = 'غلط یوزر نیم یا پاس ورڈ۔';
        usernameInput.value = '';
        passwordInput.value = '';
        usernameInput.focus();
    }
}

function logout() {
    document.querySelector('.nav-bar').style.display = 'none';
    document.querySelector('.header').style.display = 'none';
    document.querySelector('.controls').style.display = 'none';
    document.querySelectorAll('.attendance-section').forEach(section => {
        section.classList.remove('active');
    });

    document.getElementById('login-modal').style.display = 'flex';
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    document.getElementById('login-error-message').innerText = '';
    document.getElementById('username').focus();

    localStorage.removeItem('lastActiveSection');
}

document.addEventListener('DOMContentLoaded', () => {
    const hasInitialDataInLocalStorage = localStorage.getItem('currentEmployeesData') !== null;

    loadDataFromLocalStorage();

    if (!hasInitialDataInLocalStorage) {
        employees.push(new Employee(1, "علی احمد", 45000, "male", 25, 1500, 10, 2000, 500, false));
        employees.push(new Employee(2, "بلال محمود", 30000, "male", 20, 0, 5, 1000, 0, false));
        employees.push(new Employee(3, "عائشہ خان", 35000, "female", 22, 500, 0, 0, 0, false));
        saveDataToLocalStorage();
    }

    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', function(event) {
            event.preventDefault();
            login();
        });
    }

    setCurrentMonthYear();
});

function importSavedRecordToMain(monthYear) {
    if (!savedRecords[monthYear]) {
        alert("ریکارڈ موجود نہیں ہے۔");
        return;
    }

    const restoredEmployees = savedRecords[monthYear].map(emp => new Employee(
        emp.empId,
        emp.name,
        emp.salaryPerMonth,
        emp.gender,
        emp.workingDays,
        emp.previousDue,
        emp.overtimeHours,
        emp.advanceTaken,
        emp.papadDeduction,
        false
    ));

    if (restoredEmployees.length === 0) {
        alert("اس ریکارڈ میں کوئی ملازم موجود نہیں ہے۔");
        return;
    }

    const restoredIds = new Set(restoredEmployees.map(emp => emp.empId));
    employees = employees.filter(emp => !restoredIds.has(emp.empId));
    employees = employees.concat(restoredEmployees);
    employees.sort((a, b) => a.empId - b.empId);

    saveDataToLocalStorage();
    alert("ڈیٹا کامیابی سے واپس Import کر دیا گیا ہے!");
    closeRecordModal();

    renderEmployees('male');
    renderEmployees('female');
}