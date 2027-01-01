// Utilities for EuroFlow Personal Finance App

/**
 * Formats an amount in EUR (default), INR (Indian numbering), or USD.
 */
export function formatCurrency(amount, currency = 'EUR') {
    const code = (currency || 'EUR').toUpperCase();
    const num = parseFloat(amount || 0);
    if (isNaN(num)) {
        if (code === 'INR') return '₹0';
        if (code === 'USD') return '$0';
        return '€0';
    }

    if (code === 'USD' || code === 'EUR') {
        const hasCents = Math.abs(num % 1) > 0.001;
        return new Intl.NumberFormat('en-IE', {
            style: 'currency',
            currency: code,
            minimumFractionDigits: hasCents ? 2 : 0,
            maximumFractionDigits: 2
        }).format(num);
    }

    // Custom Indian formatting for INR
    const isNegative = num < 0;
    const absNum = Math.abs(num);
    const str = Math.round(absNum).toString();
    let formattedStr = str;

    if (str.length > 3) {
        const lastThree = str.substring(str.length - 3);
        const otherParts = str.substring(0, str.length - 3);
        const groups = [];
        let i = otherParts.length;
        while (i > 0) {
            groups.unshift(otherParts.substring(Math.max(0, i - 2), i));
            i -= 2;
        }
        formattedStr = groups.join(',') + ',' + lastThree;
    }

    return (isNegative ? '-' : '') + '₹' + formattedStr;
}

/**
 * Groups an array of records by currency and sums amounts.
 * Returns { EUR: number, INR: number, ... }
 */
export function sumByCurrency(items, amountKey = 'amount', defaultCurrency = 'EUR') {
    const totals = {};
    (items || []).forEach(item => {
        const cur = (item.currency || defaultCurrency || 'EUR').toUpperCase();
        totals[cur] = (totals[cur] || 0) + parseFloat(item[amountKey] || 0);
    });
    return totals;
}

/**
 * Formats grouped currency totals into a readable string, prioritizing primaryCurrency.
 * Example: "€1,450 + ₹25,000"
 */
export function formatMultiCurrency(totalsMap, primaryCurrency = 'EUR') {
    const entries = Object.entries(totalsMap || {}).filter(([, val]) => Math.abs(val) > 0.001);
    if (entries.length === 0) return formatCurrency(0, primaryCurrency);

    entries.sort(([a], [b]) => (a === primaryCurrency ? -1 : b === primaryCurrency ? 1 : a.localeCompare(b)));
    return entries.map(([cur, val]) => formatCurrency(val, cur)).join('  +  ');
}

export function getCurrencySymbol(currency = 'EUR') {
    const c = (currency || 'EUR').toUpperCase();
    if (c === 'INR') return '₹';
    if (c === 'USD') return '$';
    return '€';
}

/**
 * Resolves a human-readable display string for YYYY-MM
 * Input: "2027-01" -> "January 2027"
 */
export function getMonthName(yearMonthString) {
    if (!yearMonthString || yearMonthString.length !== 7) return '';
    const [year, month] = yearMonthString.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1, 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function getShortMonthName(yearMonthString) {
    if (!yearMonthString || yearMonthString.length !== 7) return '';
    const [year, month] = yearMonthString.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1, 1);
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function getPrevMonth(yearMonthString) {
    const [year, month] = yearMonthString.split('-').map(Number);
    const date = new Date(year, month - 1 - 1, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function getNextMonth(yearMonthString) {
    const [year, month] = yearMonthString.split('-').map(Number);
    const date = new Date(year, month - 1 + 1, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function validateAmount(amount) {
    const parsed = parseFloat(amount);
    return !isNaN(parsed) && parsed >= 0;
}

export function escapeHTML(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
