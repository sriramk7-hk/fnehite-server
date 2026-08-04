import MediaModal from "../models/media";

const HEX_OBJECTID = /^[a-f0-9]{24}$/i;

/**
 * Best-effort resolver for the many shapes profileImage can arrive in during
 * the read path. Handles:
 *   - a bare storageKey string ("profiles/<id>/<nanoid>.jpg")   → returned as-is
 *   - a populated Media document ({ storageKey, ... })          → .storageKey
 *   - a 24-char ObjectId string (legacy data)                    → returns undefined here;
 *       callers should batch-resolve via resolveProfileImageKeys instead.
 */
export const resolveProfileImageKey = (val: any): string | undefined => {
    if (!val) return undefined;
    if (typeof val === "string") {
        return val.includes("/") ? val : undefined;
    }
    if (typeof val === "object") {
        if (typeof val.storageKey === "string") return val.storageKey;
        // ObjectId or Buffer edge case
        if (typeof val.toHexString === "function") return undefined;
    }
    return undefined;
};

/**
 * Batch resolver — pass any number of profileImage values (mixed shapes),
 * returns a Map<inputValue, storageKey|undefined>. Legacy hex-id values are
 * looked up in the Media collection in a single query.
 */
export const resolveProfileImageKeys = async (values: any[]): Promise<Map<any, string | undefined>> => {
    const out = new Map<any, string | undefined>();
    const legacyIds: string[] = [];

    for (const v of values) {
        const direct = resolveProfileImageKey(v);
        if (direct !== undefined) {
            out.set(v, direct);
            continue;
        }
        if (typeof v === "string" && HEX_OBJECTID.test(v)) {
            legacyIds.push(v);
            continue;
        }
        if (v && typeof v === "object" && typeof v.toHexString === "function") {
            legacyIds.push(v.toHexString());
            continue;
        }
        out.set(v, undefined);
    }

    if (legacyIds.length > 0) {
        const uniqueIds = Array.from(new Set(legacyIds));
        const docs = await MediaModal.find({ _id: { $in: uniqueIds } }, { storageKey: 1 }).lean();
        const byId = new Map(docs.map((d: any) => [String(d._id), d.storageKey as string]));
        for (const v of values) {
            if (out.has(v)) continue;
            const id = typeof v === "string" ? v : (v?.toHexString ? v.toHexString() : String(v));
            out.set(v, byId.get(id));
        }
    }

    return out;
};
