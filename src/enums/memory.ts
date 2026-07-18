export const MEMORY_INVESTMENT_TYPE = {
    LUMPSUM: "LUMPSUM",
    SIP: "SIP",
    PREMADE: "PREMADE",
} as const;

export type MemoryInvestmentType = typeof MEMORY_INVESTMENT_TYPE[keyof typeof MEMORY_INVESTMENT_TYPE];

export const TIMELINE_ENTRY_TYPE = {
    MEMORY: "MEMORY",
    AUTO_MILESTONE: "AUTO_MILESTONE",
    EVENT: "EVENT",
    MEMBER_JOINED: "MEMBER_JOINED",
    GOAL_WON: "GOAL_WON",
} as const;

export type TimelineEntryType = typeof TIMELINE_ENTRY_TYPE[keyof typeof TIMELINE_ENTRY_TYPE];

export const MEMBER_ROLE = {
    HEAD_OF_FAMILY: "HEAD_OF_FAMILY",
    CO_INVESTOR: "CO_INVESTOR",
} as const;

export type MemberRole = typeof MEMBER_ROLE[keyof typeof MEMBER_ROLE];
