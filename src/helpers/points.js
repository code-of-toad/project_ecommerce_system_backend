function calcPoints(spent, rate = 4) {
    return Math.ceil(spent * rate);
}

module.exports = {
    calcPoints,
};
