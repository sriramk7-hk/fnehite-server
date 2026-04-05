
const USER_MEMBER_STATUS = {
    ACTIVE: 'ACTIVE',
    INACTIVE: 'INACTIVE',
    SUSPENDED: 'SUSPENDED'
} as const;

const MEDIA_STATUS = {
    PENDING: 'PENDING',
    READY: 'READY',
    FAILED: 'FAILED',
    DELETED: 'DELETED'
} as const;

export type UserMemberStatusType = typeof USER_MEMBER_STATUS[keyof typeof USER_MEMBER_STATUS];
export type MediaStatusType = typeof MEDIA_STATUS[keyof typeof MEDIA_STATUS];

export { USER_MEMBER_STATUS, MEDIA_STATUS }