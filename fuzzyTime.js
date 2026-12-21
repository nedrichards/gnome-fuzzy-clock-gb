const HOURS = [
    'Twelve', 'One', 'Two', 'Three', 'Four', 'Five',
    'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven',
];

const PREFIXES = [
    '', 'Five Past', 'Ten Past', 'Quarter Past', 'Twenty Past', 'Twenty-five Past',
    'Half', 'Twenty-five To', 'Twenty To', 'Quarter To', 'Ten To', 'Five To',
];

function fuzzyWords(minutes) {
    const minute = minutes % 60;
    const hour = (Math.floor(minutes / 60) + (minute > 30 ? 1 : 0)) % 24;
    const name = hour === 0 ? 'Midnight' : HOURS[hour % 12];

    if (minute !== 0)
        return `${PREFIXES[minute / 5]} ${name}`;
    if (hour === 0)
        return 'Midnight';
    if (hour === 12)
        return 'Noon';

    return `${name} O'Clock`;
}

export function createPanelFormatter({showDate = true, showWeekday = false, locale = 'en-GB'} = {}) {
    const options = {};
    if (showWeekday)
        options.weekday = 'long';
    if (showDate) {
        options.day = 'numeric';
        options.month = 'long';
    }

    let lastDay;
    let lastMinutes;
    let suffix = '';
    let label;

    return date => {
        const minutes = date.getHours() * 60 + date.getMinutes();
        const rounded = Math.floor((minutes + 2) / 5) * 5;

        if (showDate || showWeekday) {
            // At 23:58 the phrase and its date both refer to tomorrow.
            const day = rounded === 24 * 60
                ? new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)
                : date;
            const key = day.toDateString();
            if (key !== lastDay) {
                suffix = ` on ${new Intl.DateTimeFormat(locale, options).format(day)}`;
                lastDay = key;
                lastMinutes = undefined;
            }
        }

        if (rounded !== lastMinutes) {
            label = fuzzyWords(rounded) + suffix;
            lastMinutes = rounded;
        }
        return label;
    };
}
