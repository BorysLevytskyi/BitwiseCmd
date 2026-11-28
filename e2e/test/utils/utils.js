

function log(arg) {
    console.log('*************************');
    console.log(arg);
}

function pretty(params) {
    return JSON.stringify(params, null, 4);
}

export {
    log,
    pretty
};