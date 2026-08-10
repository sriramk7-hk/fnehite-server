declare module 'xirr' {
    interface XirrTransaction {
        amount: number;
        when: Date;
    }
    interface XirrOptions {
        guess?: number;
        [key: string]: any;
    }
    function xirr(transactions: XirrTransaction[], options?: XirrOptions): number;
    export default xirr;
}
