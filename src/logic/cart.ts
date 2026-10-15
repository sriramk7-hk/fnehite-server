import { CHECKOUT_GROUP_KIND } from '../enums/transaction';
import { customAlphabet } from 'nanoid';
import { CART_ORDER_ID_PREFIX } from '../constants/cart';
import { getFundByBundleId } from '../models/mutualfundsmaster';
import type { CartLumpsumCheckoutInput, CartSIPCheckoutInput } from '../validators/cart';
import { executeBatchCheckout, type CheckoutItem } from './batch-checkout';
import { allocatePaise } from './payment-state';

export const generateUniqueCartOrderId = () => `${CART_ORDER_ID_PREFIX}${customAlphabet('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', 12)()}`;

async function expandItems(items: (CartLumpsumCheckoutInput['items'][number] | CartSIPCheckoutInput['items'][number])[]): Promise<CheckoutItem[]> {
    const expanded: CheckoutItem[] = [];
    for (const [index, item] of items.entries()) {
        const common = { ...item, sourceItemId: item.sourceItemId || String(index) };
        if (item.type === 'FUND') { expanded.push({ ...common, isin: item.isin }); continue; }
        const bundle = await getFundByBundleId(item.bundleId);
        if (!bundle?.bundleConstituents?.length) throw new Error('Portfolio not found');
        const amounts = allocatePaise(item.amount, bundle.bundleConstituents.map((c: any) => c.percentage));
        for (const [i, constituent] of bundle.bundleConstituents.entries()) {
            const isin = (constituent as any).fundId?.isin;
            if (!isin) throw new Error('Portfolio contains an unavailable fund');
            expanded.push({ ...common, isin, amount: amounts[i]!, sourceBundleId: String(bundle._id) });
        }
    }
    return expanded;
}

export async function ProcessCartLumpsumCheckout(input: CartLumpsumCheckoutInput & { ipAddress?: string }) {
    return executeBatchCheckout({ groupId: generateUniqueCartOrderId(), investorId: input.investorId,
        kind: CHECKOUT_GROUP_KIND.LUMPSUM, items: await expandItems(input.items), ipAddress: input.ipAddress });
}
export async function ProcessCartSIPCheckout(input: CartSIPCheckoutInput & { ipAddress?: string }) {
    return executeBatchCheckout({ groupId: generateUniqueCartOrderId(), investorId: input.investorId,
        kind: CHECKOUT_GROUP_KIND.SIP, items: await expandItems(input.items), ipAddress: input.ipAddress });
}
