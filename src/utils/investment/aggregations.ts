export type SchemeMetrics = {
    investedAmount: number;
    currentValue: number;
    unrealizedGain: number;
    absoluteReturn: number;
};

const num = (v: any): number => {
    const n = typeof v === "number" ? v : parseFloat(v);
    return Number.isFinite(n) ? n : 0;
};

export const sumSchemeMetrics = (schemes: any[]): SchemeMetrics => {
    let investedAmount = 0;
    let currentValue = 0;
    let unrealizedGain = 0;

    for (const s of schemes || []) {
        investedAmount += num(s?.investedAmount);
        currentValue += num(s?.currentValue);
        unrealizedGain += num(s?.unrealizedGain);
    }

    const absoluteReturn = investedAmount > 0 ? (unrealizedGain / investedAmount) * 100 : 0;

    return { investedAmount, currentValue, unrealizedGain, absoluteReturn };
};

export const weightedXirr = <T>(
    items: T[],
    getRate: (item: T) => number | null | undefined,
    getWeight: (item: T) => number | null | undefined
): number => {
    let weightedSum = 0;
    let totalWeight = 0;

    for (const item of items || []) {
        const rate = getRate(item);
        const weight = getWeight(item);
        if (rate == null || !Number.isFinite(rate as number)) continue;
        const w = num(weight);
        if (w <= 0) continue;
        weightedSum += (rate as number) * w;
        totalWeight += w;
    }

    return totalWeight > 0 ? weightedSum / totalWeight : 0;
};
