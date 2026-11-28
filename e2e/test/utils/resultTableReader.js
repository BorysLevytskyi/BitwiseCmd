export default {
    read: async function (table) {
        const rows = await table.$$('tr');
        const parsed = await Promise.all(Array.from(rows).map((r) => this.readRow(r)));
        return parsed;
    },

    readRow: async function (row) {
        const tdEls = await row.$$('td');
        const thEls = await row.$$('th');

        const tdCols = await Promise.all(Array.from(tdEls).map((col) => this.readColumn(col)));
        const thCols = await Promise.all(Array.from(thEls).map((col) => this.readColumn(col)));

        return Object.fromEntries(tdCols.concat(thCols).filter((e) => e != null));
    },

    readColumn: async function(col) {
        const testName = await col.getAttribute('data-test-name');
        const cssClass = await col.getAttribute('class');
        const value = await col.getText();

        if (testName === 'ignore') {
            return null;
        }

        return [
            testName ? testName : (cssClass || 'no-css-class').split(' ')[0],
            value
        ];
    }
};

